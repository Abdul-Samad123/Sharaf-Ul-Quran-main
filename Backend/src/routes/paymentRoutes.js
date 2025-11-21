import express from 'express'
import Stripe from 'stripe'
import pool from '../config/db.js'
import { authenticateToken } from '../middlewares/authMiddleware.js'
import { createCalendlyEvent } from '../utils/calendly.js'
import { sendBookingConfirmation, sendPaymentConfirmation, notifyQariNewBooking } from '../utils/emailService.js'
import { createGoogleCalendarEventWithMeet } from '../utils/googleMeet.js'
import { emitBookingCreated } from '../services/socketService.js'

const router = express.Router()

// Initialize Stripe (only if API key is provided)
let stripe = null
if (process.env.STRIPE_SECRET_KEY) {
  stripe = new Stripe(process.env.STRIPE_SECRET_KEY, {
    apiVersion: '2024-12-18.acacia'
  })
} else {
  console.warn('⚠️  STRIPE_SECRET_KEY not found in environment variables. Payment functionality will be disabled.')
}

// Helper function to check if Stripe is configured
const ensureStripeConfigured = () => {
  if (!stripe) {
    throw new Error('Stripe is not configured. Please set STRIPE_SECRET_KEY in your environment variables.')
  }
}

// Create PaymentIntent for booking
router.post('/create-intent', authenticateToken, express.json(), async (req, res) => {
  try {
    const { qariId, slot_date, start_time, end_time, amount } = req.body
    
    if (!qariId || !slot_date || !start_time || !end_time || !amount) {
      return res.status(400).json({ 
        success: false, 
        message: 'Missing required fields: qariId, slot_date, start_time, end_time, amount' 
      })
    }

    // Validate amount (should be in cents, minimum $1)
    const amountInCents = Math.round(Number(amount) * 100)
    if (amountInCents < 100) {
      return res.status(400).json({ 
        success: false, 
        message: 'Amount must be at least $1.00' 
      })
    }

    // Verify Qari exists and get their info
    const qariQuery = await pool.query(
      `SELECT u.user_id, u.full_name, u.email, qd.event_type_uuid, qd.calendly_url
       FROM users u 
       LEFT JOIN qari_details qd ON qd.user_id = u.user_id 
       WHERE u.user_id = $1 AND u.role = 'qari'`,
      [Number(qariId)]
    )

    if (qariQuery.rows.length === 0) {
      return res.status(404).json({ success: false, message: 'Qari not found' })
    }

    const qari = qariQuery.rows[0]

    // Get student info
    const studentQuery = await pool.query(
      `SELECT user_id, full_name, email FROM users WHERE user_id = $1`,
      [req.user.userId]
    )

    if (studentQuery.rows.length === 0) {
      return res.status(404).json({ success: false, message: 'Student not found' })
    }

    const student = studentQuery.rows[0]

    // Ensure Stripe is configured
    ensureStripeConfigured()

    // Create Stripe PaymentIntent
    const paymentIntent = await stripe.paymentIntents.create({
      amount: amountInCents,
      currency: 'usd',
      metadata: {
        qariId: String(qariId),
        studentId: String(req.user.userId),
        slot_date: slot_date,
        start_time: start_time,
        end_time: end_time,
        studentEmail: student.email,
        studentName: student.full_name,
        qariName: qari.full_name
      },
      description: `Booking with ${qari.full_name} on ${slot_date} at ${start_time}`
    })

    // Store payment intent in database
    await pool.query(
      `INSERT INTO payment_intents 
       (student_id, qari_id, amount, currency, stripe_payment_intent_id, status, slot_date, start_time, end_time, metadata)
       VALUES ($1, $2, $3, $4, $5, 'pending', $6, $7, $8, $9)`,
      [
        req.user.userId,
        Number(qariId),
        amountInCents,
        'usd',
        paymentIntent.id,
        slot_date,
        start_time,
        end_time,
        JSON.stringify({
          studentName: student.full_name,
          studentEmail: student.email,
          qariName: qari.full_name,
          qariEmail: qari.email
        })
      ]
    )

    res.json({
      success: true,
      data: {
        clientSecret: paymentIntent.client_secret,
        paymentIntentId: paymentIntent.id
      }
    })
  } catch (error) {
    console.error('Error creating payment intent:', error)
    res.status(500).json({ 
      success: false, 
      message: 'Failed to create payment intent: ' + error.message 
    })
  }
})

