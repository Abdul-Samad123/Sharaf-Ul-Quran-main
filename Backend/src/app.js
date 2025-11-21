import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import dotenv from 'dotenv';

dotenv.config();

// Import routes
import authRoutes from './routes/authRoutes.js';
import calendarRoutes from './routes/calendarRoutes.js';
import calendlyRoutes from './routes/calendlyRoutes.js';
import paymentRoutes from './routes/paymentRoutes.js';
import studentAnalyticsRoutes from './routes/studentAnalyticsRoutes.js';
import earningsRoutes from './routes/earningsRoutes.js';

// Import middleware
import { errorHandler } from './middlewares/authMiddleware.js';

const app = express();

// Security middleware - Temporarily disabled for CORS debugging
// app.use(helmet());

// Rate limiting - Increased for development
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 1000, // limit each IP to 1000 requests per windowMs (increased for development)
  message: {
    success: false,
    message: 'Too many requests from this IP, please try again later.'
  }
});
app.use(limiter);

// CORS configuration
console.log('CORS_ORIGIN env var:', process.env.CORS_ORIGIN);

// CORS configuration - Simplified for development
console.log('Setting up CORS middleware...');
app.use(cors({
  origin: true, // Allow all origins in development
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS', 'PATCH'],
  allowedHeaders: ['Content-Type', 'Authorization', 'Origin', 'X-Requested-With', 'Accept', 'X-HTTP-Method-Override'],
  optionsSuccessStatus: 200,
  preflightContinue: false
}));
console.log('CORS middleware configured');

