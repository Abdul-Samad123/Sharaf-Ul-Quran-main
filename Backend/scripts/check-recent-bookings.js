import pool from '../src/config/db.js'

async function checkRecentBookings() {
  console.log('🔍 Checking Recent Bookings...\n')
  
  let client
  
  try {
    client = await pool.connect()
    
    // Check all recent bookings
    console.log('📅 Checking all recent bookings (last 10)...\n')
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
        cb.payment_intent_id,
        u_qari.full_name as qari_name,
        u_qari.email as qari_email,
        u_student.full_name as student_name,
        u_student.email as student_email,
        cb.created_at
      FROM calendar_bookings cb
      JOIN users u_qari ON cb.qari_id = u_qari.user_id
      JOIN users u_student ON cb.student_id = u_student.user_id
      ORDER BY cb.created_at DESC
      LIMIT 10
    `)
    
    if (bookingsResult.rows.length === 0) {
      console.log('⚠️ No bookings found in database\n')
    } else {
      console.log(`✅ Found ${bookingsResult.rows.length} recent booking(s):\n`)
      
      bookingsResult.rows.forEach((booking, index) => {
        console.log(`${index + 1}. Booking ID: ${booking.booking_id}`)
        console.log(`   📅 Date: ${booking.booking_date} ${booking.start_time} - ${booking.end_time}`)
        console.log(`   👨‍🏫 Qari: ${booking.qari_name} (${booking.qari_email})`)
        console.log(`   👨‍🎓 Student: ${booking.student_name} (${booking.student_email})`)
        console.log(`   🔗 Meeting Link: ${booking.meeting_link || 'Not generated yet'}`)
        console.log(`   📊 Booking Status: ${booking.booking_status}`)
        console.log(`   💳 Payment Intent ID: ${booking.payment_intent_id || 'N/A'}`)
        console.log(`   📹 Recording Consent: ${booking.recording_consent === true ? '✅ YES' : booking.recording_consent === false ? '❌ NO' : '❓ NULL/Not Set'}`)
        console.log(`   📝 Consent Given At: ${booking.recording_consent_given_at || 'N/A'}`)
        console.log(`   📅 Created At: ${booking.created_at}`)
        console.log('')
      })
      
      // Check if recording_consent column exists
      const columnCheck = await client.query(`
        SELECT column_name, data_type, column_default
        FROM information_schema.columns 
        WHERE table_name = 'calendar_bookings' 
        AND column_name = 'recording_consent'
      `)
      
      if (columnCheck.rows.length === 0) {
        console.log('⚠️ WARNING: recording_consent column does not exist in calendar_bookings table!')
        console.log('   Run the migration: npm run migrate-fireflies\n')
      } else {
        console.log('✅ recording_consent column exists in database\n')
      }
    }
    
  } catch (error) {
    console.error('\n❌ Error checking bookings:', error.message)
    console.error('Full error:', error)
  } finally {
    if (client) client.release()
    await pool.end()
  }
}

checkRecentBookings()