// Verify payment status
router.post('/verify', authenticateToken, express.json(), async (req, res) => {
  try {
    const { paymentIntentId } = req.body
    
    if (!paymentIntentId) {
      return res.status(400).json({ success: false, message: 'paymentIntentId is required' })
    }

    // Verify payment intent belongs to this student
    const paymentQuery = await pool.query(
      `SELECT * FROM payment_intents 
       WHERE stripe_payment_intent_id = $1 AND student_id = $2`,
      [paymentIntentId, req.user.userId]
    )

    if (paymentQuery.rows.length === 0) {
      return res.status(404).json({ success: false, message: 'Payment intent not found' })
    }

    const paymentRecord = paymentQuery.rows[0]

    // Ensure Stripe is configured
    ensureStripeConfigured()

    // Check Stripe payment status
    const paymentIntent = await stripe.paymentIntents.retrieve(paymentIntentId)

    // Update payment status in database
    await pool.query(
      `UPDATE payment_intents SET status = $1, updated_at = NOW() 
       WHERE stripe_payment_intent_id = $2`,
      [paymentIntent.status, paymentIntentId]
    )

    res.json({
      success: true,
      data: {
        status: paymentIntent.status,
        amount: paymentRecord.amount,
        currency: paymentRecord.currency,
        slot_date: paymentRecord.slot_date,
        start_time: paymentRecord.start_time,
        end_time: paymentRecord.end_time
      }
    })
  } catch (error) {
    console.error('Error verifying payment:', error)
    res.status(500).json({ 
      success: false, 
      message: 'Failed to verify payment: ' + error.message 
    })
  }
})

