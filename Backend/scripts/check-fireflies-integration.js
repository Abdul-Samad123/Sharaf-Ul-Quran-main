import pool from '../src/config/db.js'

async function checkFirefliesIntegration() {
  console.log('🔍 Checking Fireflies Integration Status...\n')
  
  let client
  
  try {
    client = await pool.connect()
    
    // Check latest booking with recording consent
    console.log('📅 Checking latest bookings with recording consent...\n')
    const bookingsResult = await client.query(`
      SELECT 
        cb.id as booking_id,
        cb.booking_date,
        cb.start_time,
        cb.end_time,
        cb.meeting_link,
        cb.recording_consent,
        cb.recording_consent_given_at,
        cb.status as booking_status,
        u_qari.full_name as qari_name,
        u_student.full_name as student_name,
        cb.created_at
      FROM calendar_bookings cb
      JOIN users u_qari ON cb.qari_id = u_qari.user_id
      JOIN users u_student ON cb.student_id = u_student.user_id
      WHERE cb.recording_consent = true
      ORDER BY cb.created_at DESC
      LIMIT 5
    `)
    
    if (bookingsResult.rows.length === 0) {
      console.log('⚠️ No bookings found with recording consent enabled\n')
      console.log('💡 Make sure you checked the "Record this session" checkbox when booking\n')
    } else {
      console.log(`✅ Found ${bookingsResult.rows.length} booking(s) with recording consent:\n`)
      
      bookingsResult.rows.forEach((booking, index) => {
        console.log(`${index + 1}. Booking ID: ${booking.booking_id}`)
        console.log(`   📅 Date: ${booking.booking_date} ${booking.start_time} - ${booking.end_time}`)
        console.log(`   👨‍🏫 Qari: ${booking.qari_name}`)
        console.log(`   👨‍🎓 Student: ${booking.student_name}`)
        console.log(`   🔗 Meeting Link: ${booking.meeting_link || 'Not generated yet'}`)
        console.log(`   ✅ Recording Consent: ${booking.recording_consent ? 'Yes' : 'No'}`)
        console.log(`   📝 Consent Given At: ${booking.recording_consent_given_at || 'N/A'}`)
        console.log(`   📊 Booking Status: ${booking.booking_status}`)
        console.log('')
      })
    }
    
    // Check recording records
    console.log('\n📹 Checking recording records...\n')
    const recordingsResult = await client.query(`
      SELECT 
        mr.id as recording_id,
        mr.booking_id,
        mr.recording_status,
        mr.fireflies_meeting_id,
        mr.scheduled_start_time,
        mr.actual_start_time,
        mr.actual_end_time,
        mr.recording_duration,
        mr.recording_url,
        mr.transcript_url,
        mr.error_message,
        mr.created_at,
        cb.meeting_link,
        cb.booking_date,
        cb.start_time
      FROM meeting_recordings mr
      JOIN calendar_bookings cb ON mr.booking_id = cb.id
      ORDER BY mr.created_at DESC
      LIMIT 5
    `)
    
    if (recordingsResult.rows.length === 0) {
      console.log('⚠️ No recording records found in database\n')
      console.log('💡 This could mean:')
      console.log('   - Recording was not scheduled (check if Fireflies bot was invited)')
      console.log('   - There was an error during booking creation')
      console.log('   - Check backend logs for errors\n')
    } else {
      console.log(`✅ Found ${recordingsResult.rows.length} recording record(s):\n`)
      
      recordingsResult.rows.forEach((recording, index) => {
        console.log(`${index + 1}. Recording ID: ${recording.recording_id}`)
        console.log(`   📅 Booking ID: ${recording.booking_id}`)
        console.log(`   📅 Booking Date: ${recording.booking_date} ${recording.start_time}`)
        console.log(`   🔗 Meeting Link: ${recording.meeting_link || 'N/A'}`)
        console.log(`   📊 Status: ${recording.recording_status}`)
        console.log(`   🆔 Fireflies Meeting ID: ${recording.fireflies_meeting_id || 'Not assigned yet'}`)
        console.log(`   ⏰ Scheduled Start: ${recording.scheduled_start_time || 'N/A'}`)
        console.log(`   ▶️ Actual Start: ${recording.actual_start_time || 'Not started'}`)
        console.log(`   ⏹️ Actual End: ${recording.actual_end_time || 'Not ended'}`)
        console.log(`   ⏱️ Duration: ${recording.recording_duration ? `${Math.floor(recording.recording_duration / 60)} minutes` : 'N/A'}`)
        console.log(`   🎬 Recording URL: ${recording.recording_url ? 'Available' : 'Not available yet'}`)
        console.log(`   📝 Transcript URL: ${recording.transcript_url ? 'Available' : 'Not available yet'}`)
        if (recording.error_message) {
          console.log(`   ❌ Error: ${recording.error_message}`)
        }
        console.log('')
      })
    }
    
    // Check for bookings without recording records
    console.log('\n🔍 Checking for bookings with consent but no recording record...\n')
    const missingRecordings = await client.query(`
      SELECT 
        cb.id as booking_id,
        cb.booking_date,
        cb.start_time,
        cb.meeting_link,
        cb.recording_consent,
        cb.created_at
      FROM calendar_bookings cb
      LEFT JOIN meeting_recordings mr ON cb.id = mr.booking_id
      WHERE cb.recording_consent = true
        AND mr.id IS NULL
      ORDER BY cb.created_at DESC
      LIMIT 5
    `)
    
    if (missingRecordings.rows.length > 0) {
      console.log(`⚠️ Found ${missingRecordings.rows.length} booking(s) with consent but no recording record:\n`)
      missingRecordings.rows.forEach((booking, index) => {
        console.log(`${index + 1}. Booking ID: ${booking.booking_id}`)
        console.log(`   📅 Date: ${booking.booking_date} ${booking.start_time}`)
        console.log(`   🔗 Meeting Link: ${booking.meeting_link || 'Not generated'}`)
        console.log(`   ⚠️ Issue: Recording record was not created`)
        console.log('')
      })
      console.log('💡 Possible causes:')
      console.log('   - Fireflies service failed during booking creation')
      console.log('   - Check backend logs for errors')
      console.log('   - Verify FIREFLIES_API_KEY is set in .env')
      console.log('   - Verify FIREFLIES_BOT_EMAIL is correct\n')
    } else {
      console.log('✅ All bookings with consent have recording records\n')
    }
    
    // Summary
    console.log('\n📊 Summary:')
    console.log(`   • Bookings with recording consent: ${bookingsResult.rows.length}`)
    console.log(`   • Recording records created: ${recordingsResult.rows.length}`)
    console.log(`   • Recordings with Fireflies ID: ${recordingsResult.rows.filter(r => r.fireflies_meeting_id).length}`)
    console.log(`   • Recordings completed: ${recordingsResult.rows.filter(r => r.recording_status === 'completed').length}`)
    console.log(`   • Recordings in progress: ${recordingsResult.rows.filter(r => ['recording', 'processing'].includes(r.recording_status)).length}`)
    console.log(`   • Recordings failed: ${recordingsResult.rows.filter(r => r.recording_status === 'failed').length}`)
    
  } catch (error) {
    console.error('\n❌ Error checking integration:', error.message)
    console.error('Full error:', error)
  } finally {
    if (client) client.release()
    await pool.end()
  }
}

checkFirefliesIntegration()

