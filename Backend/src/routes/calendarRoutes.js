import express from 'express'
import pool from '../config/db.js'
import { authenticateToken } from '../middlewares/authMiddleware.js'
import { verifyToken } from '../utils/generateToken.js'
import { fetchCalendlyAvailability } from '../utils/calendly.js'
import { emitSlotCreated } from '../services/socketService.js'

// Fixed to match your actual database structure
const availabilityTable = 'availability_slots'
const availabilityOwnerCol = 'qari_id'

async function ensureAvailabilityMeta() {
  return { availabilityOwnerCol, availabilityTable }
}

const router = express.Router()

// Debug endpoint to check specific date slots
router.get('/debug/slots/:date', async (req, res) => {
  try {
    const { date } = req.params
    const { availabilityOwnerCol: ownerCol, availabilityTable: aTable } = await ensureAvailabilityMeta()

    console.log('Debug slots for date:', date, 'table:', aTable, 'ownerCol:', ownerCol)

    const result = await pool.query(`
      SELECT * FROM ${aTable} 
      WHERE slot_date = $1 
      ORDER BY start_time
    `, [date])

    console.log('Debug slots result:', result.rows)

    res.json({
      success: true,
      data: {
        date,
        table: aTable,
        ownerCol,
        slots: result.rows
      }
    })
  } catch (e) {
    console.error('Debug slots error:', e)
    res.status(500).json({ success: false, message: e.message })
  }
})

// Debug endpoint to check users table structure
router.get('/debug/users-table', async (req, res) => {
  try {
    // Check users table structure
    const columns = await pool.query(`
      SELECT column_name, data_type 
      FROM information_schema.columns 
      WHERE table_name = 'users'
      ORDER BY ordinal_position
    `)

    // Get sample data
    const sampleData = await pool.query(`
      SELECT * FROM users LIMIT 3
    `)

    res.json({
      success: true,
      data: {
        columns: columns.rows,
        sampleData: sampleData.rows
      }
    })
  } catch (e) {
    console.error('Debug users table error:', e)
    res.status(500).json({ success: false, message: e.message })
  }
})

// Debug endpoint to check table structure
router.get('/debug/tables', async (req, res) => {
  try {
    // Check what tables exist
    const tables = await pool.query(`
      SELECT table_name 
      FROM information_schema.tables 
      WHERE table_schema = 'public' 
      AND (table_name LIKE '%slot%' OR table_name LIKE '%availability%')
    `)

    let columns = []
    let sampleData = []
    let currentTable = null

    if (tables.rows.length > 0) {
      currentTable = tables.rows[0].table_name

      // Check structure of the first table found
      columns = await pool.query(`
        SELECT column_name, data_type 
        FROM information_schema.columns 
        WHERE table_name = $1
        ORDER BY ordinal_position
      `, [currentTable])

      // Get sample data
      sampleData = await pool.query(`
        SELECT * FROM ${currentTable} LIMIT 5
      `)
    }

    // Also check for bookings table structure
    const bookingsTable = await pool.query(`
      SELECT table_name 
      FROM information_schema.tables 
      WHERE table_schema = 'public' 
      AND table_name LIKE '%booking%'
    `)

    let bookingsColumns = []
    let bookingsSample = []

    if (bookingsTable.rows.length > 0) {
      const bookingsTableName = bookingsTable.rows[0].table_name
      bookingsColumns = await pool.query(`
        SELECT column_name, data_type 
        FROM information_schema.columns 
        WHERE table_name = $1
        ORDER BY ordinal_position
      `, [bookingsTableName])

      bookingsSample = await pool.query(`
        SELECT * FROM ${bookingsTableName} LIMIT 3
      `)
    }

    res.json({
      success: true,
      data: {
        currentTable,
        tables: tables.rows,
        columns: columns.rows,
        sampleData: sampleData.rows,
        bookingsTable: bookingsTable.rows,
        bookingsColumns: bookingsColumns.rows,
        bookingsSample: bookingsSample.rows,
        detectedMeta: { availabilityTable, availabilityOwnerCol }
      }
    })
  } catch (e) {
    console.error('Debug error:', e)
    res.status(500).json({ success: false, message: e.message })
  }
})