// Confirm payment and create booking (called immediately after payment success)
router.post('/confirm-payment', authenticateToken, express.json(), async (req, res) => {
  const client = await pool.connect()
  try {
    await client.query('BEGIN')
    
    const { paymentIntentId } = req.body
    
    console.log('💳 Payment confirmation request received');
    console.log('   Payment Intent ID:', paymentIntentId);
    console.log('   User ID:', req.user.userId);
    
    if (!paymentIntentId) {
      return res.status(400).json({ success: false, message: 'paymentIntentId is required' })
    }

    // Verify payment intent belongs to this student and get payment details
    const paymentQuery = await pool.query(
      `SELECT pi.*, 
              u_student.email as student_email, u_student.full_name as student_name,
              u_qari.email as qari_email, u_qari.full_name as qari_name
       FROM payment_intents pi
       JOIN users u_student ON pi.student_id = u_student.user_id
       JOIN users u_qari ON pi.qari_id = u_qari.user_id
       WHERE pi.stripe_payment_intent_id = $1 AND pi.student_id = $2`,
      [paymentIntentId, req.user.userId]
    )

    if (paymentQuery.rows.length === 0) {
      console.error('   ❌ Payment intent not found or access denied');
      return res.status(404).json({ success: false, message: 'Payment intent not found' })
    }

    const paymentRecord = paymentQuery.rows[0]
    
    // Check if booking already exists
    const existingBooking = await client.query(
      `SELECT id FROM calendar_bookings WHERE payment_intent_id = $1`,
      [paymentRecord.id]
    )
    
    if (existingBooking.rows.length > 0) {
      console.log('   ✅ Booking already exists, returning existing booking');
      await client.query('COMMIT')
      return res.json({
        success: true,
        message: 'Booking already confirmed',
        data: {
          bookingId: existingBooking.rows[0].id,
          alreadyExists: true
        }
      })
    }

    // Ensure Stripe is configured
    ensureStripeConfigured()

    // Verify payment status with Stripe
    const stripePaymentIntent = await stripe.paymentIntents.retrieve(paymentIntentId)
    
    if (stripePaymentIntent.status !== 'succeeded') {
      console.error('   ❌ Payment not succeeded, status:', stripePaymentIntent.status);
      await client.query('ROLLBACK')
      return res.status(400).json({ 
        success: false, 
        message: `Payment status is ${stripePaymentIntent.status}, not succeeded` 
      })
    }

    console.log('   ✅ Payment verified as succeeded in Stripe');

    // Update payment status in database
    await client.query(
      `UPDATE payment_intents SET status = 'succeeded', updated_at = NOW() 
       WHERE stripe_payment_intent_id = $1`,
      [paymentIntentId]
    )

    // Calculate end_time if not provided
    let endTime = paymentRecord.end_time
    if (!endTime) {
      const start = new Date(`${paymentRecord.slot_date}T${paymentRecord.start_time}`)
      start.setHours(start.getHours() + 1)
      endTime = start.toTimeString().split(' ')[0]
    }

    // Normalize slot_date first (before looking up slot and creating booking)
    // This ensures we use the same date format throughout
    let normalizedSlotDateForQuery = null
    
    if (paymentRecord.slot_date instanceof Date) {
      const year = paymentRecord.slot_date.getFullYear()
      const month = String(paymentRecord.slot_date.getMonth() + 1).padStart(2, '0')
      const day = String(paymentRecord.slot_date.getDate()).padStart(2, '0')
      normalizedSlotDateForQuery = `${year}-${month}-${day}`
    } else {
      const dateStr = String(paymentRecord.slot_date).trim()
      const dateMatch = dateStr.match(/^(\d{4})-(\d{2})-(\d{2})/)
      if (dateMatch) {
        normalizedSlotDateForQuery = dateStr.slice(0, 10)
      } else {
        const dateObj = new Date(dateStr + 'T12:00:00')
        if (!isNaN(dateObj.getTime())) {
          const year = dateObj.getFullYear()
          const month = String(dateObj.getMonth() + 1).padStart(2, '0')
          const day = String(dateObj.getDate()).padStart(2, '0')
          normalizedSlotDateForQuery = `${year}-${month}-${day}`
        } else {
          normalizedSlotDateForQuery = String(paymentRecord.slot_date).slice(0, 10)
        }
      }
    }
    
    // Find the slot_id from availability_slots table
    console.log('🔍 Looking up availability slot...');
    console.log('   Using normalized date for query:', normalizedSlotDateForQuery);
    const aTable = 'availability_slots'
    const ownerCol = 'qari_id'
    
    const slotQuery = await client.query(
      `SELECT slot_id FROM ${aTable}
       WHERE ${ownerCol} = $1 
         AND slot_date = $2::DATE
         AND start_time = $3
       LIMIT 1`,
      [paymentRecord.qari_id, normalizedSlotDateForQuery, paymentRecord.start_time]
    )
    
    let slotId = null
    if (slotQuery.rows.length > 0) {
      slotId = slotQuery.rows[0].slot_id
      console.log('   ✅ Found slot_id:', slotId);
    } else {
      console.warn('   ⚠️ No matching availability slot found');
      // Try to make slot_id nullable by checking if the column allows NULL
      // If not, we'll need to create a dummy slot or handle this differently
      const columnInfo = await client.query(
        `SELECT is_nullable 
         FROM information_schema.columns 
         WHERE table_name = 'calendar_bookings' AND column_name = 'slot_id'`
      )
      
      if (columnInfo.rows.length > 0 && columnInfo.rows[0].is_nullable === 'NO') {
        console.error('   ❌ slot_id column does not allow NULL values');
        throw new Error('Cannot create booking: slot_id is required but no matching availability slot found. Please ensure the Qari has created availability for this time slot.')
      } else {
        console.log('   ℹ️ slot_id column allows NULL, proceeding without slot_id');
      }
    }

    // Use the already normalized date from the slot query
    // This ensures booking_date exactly matches slot_date in the database
    // Both use the same normalization logic, so they will match perfectly
    const bookingDate = normalizedSlotDateForQuery
    
    // Final validation - ensure it's exactly YYYY-MM-DD format
    if (!bookingDate || !bookingDate.match(/^\d{4}-\d{2}-\d{2}$/)) {
      console.error('Date normalization failed:', {
        original: paymentRecord.slot_date,
        originalType: typeof paymentRecord.slot_date,
        isDate: paymentRecord.slot_date instanceof Date,
        normalized: bookingDate
      })
      throw new Error(`Failed to normalize booking date to YYYY-MM-DD format. Original: ${paymentRecord.slot_date}, Normalized: ${bookingDate}`)
    }
    
    // Normalize time formats to ensure consistency (ensure HH:MM:SS format)
    let normalizedStartTime = String(paymentRecord.start_time)
    if (normalizedStartTime.match(/^\d{2}:\d{2}$/)) {
      normalizedStartTime = normalizedStartTime + ':00'
    }
    
    let normalizedEndTime = String(endTime)
    if (normalizedEndTime.match(/^\d{2}:\d{2}$/)) {
      normalizedEndTime = normalizedEndTime + ':00'
    }
    
    console.log('📝 Creating booking record...');
    console.log('   Original slot_date type:', typeof paymentRecord.slot_date, paymentRecord.slot_date instanceof Date ? '(Date object)' : '(not Date)');
    console.log('   Original slot_date value:', paymentRecord.slot_date instanceof Date ? paymentRecord.slot_date.toISOString() : paymentRecord.slot_date);
    console.log('   Normalized booking date:', bookingDate, '(will be used for booking_date)');
    console.log('   Start time:', normalizedStartTime, '(normalized from:', paymentRecord.start_time, ')');
    console.log('   End time:', normalizedEndTime, '(normalized from:', endTime, ')');
    console.log('   ⚠️ IMPORTANT: booking_date must match slot_date format for availability query to work correctly');
    
    const bookingResult = await client.query(
      slotId
        ? `INSERT INTO calendar_bookings 
           (qari_id, student_id, booking_date, start_time, end_time, status, payment_intent_id, slot_id)
           VALUES ($1, $2, $3::DATE, $4, $5, 'confirmed', $6, $7)
           RETURNING id`
        : `INSERT INTO calendar_bookings 
           (qari_id, student_id, booking_date, start_time, end_time, status, payment_intent_id)
           VALUES ($1, $2, $3::DATE, $4, $5, 'confirmed', $6)
           RETURNING id`,
      slotId 
        ? [
            paymentRecord.qari_id,
            paymentRecord.student_id,
            bookingDate,
            normalizedStartTime,
            normalizedEndTime,
            paymentRecord.id,
            slotId
          ]
        : [
            paymentRecord.qari_id,
            paymentRecord.student_id,
            bookingDate,
            normalizedStartTime,
            normalizedEndTime,
            paymentRecord.id
          ]
    )

    const bookingId = bookingResult.rows[0].id
    console.log('   ✅ Booking created with ID:', bookingId);

    // Update payment record with booking_id
    await client.query(
      `UPDATE payment_intents SET booking_id = $1 WHERE id = $2`,
      [bookingId, paymentRecord.id]
    )

    // Create Google Calendar event with Google Meet link
    console.log('📅 Creating Google Calendar event with Meet link...');
    let meetingLink = null
    let calendarEventId = null
    
    try {
      // Use normalized bookingDate instead of raw paymentRecord.slot_date
      // to ensure consistent date format (YYYY-MM-DD string, not Date object)
      const calendarEvent = await createGoogleCalendarEventWithMeet({
        qariName: paymentRecord.qari_name,
        studentName: paymentRecord.student_name,
        studentEmail: paymentRecord.student_email,
        qariEmail: paymentRecord.qari_email,
        slot_date: bookingDate, // Use normalized date string, not Date object
        start_time: normalizedStartTime,
        end_time: normalizedEndTime,
        bookingId: bookingId
      })

      meetingLink = calendarEvent.meetLink
      calendarEventId = calendarEvent.calendarEventId
      console.log('   ✅ Google Meet link generated:', meetingLink);

      // Update booking with meeting link
      await client.query(
        `UPDATE calendar_bookings 
         SET meeting_link = $1, calendly_event_uri = $2, updated_at = NOW() 
         WHERE id = $3`,
        [meetingLink, calendarEventId, bookingId]
      )
    } catch (googleMeetError) {
      console.error('   ⚠️ Error creating Google Meet link:', googleMeetError.message);
      // Continue without meeting link - booking is still confirmed
    }

    await client.query('COMMIT')
    console.log('   ✅ Transaction committed');

    // Emit real-time booking update via WebSocket
    try {
      emitBookingCreated({
        qariId: paymentRecord.qari_id,
        slotDate: bookingDate, // Use normalized date
        startTime: normalizedStartTime,
        endTime: normalizedEndTime,
        bookingId: bookingId,
        studentId: paymentRecord.student_id
      });
      console.log('   📢 Real-time booking update emitted via WebSocket');
    } catch (socketError) {
      // Don't fail the booking if WebSocket fails
      console.warn('   ⚠️ Failed to emit WebSocket event:', socketError.message);
    }

    // Send confirmation emails (non-blocking)
    console.log('📧 Sending confirmation emails...');
    Promise.allSettled([
      sendPaymentConfirmation(
        paymentRecord.student_email,
        {
          amount: paymentRecord.amount / 100,
          currency: paymentRecord.currency,
          paymentIntentId: paymentIntentId,
          transactionDate: new Date(),
          studentName: paymentRecord.student_name,
          qariName: paymentRecord.qari_name,
          bookingId: bookingId,
          slotDate: bookingDate,
          startTime: normalizedStartTime,
          endTime: normalizedEndTime
        }
      ),
      sendBookingConfirmation(
        paymentRecord.student_email,
        {
          qariName: paymentRecord.qari_name,
          slotDate: paymentRecord.slot_date,
          startTime: paymentRecord.start_time,
          endTime: endTime,
          bookingId: bookingId
        },
        meetingLink
      ),
      notifyQariNewBooking(
        paymentRecord.qari_email,
        {
          studentName: paymentRecord.student_name,
          studentEmail: paymentRecord.student_email,
          slotDate: paymentRecord.slot_date,
          startTime: paymentRecord.start_time,
          endTime: endTime,
          bookingId: bookingId
        },
        meetingLink
      )
    ]).then(results => {
      results.forEach((result, index) => {
        const emailTypes = ['Payment Confirmation', 'Booking Confirmation', 'Qari Notification'];
        if (result.status === 'fulfilled') {
          console.log(`   ✅ ${emailTypes[index]} email sent`);
        } else {
          console.error(`   ❌ ${emailTypes[index]} email failed:`, result.reason?.message);
        }
      });
    }).catch(err => {
      console.error('   ❌ Error in email promise handling:', err);
    });

    console.log(`✅ Payment confirmed and booking created: Booking ${bookingId}`);

    res.json({
      success: true,
      message: 'Payment confirmed and booking created successfully',
      data: {
        bookingId: bookingId,
        meetingLink: meetingLink,
        slot_date: paymentRecord.slot_date,
        start_time: paymentRecord.start_time,
        end_time: endTime
      }
    })
  } catch (error) {
    await client.query('ROLLBACK')
    console.error('❌ Error confirming payment:', error);
    console.error('   Error details:', {
      message: error.message,
      stack: error.stack
    });
    res.status(500).json({ 
      success: false, 
      message: 'Failed to confirm payment: ' + error.message 
    })
  } finally {
    client.release()
  }
})

