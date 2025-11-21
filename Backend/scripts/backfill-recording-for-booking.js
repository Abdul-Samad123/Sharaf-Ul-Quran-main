import pool from '../src/config/db.js'
import { scheduleFirefliesRecording } from '../src/utils/firefliesService.js'

async function backfillRecording(bookingId) {
  console.log(`🔄 Backfilling recording for booking ${bookingId}...\n`)
  
  let client
  
  try {
    client = await pool.connect()
    
    // Get booking details
    const bookingResult = await client.query(`
      SELECT 
        cb.id,
        cb.booking_date,
        cb.start_time,
        cb.end_time,
        cb.meeting_link,
        cb.recording_consent,
        u_qari.user_id as qari_id,
        u_qari.email as qari_email,
        u_student.user_id as student_id,
        u_student.email as student_email
      FROM calendar_bookings cb
      JOIN users u_qari ON cb.qari_id = u_qari.user_id
      JOIN users u_student ON cb.student_id = u_student.user_id
      WHERE cb.id = $1
    `, [bookingId])
    
    if (bookingResult.rows.length === 0) {
      console.error(`❌ Booking ${bookingId} not found`)
      return
    }
    
    const booking = bookingResult.rows[0]
    
    if (!booking.recording_consent) {
      console.error(`❌ Booking ${bookingId} does not have recording consent`)
      return
    }
    
    console.log('📋 Booking details:')
    console.log(`   Date: ${booking.booking_date} ${booking.start_time} - ${booking.end_time}`)
    console.log(`   Qari: ${booking.qari_email} (ID: ${booking.qari_id})`)
    console.log(`   Student: ${booking.student_email} (ID: ${booking.student_id})`)
    console.log(`   Meeting Link: ${booking.meeting_link || 'Not available'}\n`)
    
    // Check if recording already exists
    const existingRecording = await client.query(
      `SELECT * FROM meeting_recordings WHERE booking_id = $1`,
      [bookingId]
    )
    
    if (existingRecording.rows.length > 0) {
      console.log('⚠️ Recording record already exists for this booking')
      console.log(`   Recording ID: ${existingRecording.rows[0].id}`)
      console.log(`   Status: ${existingRecording.rows[0].recording_status}`)
      return
    }
    
    // Create start and end datetime
    // Handle date format (could be Date object or string)
    let bookingDateStr = booking.booking_date
    if (booking.booking_date instanceof Date) {
      const year = booking.booking_date.getFullYear()
      const month = String(booking.booking_date.getMonth() + 1).padStart(2, '0')
      const day = String(booking.booking_date.getDate()).padStart(2, '0')
      bookingDateStr = `${year}-${month}-${day}`
    } else if (typeof booking.booking_date === 'string') {
      // Extract just the date part (YYYY-MM-DD)
      bookingDateStr = booking.booking_date.split('T')[0].split(' ')[0]
    }
    
    const startDateTime = new Date(`${bookingDateStr}T${booking.start_time}`)
    const endDateTime = new Date(`${bookingDateStr}T${booking.end_time}`)
    
    if (isNaN(startDateTime.getTime()) || isNaN(endDateTime.getTime())) {
      throw new Error(`Invalid date/time: ${bookingDateStr} ${booking.start_time} - ${booking.end_time}`)
    }
    
    // Schedule Fireflies recording
    console.log('📹 Scheduling Fireflies recording...')
    await scheduleFirefliesRecording({
      bookingId: booking.id,
      meetingLink: booking.meeting_link || `https://meet.google.com/new?hs=${Date.now()}`,
      startTime: startDateTime.toISOString(),
      endTime: endDateTime.toISOString(),
      qariEmail: booking.qari_email,
      studentEmail: booking.student_email,
      qariId: booking.qari_id,
      studentId: booking.student_id,
    })
    
    console.log('✅ Recording record created successfully!')
    
  } catch (error) {
    console.error('\n❌ Error backfilling recording:', error.message)
    console.error('Full error:', error)
  } finally {
    if (client) client.release()
    await pool.end()
  }
}

// Get booking ID from command line or use default
const bookingId = process.argv[2] || 122
backfillRecording(Number(bookingId))