// Get availability for a qari in a month (fetches from database)
router.get('/availability', async (req, res) => {
  try {
    let { qariId, year, month } = req.query
    const y = Number(year), m = Number(month)
    if (!y || !m) return res.status(400).json({ success: false, message: 'year and month are required' })

    const start = new Date(y, m - 1, 1)
    const end = new Date(y, m, 0)
    const startDateStr = `${start.getFullYear()}-${String(start.getMonth() + 1).padStart(2, '0')}-${String(start.getDate()).padStart(2, '0')}`
    const endDateStr = `${end.getFullYear()}-${String(end.getMonth() + 1).padStart(2, '0')}-${String(end.getDate()).padStart(2, '0')}`

    console.log('Date range:', { startDateStr, endDateStr, start, end })

    // Optional personalization: extract user info from Authorization header if present
    let decodedUserId = null
    let decodedRole = null
    const authHeader = req.headers['authorization']
    if (authHeader && authHeader.startsWith('Bearer ')) {
      try {
        const token = authHeader.split(' ')[1]
        const decoded = verifyToken(token)
        decodedUserId = decoded?.userId || null
        decodedRole = decoded?.role || null
      } catch { /* ignore bad token for public endpoint */ }
    }

    // If caller is a Qari and qariId query param is missing, default to their own ID
    if (!qariId && decodedRole === 'qari' && decodedUserId) {
      qariId = String(decodedUserId)
    }

    if (!qariId) {
      return res.status(400).json({ success: false, message: 'qariId is required to fetch availability' })
    }

    console.log('GET availability - qariId:', qariId, 'year:', y, 'month:', m)

    // Get Qari information
    let qariInfo = null
    try {
      const qariQuery = await pool.query(
        `SELECT u.user_id, u.full_name as qari_name, u.email as qari_email
         FROM users u 
         WHERE u.user_id = $1 AND u.role = 'qari'`,
        [Number(qariId)]
      )

      if (qariQuery.rows.length === 0) {
        return res.status(404).json({ success: false, message: 'Qari not found' })
      }

      qariInfo = qariQuery.rows[0]
    } catch (dbError) {
      console.error('Error fetching Qari info:', dbError)
      return res.status(500).json({ success: false, message: 'Error fetching Qari information' })
    }

    // Fetch availability from database
    const { availabilityOwnerCol: ownerCol, availabilityTable: aTable } = await ensureAvailabilityMeta()
    let allAvailabilitySlots = []

    try {
      const availabilityQuery = await pool.query(
        `SELECT slot_id, slot_date, start_time, end_time, capacity, created_at, updated_at
         FROM ${aTable} 
         WHERE ${ownerCol} = $1 AND slot_date BETWEEN $2 AND $3
         ORDER BY slot_date, start_time`,
        [Number(qariId), startDateStr, endDateStr]
      )

      allAvailabilitySlots = availabilityQuery.rows.map(slot => {
        // Ensure slot_date is formatted as YYYY-MM-DD string
        // PostgreSQL DATE type returns dates, but we want to ensure consistent string format
        let slotDateStr = slot.slot_date
        if (slot.slot_date instanceof Date) {
          // If it's a Date object, format it as YYYY-MM-DD
          const year = slot.slot_date.getFullYear()
          const month = String(slot.slot_date.getMonth() + 1).padStart(2, '0')
          const day = String(slot.slot_date.getDate()).padStart(2, '0')
          slotDateStr = `${year}-${month}-${day}`
        } else if (typeof slot.slot_date === 'string') {
          // If it's already a string, ensure it's in YYYY-MM-DD format
          const dateMatch = slot.slot_date.match(/^(\d{4})-(\d{2})-(\d{2})/)
          if (dateMatch) {
            slotDateStr = slot.slot_date.slice(0, 10) // Take first 10 chars (YYYY-MM-DD)
          }
        }

        return {
          slot_id: slot.slot_id,
          slot_date: slotDateStr,
          start_time: slot.start_time,
          end_time: slot.end_time,
          capacity: slot.capacity || 1
        }
      })

      console.log(`📊 Total availability slots fetched from database: ${allAvailabilitySlots.length}`)
    } catch (dbError) {
      console.error('Error fetching availability slots:', dbError)
      return res.status(500).json({ success: false, message: 'Error fetching availability slots' })
    }

    // Check against existing bookings to mark slots as booked
    const isSelfQari = decodedRole === 'qari' && Number(qariId) === Number(decodedUserId)
    const studentIdParam = decodedUserId

    // Get existing bookings for this Qari in the date range
    // Query each table separately to avoid UNION column mismatch issues
    let allBookings = []

    try {
      const calendarBookings = await pool.query(
        `SELECT qari_id, booking_date, start_time, end_time, student_id, status, id as booking_id
         FROM calendar_bookings 
         WHERE qari_id = $1 AND booking_date BETWEEN $2 AND $3 AND status IN ('confirmed', 'hold')`,
        [Number(qariId), startDateStr, endDateStr]
      )
      allBookings = allBookings.concat(calendarBookings.rows)
    } catch (err) {
      console.warn('Error querying calendar_bookings:', err.message)
    }

    try {
      const legacyBookings = await pool.query(
        `SELECT qari_id, slot_date AS booking_date, start_time, end_time, student_id, status, booking_id
         FROM bookings 
         WHERE qari_id = $1 AND slot_date BETWEEN $2 AND $3 AND status IN ('confirmed', 'hold')`,
        [Number(qariId), startDateStr, endDateStr]
      )
      allBookings = allBookings.concat(legacyBookings.rows)
    } catch (err) {
      console.warn('Error querying bookings table (may not exist):', err.message)
    }

    // Create a map of booked slots
    // Normalize dates to YYYY-MM-DD format for consistent matching
    const bookedSlotsMap = new Map()
    allBookings.forEach(booking => {
      // Normalize booking_date to YYYY-MM-DD string format
      let bookingDateStr = booking.booking_date
      if (bookingDateStr instanceof Date) {
        const year = bookingDateStr.getFullYear()
        const month = String(bookingDateStr.getMonth() + 1).padStart(2, '0')
        const day = String(bookingDateStr.getDate()).padStart(2, '0')
        bookingDateStr = `${year}-${month}-${day}`
      } else if (typeof bookingDateStr === 'string') {
        // Ensure it's in YYYY-MM-DD format
        const dateMatch = bookingDateStr.match(/^(\d{4})-(\d{2})-(\d{2})/)
        if (dateMatch) {
          bookingDateStr = bookingDateStr.slice(0, 10) // Take first 10 chars
        }
      }

      // Normalize time formats (ensure consistent format)
      let startTimeStr = String(booking.start_time)
      if (startTimeStr.match(/^\d{2}:\d{2}$/)) {
        startTimeStr = startTimeStr + ':00'
      }
      startTimeStr = startTimeStr.slice(0, 8) // Ensure HH:MM:SS format

      let endTimeStr = String(booking.end_time)
      if (endTimeStr.match(/^\d{2}:\d{2}$/)) {
        endTimeStr = endTimeStr + ':00'
      }
      endTimeStr = endTimeStr.slice(0, 8) // Ensure HH:MM:SS format

      const key = `${bookingDateStr}_${startTimeStr}_${endTimeStr}`
      if (!bookedSlotsMap.has(key)) {
        bookedSlotsMap.set(key, [])
      }
      bookedSlotsMap.get(key).push(booking)
    })

    // Merge availability slots with booking information
    const formattedSlots = allAvailabilitySlots.map(slot => {
      // Normalize slot date and times for consistent matching
      let slotDateStr = String(slot.slot_date)
      const dateMatch = slotDateStr.match(/^(\d{4})-(\d{2})-(\d{2})/)
      if (dateMatch) {
        slotDateStr = slotDateStr.slice(0, 10) // Take first 10 chars
      }

      let startTimeStr = String(slot.start_time)
      if (startTimeStr.match(/^\d{2}:\d{2}$/)) {
        startTimeStr = startTimeStr + ':00'
      }
      startTimeStr = startTimeStr.slice(0, 8) // Ensure HH:MM:SS format

      let endTimeStr = String(slot.end_time)
      if (endTimeStr.match(/^\d{2}:\d{2}$/)) {
        endTimeStr = endTimeStr + ':00'
      }
      endTimeStr = endTimeStr.slice(0, 8) // Ensure HH:MM:SS format

      const key = `${slotDateStr}_${startTimeStr}_${endTimeStr}`
      const bookings = bookedSlotsMap.get(key) || []
      const bookedCount = bookings.length
      const capacity = slot.capacity || 1

      // Find student's own booking if viewing as student
      let bookingId = null
      let bookingStatus = null
      let studentName = null
      let studentEmail = null

      if (studentIdParam && !isSelfQari) {
        const studentBooking = bookings.find(b => b.student_id === studentIdParam)
        if (studentBooking) {
          bookingId = studentBooking.booking_id
          bookingStatus = studentBooking.status
        }
      }

      // Show slot if it's not fully booked OR if student has their own booking
      const isAvailable = bookedCount < capacity || (bookingId && bookingStatus)

      return {
        slot_id: slot.slot_id,
        slot_date: slot.slot_date,
        start_time: slot.start_time,
        end_time: slot.end_time,
        capacity: capacity,
        booked_count: bookedCount,
        booked: bookedCount >= capacity && !(bookingId && bookingStatus),
        booking_id: bookingId,
        booking_status: bookingStatus,
        student_name: studentName,
        student_email: studentEmail,
        qari_id: Number(qariId),
        qari_name: qariInfo.qari_name,
        qari_email: qariInfo.qari_email
      }
    })

    // Filter slots based on viewer role
    let finalSlots = formattedSlots
    if (!isSelfQari) {
      // For students, only show available slots or their own bookings
      finalSlots = formattedSlots.filter(slot =>
        slot.booked_count < slot.capacity || (slot.booking_id && slot.booking_status)
      )
    }

    console.log(`✅ Returning ${finalSlots.length} formatted slots (${allAvailabilitySlots.length} from database, ${allBookings.length} existing bookings)`)
    console.log(`   Role: ${decodedRole}, isSelfQari: ${isSelfQari}, studentIdParam: ${studentIdParam}`)

    res.json({
      success: true,
      data: {
        slots: finalSlots,
        month: m,
        year: y,
        qariId: Number(qariId),
        qariName: qariInfo.qari_name,
        meta: {
          availabilitySlotsCount: allAvailabilitySlots.length,
          totalFormattedSlots: formattedSlots.length,
          totalFinalSlots: finalSlots.length,
          existingBookingsCount: allBookings.length
        }
      }
    })
  } catch (e) {
    console.error('availability get error', e)
    res.status(500).json({ success: false, message: 'Internal error: ' + e.message })
  }
})