// Note: Webhook handler moved to app.js to be registered BEFORE express.json() middleware
// This is required because Stripe needs the raw request body for signature verification

// Handle successful payment: Create Calendly event and send emails
// This function is kept for reference but is now handled in app.js webhook handler
async function handleSuccessfulPayment(paymentIntent) {
  const client = await pool.connect()
  try {
    await client.query('BEGIN')

    const { qariId, studentId, slot_date, start_time, end_time, studentEmail, studentName, qariName } = paymentIntent.metadata

    // Update payment status
    await client.query(
      `UPDATE payment_intents SET status = 'succeeded', updated_at = NOW() 
       WHERE stripe_payment_intent_id = $1`,
      [paymentIntent.id]
    )

    // Get payment record
    const paymentRecord = await client.query(
      `SELECT * FROM payment_intents WHERE stripe_payment_intent_id = $1`,
      [paymentIntent.id]
    )

    if (paymentRecord.rows.length === 0) {
      throw new Error('Payment record not found')
    }

    const payment = paymentRecord.rows[0]

    // Get Qari's Calendly configuration
    const qariQuery = await client.query(
      `SELECT qd.event_type_uuid, u.email as qari_email
       FROM qari_details qd
       JOIN users u ON u.user_id = qd.user_id
       WHERE qd.user_id = $1`,
      [Number(qariId)]
    )

    if (qariQuery.rows.length === 0 || !qariQuery.rows[0].event_type_uuid) {
      throw new Error('Qari Calendly configuration not found')
    }

    const qariConfig = qariQuery.rows[0]
    const apiKey = process.env.CALENDLY_API_KEY

    if (!apiKey) {
      throw new Error('CALENDLY_API_KEY not configured')
    }

    // Create Calendly event
    const startDateTime = new Date(`${slot_date}T${start_time}`).toISOString()
    const endDateTime = new Date(`${slot_date}T${end_time}`).toISOString()

    const eventTypeUri = `https://api.calendly.com/event_types/${qariConfig.event_type_uuid}`

    const calendlyEvent = await createCalendlyEvent({
      apiKey,
      eventTypeUri,
      startTime: startDateTime,
      endTime: endDateTime,
      inviteeName: studentName,
      inviteeEmail: studentEmail,
      notes: `Booking created via payment (Payment Intent: ${paymentIntent.id})`
    })

    if (!calendlyEvent) {
      throw new Error('Failed to create Calendly event')
    }

    // Create booking record
    const bookingResult = await client.query(
      `INSERT INTO calendar_bookings 
       (qari_id, student_id, booking_date, start_time, end_time, status, calendly_event_uri, payment_intent_id)
       VALUES ($1, $2, $3, $4, $5, 'confirmed', $6, $7)
       RETURNING id as booking_id`,
      [
        Number(qariId),
        Number(studentId),
        slot_date,
        start_time,
        end_time,
        calendlyEvent.uri || null,
        payment.id
      ]
    )

    const bookingId = bookingResult.rows[0].booking_id

    // Update payment record with booking_id
    await client.query(
      `UPDATE payment_intents SET booking_id = $1 WHERE id = $2`,
      [bookingId, payment.id]
    )

    await client.query('COMMIT')

    // Send emails (non-blocking)
    const meetingLink = calendlyEvent.location?.location || calendlyEvent.location?.hangout_link || calendlyEvent.uri || ''

    Promise.all([
      sendPaymentConfirmation(studentEmail, {
        amount: payment.amount / 100,
        currency: payment.currency,
        paymentIntentId: paymentIntent.id,
        transactionDate: new Date(),
        studentName: studentName,
        qariName: qariName,
        bookingId: bookingId,
        slotDate: slot_date,
        startTime: start_time,
        endTime: end_time
      }),
      sendBookingConfirmation(studentEmail, {
        qariName,
        slotDate: slot_date,
        startTime: start_time,
        endTime: end_time,
        bookingId,
        meetingLink
      }),
      notifyQariNewBooking(qariConfig.qari_email, {
        studentName,
        studentEmail,
        slotDate: slot_date,
        startTime: start_time,
        endTime: end_time,
        bookingId,
        meetingLink
      })
    ]).catch(err => {
      console.error('Error sending emails:', err)
      // Don't fail the transaction if emails fail
    })

    console.log(`✅ Payment successful and booking created: Booking ${bookingId}, Payment ${paymentIntent.id}`)
  } catch (error) {
    await client.query('ROLLBACK')
    console.error('Error in handleSuccessfulPayment:', error)
    throw error
  } finally {
    client.release()
  }
}

export default router