// Stripe webhook endpoint MUST be registered BEFORE express.json() middleware
// because Stripe needs the raw request body for signature verification
app.post('/api/payment/webhook', express.raw({ type: 'application/json' }), async (req, res) => {
  console.log('🔔 ===== WEBHOOK RECEIVED =====');
  console.log('   Timestamp:', new Date().toISOString());
  console.log('   Method:', req.method);
  console.log('   URL:', req.url);

  // Import Stripe and other dependencies inline to avoid circular issues
  const Stripe = (await import('stripe')).default;
  const pool = (await import('./config/db.js')).default;
  const { createCalendlyEvent } = await import('./utils/calendly.js');
  const { sendBookingConfirmation, sendPaymentConfirmation, notifyQariNewBooking } = await import('./utils/emailService.js');

  let stripe = null;
  if (process.env.STRIPE_SECRET_KEY) {
    stripe = new Stripe(process.env.STRIPE_SECRET_KEY, {
      apiVersion: '2024-12-18.acacia'
    });
    console.log('   ✅ Stripe initialized');
  }

  if (!stripe) {
    console.warn('   ❌ Stripe not configured, ignoring webhook');
    return res.status(503).json({ success: false, message: 'Stripe is not configured' });
  }

  const sig = req.headers['stripe-signature'];
  const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;
  console.log('   Webhook secret configured:', webhookSecret ? 'Yes' : 'No');

  let event;

  try {
    if (!webhookSecret) {
      console.warn('STRIPE_WEBHOOK_SECRET not configured, skipping webhook verification');
      event = JSON.parse(req.body.toString());
    } else {
      event = stripe.webhooks.constructEvent(req.body, sig, webhookSecret);
    }
  } catch (err) {
    console.error('Webhook signature verification failed:', err.message);
    return res.status(400).send(`Webhook Error: ${err.message}`);
  }

  // Handle payment_intent.succeeded event
  if (event.type === 'payment_intent.succeeded') {
    const paymentIntent = event.data.object;

    console.log('🔔 Webhook received: payment_intent.succeeded');
    console.log('   Payment Intent ID:', paymentIntent.id);
    console.log('   Amount:', paymentIntent.amount);
    console.log('   Currency:', paymentIntent.currency);

    try {
      // Find the payment intent in our database
      console.log('📊 Looking up payment intent in database...');
      const paymentQuery = await pool.query(
        `SELECT * FROM payment_intents WHERE stripe_payment_intent_id = $1`,
        [paymentIntent.id]
      );

      console.log('   Found payment records:', paymentQuery.rows.length);

      if (paymentQuery.rows.length === 0) {
        console.warn(`Payment intent ${paymentIntent.id} not found in database. This may be a test event from Stripe CLI.`);
        // For test events from Stripe CLI, return 200 to acknowledge receipt
        // In production, you might want to return 404 to trigger retries
        if (process.env.NODE_ENV === 'development') {
          return res.status(200).json({ received: true, message: 'Test event received (payment intent not in database)' });
        }
        return res.status(404).json({ success: false, message: 'Payment intent not found' });
      }

      const paymentRecord = paymentQuery.rows[0];

      // Update payment status to succeeded
      await pool.query(
        `UPDATE payment_intents SET status = 'succeeded', updated_at = NOW() 
         WHERE stripe_payment_intent_id = $1`,
        [paymentIntent.id]
      );

      // Get booking and Qari details first to check if booking exists
      const bookingQuery = await pool.query(
        `SELECT cb.*, qd.event_type_uuid, qd.calendly_url, qd.calendly_api_key,
                u_student.email as student_email, u_student.full_name as student_name,
                u_qari.email as qari_email, u_qari.full_name as qari_name
         FROM payment_intents pi
         LEFT JOIN calendar_bookings cb ON cb.payment_intent_id = pi.id
         JOIN users u_student ON pi.student_id = u_student.user_id
         JOIN users u_qari ON pi.qari_id = u_qari.user_id
         LEFT JOIN qari_details qd ON qd.user_id = u_qari.user_id
         WHERE pi.stripe_payment_intent_id = $1`,
        [paymentIntent.id]
      );

      if (bookingQuery.rows.length > 0) {
        const paymentData = bookingQuery.rows[0];
        console.log('📋 Payment data retrieved:');
        console.log('   Student:', paymentData.student_name, `(${paymentData.student_email})`);
        console.log('   Qari:', paymentData.qari_name, `(${paymentData.qari_email})`);
        console.log('   Slot Date:', paymentRecord.slot_date);
        console.log('   Start Time:', paymentRecord.start_time);
        console.log('   End Time:', paymentRecord.end_time);

        let bookingId = paymentData.id; // This is the calendar_bookings.id if it exists

        // Create booking if it doesn't exist
        if (!bookingId) {
          console.log('📝 Creating new booking record...');
          const bookingInsert = await pool.query(
            `INSERT INTO calendar_bookings 
             (qari_id, student_id, booking_date, start_time, end_time, status, payment_intent_id)
             VALUES ($1, $2, $3, $4, $5, 'confirmed', $6)
             RETURNING id`,
            [
              paymentRecord.qari_id,
              paymentRecord.student_id,
              paymentRecord.slot_date,
              paymentRecord.start_time,
              paymentRecord.end_time,
              paymentRecord.id // payment_intents.id
            ]
          );
          bookingId = bookingInsert.rows[0].id;
          console.log('   ✅ Booking created with ID:', bookingId);

          // Update payment_intents with booking_id
          await pool.query(
            `UPDATE payment_intents SET booking_id = $1 WHERE id = $2`,
            [bookingId, paymentRecord.id]
          );
        } else {
          console.log('   ✅ Booking already exists with ID:', bookingId);
          // Update existing booking status
          await pool.query(
            `UPDATE calendar_bookings SET status = 'confirmed', updated_at = NOW() 
             WHERE id = $1`,
            [bookingId]
          );
        }

        // Create Google Calendar event with Google Meet link
        console.log('📅 Creating Google Calendar event with Meet link...');
        try {
          // Get slot details from payment record
          const slotDate = paymentRecord.slot_date;
          const startTime = paymentRecord.start_time;
          const endTime = paymentRecord.end_time || (() => {
            // Calculate end time if not provided (default 1 hour)
            const start = new Date(`${slotDate}T${startTime}`);
            start.setHours(start.getHours() + 1);
            return start.toTimeString().split(' ')[0];
          })();

          // Import Google Meet utility
          const { createGoogleCalendarEventWithMeet } = await import('./utils/googleMeet.js');

          // Create Google Calendar event with Meet link
          const calendarEvent = await createGoogleCalendarEventWithMeet({
            qariName: paymentData.qari_name,
            studentName: paymentData.student_name,
            studentEmail: paymentData.student_email,
            qariEmail: paymentData.qari_email,
            slot_date: slotDate,
            start_time: startTime,
            end_time: endTime,
            bookingId: bookingId
          });

          const meetingLink = calendarEvent.meetLink;
          console.log('   ✅ Google Meet link generated:', meetingLink);

          // Update booking with meeting link and calendar event ID
          await pool.query(
            `UPDATE calendar_bookings 
             SET meeting_link = $1, 
                 calendly_event_uri = $2,
                 updated_at = NOW() 
             WHERE id = $3`,
            [
              meetingLink,
              calendarEvent.calendarEventId || null, // Store calendar event ID in calendly_event_uri column for now
              bookingId
            ]
          );
          console.log('   ✅ Booking updated with meeting link');

          // Send confirmation emails with real Google Meet link
          console.log('📧 Sending confirmation emails...');
          console.log('   To student:', paymentData.student_email);
          console.log('   To Qari:', paymentData.qari_email);

          const emailResults = await Promise.allSettled([
            sendPaymentConfirmation(
              paymentData.student_email,
              {
                amount: paymentRecord.amount / 100,
                currency: paymentRecord.currency,
                paymentIntentId: paymentIntent.id,
                transactionDate: new Date(),
                studentName: paymentData.student_name,
                qariName: paymentData.qari_name,
                bookingId: bookingId,
                slotDate: slotDate,
                startTime: startTime,
                endTime: endTime
              }
            ),
            sendBookingConfirmation(
              paymentData.student_email,
              {
                qariName: paymentData.qari_name,
                slotDate: slotDate,
                startTime: startTime,
                endTime: endTime,
                bookingId: bookingId
              },
              meetingLink
            ),
            notifyQariNewBooking(
              paymentData.qari_email,
              {
                studentName: paymentData.student_name,
                studentEmail: paymentData.student_email,
                slotDate: slotDate,
                startTime: startTime,
                endTime: endTime,
                bookingId: bookingId
              },
              meetingLink
            )
          ]);

          // Log email results
          emailResults.forEach((result, index) => {
            const emailTypes = ['Payment Confirmation', 'Booking Confirmation', 'Qari Notification'];
            if (result.status === 'fulfilled') {
              console.log(`   ✅ ${emailTypes[index]} email sent successfully`);
            } else {
              console.error(`   ❌ ${emailTypes[index]} email failed:`, result.reason);
            }
          });

          console.log(`✅ Google Meet link created and emails sent for booking ${bookingId}`);

        } catch (googleMeetError) {
          console.error('❌ Error creating Google Calendar event with Meet:', googleMeetError);
          console.error('   Error details:', {
            message: googleMeetError.message,
            stack: googleMeetError.stack,
            code: googleMeetError.code
          });
          // Continue even if Google Meet creation fails - booking is still confirmed
          // Send emails without meeting link
          console.log('📧 Sending emails without meeting link (fallback)...');
          try {
            const emailResults = await Promise.allSettled([
              sendPaymentConfirmation(
                paymentData.student_email,
                {
                  amount: paymentRecord.amount / 100,
                  currency: paymentRecord.currency,
                  paymentIntentId: paymentIntent.id,
                  transactionDate: new Date(),
                  studentName: paymentData.student_name,
                  qariName: paymentData.qari_name,
                  bookingId: bookingId,
                  slotDate: paymentRecord.slot_date,
                  startTime: paymentRecord.start_time,
                  endTime: paymentRecord.end_time
                }
              ),
              sendBookingConfirmation(
                paymentData.student_email,
                {
                  qariName: paymentData.qari_name,
                  slotDate: paymentRecord.slot_date,
                  startTime: paymentRecord.start_time,
                  endTime: paymentRecord.end_time,
                  bookingId: bookingId
                },
                null // No meeting link
              ),
              notifyQariNewBooking(
                paymentData.qari_email,
                {
                  studentName: paymentData.student_name,
                  studentEmail: paymentData.student_email,
                  slotDate: paymentRecord.slot_date,
                  startTime: paymentRecord.start_time,
                  endTime: paymentRecord.end_time,
                  bookingId: bookingId
                },
                null // No meeting link
              )
            ]);

            // Log email results
            emailResults.forEach((result, index) => {
              const emailTypes = ['Payment Confirmation', 'Booking Confirmation', 'Qari Notification'];
              if (result.status === 'fulfilled') {
                console.log(`   ✅ ${emailTypes[index]} email sent successfully (without meeting link)`);
              } else {
                console.error(`   ❌ ${emailTypes[index]} email failed:`, result.reason);
              }
            });
          } catch (emailError) {
            console.error('❌ Error sending confirmation emails:', emailError);
            console.error('   Error details:', {
              message: emailError.message,
              stack: emailError.stack
            });
          }
        }
      } else {
        console.warn('⚠️ No booking data found for payment intent');
      }

      res.json({ received: true, eventType: event.type });
    } catch (error) {
      console.error('Error processing webhook:', error);
      res.status(500).json({ success: false, message: 'Internal server error' });
    }
  } else if (event.type === 'payment_intent.payment_failed') {
    const paymentIntent = event.data.object;

    try {
      await pool.query(
        `UPDATE payment_intents SET status = 'failed', updated_at = NOW() 
         WHERE stripe_payment_intent_id = $1`,
        [paymentIntent.id]
      );

      // Find and update booking if it exists
      const bookingUpdateQuery = await pool.query(
        `SELECT cb.id FROM calendar_bookings cb
         JOIN payment_intents pi ON cb.payment_intent_id = pi.id
         WHERE pi.stripe_payment_intent_id = $1`,
        [paymentIntent.id]
      );

      if (bookingUpdateQuery.rows.length > 0) {
        await pool.query(
          `UPDATE calendar_bookings SET status = 'cancelled', updated_at = NOW() 
           WHERE id = $1`,
          [bookingUpdateQuery.rows[0].id]
        );
      }

      res.json({ received: true, eventType: event.type });
    } catch (error) {
      console.error('Error processing failed payment webhook:', error);
      res.status(500).json({ success: false, message: 'Internal server error' });
    }
  } else {
    res.json({ received: true, eventType: event.type });
  }
});

// Body parsing middleware (AFTER webhook route)
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

// Health check endpoint
app.get('/health', (req, res) => {
  res.json({
    success: true,
    message: 'Quranic Backend API is running',
    timestamp: new Date().toISOString()
  });
});

// API routes
app.use('/api/auth', authRoutes);
app.use('/api/calendar', calendarRoutes);
app.use('/api/calendly', calendlyRoutes);
app.use('/api/payment', paymentRoutes);
app.use('/api/analytics', studentAnalyticsRoutes);
app.use('/api/earnings', earningsRoutes);

// 404 handler
app.use('*', (req, res) => {
  res.status(404).json({
    success: false,
    message: 'Route not found'
  });
});

// Error handling middleware
app.use(errorHandler);

export default app;