// Bulk delete availability slots (qari only) - MUST come before /:slotId route
router.delete('/availability/bulk', authenticateToken, async (req, res) => {
  try {
    console.log('Bulk delete request body:', req.body)
    console.log('User ID:', req.user?.userId)
    console.log('User object:', req.user)

    if (!req.user || !req.user.userId) {
      console.log('No user or userId found in request')
      return res.status(401).json({ success: false, message: 'User not authenticated' })
    }

    const { dates, startDate, endDate, weekStartDate } = req.body
    const { availabilityOwnerCol: ownerCol, availabilityTable: aTable } = await ensureAvailabilityMeta()

    console.log('Owner column:', ownerCol)

    let query, params

    if (dates && Array.isArray(dates) && dates.length > 0) {
      // Delete slots for specific dates
      const placeholders = dates.map((_, index) => `$${index + 2}`).join(',')
      query = `DELETE FROM ${aTable} 
               WHERE ${ownerCol} = $1 AND slot_date IN (${placeholders})`
      params = [req.user.userId, ...dates]
    } else if (startDate && endDate) {
      // Delete slots for date range
      query = `DELETE FROM ${aTable} 
               WHERE ${ownerCol} = $1 AND slot_date BETWEEN $2 AND $3`
      params = [req.user.userId, startDate, endDate]
    } else if (weekStartDate) {
      // Delete slots for a week (7 days starting from weekStartDate)
      const weekEndDate = new Date(weekStartDate)
      weekEndDate.setDate(weekEndDate.getDate() + 6)
      query = `DELETE FROM ${aTable} 
               WHERE ${ownerCol} = $1 AND slot_date BETWEEN $2 AND $3`
      params = [req.user.userId, weekStartDate, weekEndDate.toISOString().split('T')[0]]
    } else {
      console.log('No valid delete parameters provided')
      return res.status(400).json({ success: false, message: 'dates, startDate/endDate, or weekStartDate required' })
    }

    console.log('Bulk delete query:', query, 'params:', params)
    const result = await pool.query(query, params)
    console.log('Bulk deleted', result.rowCount, 'slots')

    res.json({
      success: true,
      message: `Successfully deleted ${result.rowCount} slot(s)`,
      deletedCount: result.rowCount
    })
  } catch (e) {
    console.error('bulk delete availability error:', e.message)
    console.error('Full error:', e)
    res.status(500).json({ success: false, message: 'Internal error: ' + e.message })
  }
})

// Delete availability slot (qari only) - MUST come after /bulk route
router.delete('/availability/:slotId', authenticateToken, async (req, res) => {
  try {
    const { slotId } = req.params
    const { availabilityOwnerCol: ownerCol, availabilityTable: aTable } = await ensureAvailabilityMeta()

    const result = await pool.query(
      `DELETE FROM ${aTable} 
       WHERE slot_id = $1 AND ${ownerCol} = $2`,
      [slotId, req.user.userId]
    )

    if (result.rowCount === 0) {
      return res.status(404).json({ success: false, message: 'Slot not found or not authorized' })
    }

    res.json({ success: true, message: 'Slot deleted successfully' })
  } catch (e) {
    console.error('delete availability error', e)
    res.status(500).json({ success: false, message: 'Internal error' })
  }
})

// Create availability slots (Qari only)
router.put('/availability', authenticateToken, async (req, res) => {
  try {
    const { slots } = req.body
    if (!Array.isArray(slots) || slots.length === 0) {
      return res.status(400).json({ success: false, message: 'slots array is required' })
    }

    // Verify user is a Qari
    const userCheck = await pool.query('SELECT role FROM users WHERE user_id = $1', [req.user.userId])
    if (userCheck.rows.length === 0 || userCheck.rows[0].role !== 'qari') {
      return res.status(403).json({ success: false, message: 'Only Qaris can create availability slots' })
    }

    const { availabilityOwnerCol: ownerCol, availabilityTable: aTable } = await ensureAvailabilityMeta()
    let createdSlots = 0

    // Insert each slot
    for (const slot of slots) {
      let { slot_date, start_time, end_time, capacity = 1 } = slot

      if (!slot_date || !start_time || !end_time) {
        console.warn('Skipping invalid slot - missing required fields:', { slot_date, start_time, end_time })
        continue // Skip invalid slots
      }

      // Normalize slot_date to ensure it's in YYYY-MM-DD format
      // This prevents timezone conversion issues
      const dateMatch = String(slot_date).match(/^(\d{4})-(\d{2})-(\d{2})$/)
      if (dateMatch) {
        // Already in correct format, use as-is
        slot_date = String(slot_date)
      } else {
        // Try to parse and format the date
        try {
          const dateObj = new Date(slot_date + 'T12:00:00')
          if (!isNaN(dateObj.getTime())) {
            const year = dateObj.getFullYear()
            const month = String(dateObj.getMonth() + 1).padStart(2, '0')
            const day = String(dateObj.getDate()).padStart(2, '0')
            slot_date = `${year}-${month}-${day}`
          } else {
            console.warn(`Invalid date format for slot: ${slot_date}, skipping`)
            continue
          }
        } catch (dateError) {
          console.warn(`Error parsing date ${slot_date}:`, dateError.message)
          continue
        }
      }

      console.log(`Creating slot - date: ${slot_date}, time: ${start_time}-${end_time}, capacity: ${capacity}`)

      try {
        await pool.query(
          `INSERT INTO ${aTable} (${ownerCol}, slot_date, start_time, end_time, capacity, created_at, updated_at)
           VALUES ($1, $2::DATE, $3, $4, $5, NOW(), NOW())
           ON CONFLICT (${ownerCol}, slot_date, start_time, end_time)
           DO UPDATE SET 
             capacity = EXCLUDED.capacity,
             updated_at = NOW()`,
          [req.user.userId, slot_date, start_time, end_time, capacity]
        )
        createdSlots++
        console.log(`✅ Successfully created slot for ${slot_date} ${start_time}-${end_time}`)

        // Emit real-time slot creation update via WebSocket
        try {
          emitSlotCreated({
            qariId: req.user.userId,
            slotDate: slot_date,
            startTime: start_time,
            endTime: end_time,
            capacity: capacity
          });
        } catch (socketError) {
          // Don't fail slot creation if WebSocket fails
          console.warn(`   ⚠️ Failed to emit WebSocket event for slot:`, socketError.message);
        }
      } catch (slotError) {
        console.warn(`Error creating slot for ${slot_date} ${start_time}-${end_time}:`, slotError.message)
      }
    }

    res.json({
      success: true,
      message: `Successfully created/updated ${createdSlots} availability slot(s)`,
      createdCount: createdSlots
    })
  } catch (e) {
    console.error('create availability error', e)
    res.status(500).json({ success: false, message: 'Internal error' })
  }
})

// Create direct booking (Student books a Qari's available slot)
router.post('/bookings/direct', authenticateToken, async (req, res) => {
  const client = await pool.connect()
  try {
    await client.query('BEGIN')

    const { qariId, slot_date, start_time, end_time } = req.body

    if (!qariId || !slot_date || !start_time) {
      return res.status(400).json({
        success: false,
        message: 'qariId, slot_date, and start_time are required'
      })
    }

    // Verify user is a student
    const userCheck = await client.query('SELECT role, full_name, email FROM users WHERE user_id = $1', [req.user.userId])
    if (userCheck.rows.length === 0) {
      return res.status(404).json({ success: false, message: 'User not found' })
    }

    const user = userCheck.rows[0]
    if (user.role !== 'student') {
      return res.status(403).json({ success: false, message: 'Only students can create bookings' })
    }

    // Get Qari information
    const qariQuery = await client.query(
      'SELECT user_id, full_name, email FROM users WHERE user_id = $1 AND role = $2',
      [Number(qariId), 'qari']
    )

    if (qariQuery.rows.length === 0) {
      return res.status(404).json({ success: false, message: 'Qari not found' })
    }

    const qari = qariQuery.rows[0]

    // Calculate end_time if not provided (default to 1 hour)
    let finalEndTime = end_time
    if (!finalEndTime) {
      const startDate = new Date(`${slot_date}T${start_time}`)
      startDate.setHours(startDate.getHours() + 1)
      finalEndTime = startDate.toTimeString().split(' ')[0]
    }

    // Check if the slot exists and is available
    const { availabilityOwnerCol: ownerCol, availabilityTable: aTable } = await ensureAvailabilityMeta()

    const slotCheck = await client.query(
      `SELECT slot_id, capacity FROM ${aTable} 
       WHERE ${ownerCol} = $1 AND slot_date = $2 AND start_time = $3 AND end_time = $4`,
      [Number(qariId), slot_date, start_time, finalEndTime]
    )

    if (slotCheck.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'This time slot is not available. Please select another time.'
      })
    }

    const slot = slotCheck.rows[0]
    const capacity = slot.capacity || 1

    // Check current bookings for this slot
    const bookingCheck = await client.query(
      `SELECT COUNT(*) as booking_count FROM calendar_bookings 
       WHERE qari_id = $1 AND booking_date = $2 AND start_time = $3 AND end_time = $4 
       AND status IN ('confirmed', 'hold')`,
      [Number(qariId), slot_date, start_time, finalEndTime]
    )

    const currentBookings = parseInt(bookingCheck.rows[0].booking_count)

    if (currentBookings >= capacity) {
      return res.status(400).json({
        success: false,
        message: 'This time slot is already fully booked. Please select another time.'
      })
    }

    // Check if student already has a booking for this slot
    const existingBooking = await client.query(
      `SELECT id FROM calendar_bookings 
       WHERE qari_id = $1 AND student_id = $2 AND booking_date = $3 AND start_time = $4 AND end_time = $5 
       AND status IN ('confirmed', 'hold')`,
      [Number(qariId), req.user.userId, slot_date, start_time, finalEndTime]
    )

    if (existingBooking.rows.length > 0) {
      return res.status(400).json({
        success: false,
        message: 'You already have a booking for this time slot.'
      })
    }

    // Create the booking
    const bookingResult = await client.query(
      `INSERT INTO calendar_bookings 
       (qari_id, student_id, booking_date, start_time, end_time, status, slot_id, created_at, updated_at)
       VALUES ($1, $2, $3, $4, $5, 'confirmed', $6, NOW(), NOW())
       RETURNING id, booking_date, start_time, end_time`,
      [Number(qariId), req.user.userId, slot_date, start_time, finalEndTime, slot.slot_id]
    )

    const booking = bookingResult.rows[0]

    // Generate Google Meet link using Google Calendar API
    const { createGoogleCalendarEventWithMeet } = await import('../utils/googleMeet.js')
    const calendarEvent = await createGoogleCalendarEventWithMeet({
      qariName: qari.full_name,
      studentName: user.full_name,
      studentEmail: user.email,
      qariEmail: qari.email,
      slot_date: booking.booking_date,
      start_time: booking.start_time,
      end_time: booking.end_time,
      bookingId: booking.id
    })

    const meetingLink = calendarEvent.meetLink

    // Update booking with meeting link
    await client.query(
      'UPDATE calendar_bookings SET meeting_link = $1, updated_at = NOW() WHERE id = $2',
      [meetingLink, booking.id]
    )

    // Send confirmation emails
    const { sendBookingConfirmation, notifyQariNewBooking } = await import('../utils/emailService.js')

    // Send email to student
    await sendBookingConfirmation(user.email, {
      qariName: qari.full_name,
      slotDate: booking.booking_date,
      startTime: booking.start_time,
      endTime: booking.end_time,
      bookingId: booking.id
    }, meetingLink)

    // Send email to Qari
    await notifyQariNewBooking(qari.email, {
      studentName: user.full_name,
      studentEmail: user.email,
      slotDate: booking.booking_date,
      startTime: booking.start_time,
      endTime: booking.end_time,
      bookingId: booking.id
    }, meetingLink)

    await client.query('COMMIT')

    res.json({
      success: true,
      data: {
        message: 'Booking confirmed successfully!',
        booking: {
          id: booking.id,
          qariName: qari.full_name,
          date: booking.booking_date,
          startTime: booking.start_time,
          endTime: booking.end_time,
          meetingLink: meetingLink
        }
      }
    })
  } catch (e) {
    await client.query('ROLLBACK')
    console.error('direct booking error', e)
    res.status(500).json({ success: false, message: 'Internal error: ' + e.message })
  } finally {
    client.release()
  }
})

// Delete booking (student only)
router.delete('/bookings/:bookingId', authenticateToken, async (req, res) => {
  try {
    const { bookingId } = req.params

    const result = await pool.query(
      `DELETE FROM calendar_bookings 
       WHERE id = $1 AND student_id = $2`,
      [bookingId, req.user.userId]
    )

    if (result.rowCount === 0) {
      return res.status(404).json({ success: false, message: 'Booking not found or not authorized' })
    }

    res.json({ success: true, message: 'Booking cancelled successfully' })
  } catch (e) {
    console.error('delete booking error', e)
    res.status(500).json({ success: false, message: 'Internal error' })
  }
})


// Confirm a booking (convert hold to confirmed)
router.post('/bookings/confirm', authenticateToken, async (req, res) => {
  const client = await pool.connect()
  try {
    await client.query('BEGIN')

    const { booking_id, calendly_event_uri } = req.body
    if (!booking_id) {
      return res.status(400).json({ success: false, message: 'booking_id is required' })
    }

    // First, clean up expired holds
    await client.query(`UPDATE calendar_bookings SET status='expired', updated_at=NOW() WHERE status='hold' AND expires_at < NOW()`)

    // Update the booking to confirmed status
    const upd = await client.query(
      `UPDATE calendar_bookings SET status='confirmed', updated_at=NOW${calendly_event_uri ? ', calendly_event_uri=$3' : ''}
       WHERE id=$1 AND student_id=$2 AND status='hold' AND expires_at > NOW()
       RETURNING id as booking_id, qari_id, booking_date, start_time, end_time`,
      calendly_event_uri ? [booking_id, req.user.userId, calendly_event_uri] : [booking_id, req.user.userId]
    )

    if (upd.rowCount === 0) {
      return res.status(400).json({ success: false, message: 'Hold expired or not found' })
    }

    const booking = upd.rows[0]

    // If this is a Calendly booking, create the event
    if (calendly_event_uri) {
      // Store the Calendly event reference
      await client.query(
        `INSERT INTO calendly_events (qari_id, student_id, event_uri, start_time, end_time, status, created_at)
         VALUES ($1, $2, $3, $4, $5, 'scheduled', NOW())
         ON CONFLICT (event_uri) DO UPDATE SET 
         start_time = EXCLUDED.start_time,
         end_time = EXCLUDED.end_time,
         updated_at = NOW()`,
        [booking.qari_id, req.user.userId, calendly_event_uri, booking.booking_date + ' ' + booking.start_time, booking.booking_date + ' ' + booking.end_time]
      )
    }

    await client.query('COMMIT')
    res.json({ success: true, data: { booking_id: booking.booking_id } })
  } catch (e) {
    await client.query('ROLLBACK')
    console.error('confirm error', e)
    res.status(500).json({ success: false, message: 'Internal error' })
  } finally {
    client.release()
  }
})


// Cancel a booking
router.post('/bookings/cancel', authenticateToken, async (req, res) => {
  const client = await pool.connect()
  try {
    await client.query('BEGIN')

    const { booking_id } = req.body
    if (!booking_id) {
      return res.status(400).json({ success: false, message: 'booking_id is required' })
    }

    // Get booking details before cancelling
    const booking = await client.query(
      `SELECT id as booking_id, qari_id, calendly_event_uri FROM calendar_bookings 
       WHERE id=$1 AND student_id=$2 AND status IN ('hold','confirmed')`,
      [booking_id, req.user.userId]
    )

    if (booking.rowCount === 0) {
      return res.status(400).json({ success: false, message: 'Booking not found' })
    }

    const bookingData = booking.rows[0]

    // Cancel the booking
    const upd = await client.query(
      `UPDATE calendar_bookings SET status='cancelled', updated_at=NOW()
       WHERE id=$1 AND student_id=$2 AND status IN ('hold','confirmed')
       RETURNING id as booking_id`,
      [booking_id, req.user.userId]
    )

    if (upd.rowCount === 0) {
      return res.status(400).json({ success: false, message: 'Booking not found' })
    }

    // If this was a Calendly booking, cancel the Calendly event too
    if (bookingData.calendly_event_uri) {
      await client.query(
        `UPDATE calendly_events SET status='cancelled', updated_at=NOW() WHERE event_uri=$1`,
        [bookingData.calendly_event_uri]
      )
    }

    await client.query('COMMIT')
    res.json({ success: true, message: 'Booking cancelled successfully' })
  } catch (e) {
    await client.query('ROLLBACK')
    console.error('cancel error', e)
    res.status(500).json({ success: false, message: 'Internal error' })
  } finally {
    client.release()
  }
})

// Get all bookings (Admin only)
router.get('/bookings/admin/all', authenticateToken, async (req, res) => {
  try {
    console.log('GET /bookings/admin/all request received');
    console.log('User ID from token:', req.user.userId);

    // Verify user is an admin
    const userCheck = await pool.query('SELECT role FROM users WHERE user_id = $1', [req.user.userId])

    if (userCheck.rows.length === 0) {
      console.log('User not found in DB');
      return res.status(403).json({ success: false, message: 'Access denied. User not found.' })
    }

    console.log('User role in DB:', userCheck.rows[0].role);

    if (userCheck.rows[0].role !== 'admin') {
      console.log('User is not admin. Access denied.');
      return res.status(403).json({ success: false, message: 'Access denied. Admin only.' })
    }

    const result = await pool.query(
      `SELECT 
        b.id as booking_id, 
        b.qari_id, 
        b.student_id, 
        b.booking_date, 
        b.start_time, 
        b.end_time, 
        b.status, 
        b.created_at,
        q.full_name as qari_name,
        q.email as qari_email,
        s.full_name as student_name,
        s.email as student_email
       FROM calendar_bookings b
       JOIN users q ON q.user_id = b.qari_id
       JOIN users s ON s.user_id = b.student_id
       ORDER BY b.booking_date DESC, b.start_time DESC`
    )

    console.log(`Found ${result.rows.length} bookings`);
    res.json({ success: true, data: { bookings: result.rows } })
  } catch (e) {
    console.error('get all bookings error', e)
    res.status(500).json({ success: false, message: 'Internal error' })
  }
})

// Get student's bookings
router.get('/bookings/student', authenticateToken, async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT 
        b.id as booking_id, b.qari_id, b.booking_date, b.start_time, b.end_time, b.status, b.created_at,
        u.full_name as qari_name
       FROM calendar_bookings b
       JOIN users u ON u.user_id = b.qari_id
       WHERE b.student_id = $1
       ORDER BY b.booking_date DESC, b.start_time DESC`,
      [req.user.userId]
    )

    res.json({ success: true, data: { bookings: result.rows } })
  } catch (e) {
    console.error('get student bookings error', e)
    res.status(500).json({ success: false, message: 'Internal error' })
  }
})

// Get qari's bookings
router.get('/bookings/qari', authenticateToken, async (req, res) => {
  try {
    console.log('Getting qari bookings for user:', req.user.userId)

    const result = await pool.query(
      `SELECT 
        b.id as booking_id, b.student_id, b.booking_date, b.start_time, b.end_time, b.status, b.created_at,
        u.full_name as student_name
       FROM calendar_bookings b
       JOIN users u ON u.user_id = b.student_id
       WHERE b.qari_id = $1
       ORDER BY b.booking_date DESC, b.start_time DESC`,
      [req.user.userId]
    )

    console.log('Found bookings:', result.rows.length)
    res.json({ success: true, data: { bookings: result.rows } })
  } catch (e) {
    console.error('get qari bookings error', e)
    res.status(500).json({ success: false, message: 'Internal error' })
  }
})

// Get student's upcoming bookings
router.get('/bookings/student/upcoming', authenticateToken, async (req, res) => {
  try {
    const now = new Date()
    const today = now.toISOString().split('T')[0]
    const currentTime = now.toTimeString().split(' ')[0]

    const result = await pool.query(
      `SELECT 
        b.id as booking_id, b.qari_id, b.booking_date, b.start_time, b.end_time, b.status, b.created_at,
        u.full_name as qari_name
       FROM calendar_bookings b
       JOIN users u ON u.user_id = b.qari_id
       WHERE b.student_id = $1 
         AND (
           b.booking_date > $2 
           OR (b.booking_date = $2 AND b.start_time > $3)
         )
       ORDER BY b.booking_date ASC, b.start_time ASC`,
      [req.user.userId, today, currentTime]
    )

    res.json({ success: true, data: { bookings: result.rows } })
  } catch (e) {
    console.error('get student upcoming bookings error', e)
    res.status(500).json({ success: false, message: 'Internal error' })
  }
})

// Get student's past bookings
router.get('/bookings/student/past', authenticateToken, async (req, res) => {
  try {
    const now = new Date()
    const today = now.toISOString().split('T')[0]
    const currentTime = now.toTimeString().split(' ')[0]

    const result = await pool.query(
      `SELECT 
        b.id as booking_id, b.qari_id, b.booking_date, b.start_time, b.end_time, b.status, b.created_at,
        u.full_name as qari_name
       FROM calendar_bookings b
       JOIN users u ON u.user_id = b.qari_id
       WHERE b.student_id = $1 
         AND (
           b.booking_date < $2 
           OR (b.booking_date = $2 AND b.start_time <= $3)
         )
       ORDER BY b.booking_date DESC, b.start_time DESC`,
      [req.user.userId, today, currentTime]
    )

    res.json({ success: true, data: { bookings: result.rows } })
  } catch (e) {
    console.error('get student past bookings error', e)
    res.status(500).json({ success: false, message: 'Internal error' })
  }
})

// Get qari's upcoming bookings
router.get('/bookings/qari/upcoming', authenticateToken, async (req, res) => {
  try {
    const now = new Date()
    const today = now.toISOString().split('T')[0]
    const currentTime = now.toTimeString().split(' ')[0]

    const result = await pool.query(
      `SELECT 
        b.id as booking_id, b.student_id, b.booking_date, b.start_time, b.end_time, b.status, b.created_at,
        u.full_name as student_name
       FROM calendar_bookings b
       JOIN users u ON u.user_id = b.student_id
       WHERE b.qari_id = $1 
         AND (
           b.booking_date > $2 
           OR (b.booking_date = $2 AND b.start_time > $3)
         )
       ORDER BY b.booking_date ASC, b.start_time ASC`,
      [req.user.userId, today, currentTime]
    )

    res.json({ success: true, data: { bookings: result.rows } })
  } catch (e) {
    console.error('get qari upcoming bookings error', e)
    res.status(500).json({ success: false, message: 'Internal error' })
  }
})

// Get qari's past bookings
router.get('/bookings/qari/past', authenticateToken, async (req, res) => {
  try {
    const now = new Date()
    const today = now.toISOString().split('T')[0]
    const currentTime = now.toTimeString().split(' ')[0]

    const result = await pool.query(
      `SELECT 
        b.id as booking_id, b.student_id, b.booking_date, b.start_time, b.end_time, b.status, b.created_at,
        u.full_name as student_name
       FROM calendar_bookings b
       JOIN users u ON u.user_id = b.student_id
       WHERE b.qari_id = $1 
         AND (
           b.booking_date < $2 
           OR (b.booking_date = $2 AND b.start_time <= $3)
         )
       ORDER BY b.booking_date DESC, b.start_time DESC`,
      [req.user.userId, today, currentTime]
    )

    res.json({ success: true, data: { bookings: result.rows } })
  } catch (e) {
    console.error('get qari past bookings error', e)
    res.status(500).json({ success: false, message: 'Internal error' })
  }
})

// Cleanup expired holds (utility endpoint)
router.post('/bookings/cleanup', authenticateToken, async (req, res) => {
  try {
    const result = await pool.query(
      `UPDATE calendar_bookings SET status='expired', updated_at=NOW() 
       WHERE status='hold' AND expires_at < NOW()`
    )

    res.json({
      success: true,
      message: `Cleaned up ${result.rowCount} expired holds`,
      cleanedCount: result.rowCount
    })
  } catch (e) {
    console.error('cleanup expired holds error', e)
    res.status(500).json({ success: false, message: 'Internal error' })
  }
})

export default router


