import pool from './src/config/db.js';

async function createSampleBookings() {
  try {
    console.log('Creating sample bookings to show booked slots...');
    
    // Get Qari and Student IDs
    const qariResult = await pool.query('SELECT user_id FROM users WHERE role = $1 LIMIT 1', ['qari']);
    const studentResult = await pool.query('SELECT user_id FROM users WHERE role = $1 LIMIT 1', ['student']);
    
    if (qariResult.rows.length === 0) {
      console.log('No Qari users found');
      return;
    }
    
    if (studentResult.rows.length === 0) {
      console.log('No Student users found');
      return;
    }
    
    const qariId = qariResult.rows[0].user_id;
    const studentId = studentResult.rows[0].user_id;
    
    console.log('Qari ID:', qariId, 'Student ID:', studentId);
    
    // Get some available slots to book
    const availableSlots = await pool.query(`
      SELECT slot_id, slot_date, start_time, end_time 
      FROM availability_slots 
      WHERE qari_id = $1 AND is_available = true AND is_booked = false 
      ORDER BY slot_date, start_time 
      LIMIT 5
    `, [qariId]);
    
    console.log(`Found ${availableSlots.rows.length} available slots to book`);
    
    if (availableSlots.rows.length === 0) {
      console.log('No available slots to book');
      return;
    }
    
    // Create bookings for some of these slots
    for (const slot of availableSlots.rows.slice(0, 3)) { // Book first 3 slots
      try {
        // Create booking in calendar_bookings table
        const bookingResult = await pool.query(
          `INSERT INTO calendar_bookings (slot_id, student_id, qari_id, booking_date, start_time, end_time, status)
           VALUES ($1, $2, $3, $4, $5, $6, 'confirmed')
           RETURNING id`,
          [slot.slot_id, studentId, qariId, slot.slot_date, slot.start_time, slot.end_time]
        );
        
        const bookingId = bookingResult.rows[0].id;
        console.log(`Created booking ID ${bookingId} for ${slot.slot_date} ${slot.start_time}`);
        
        // Mark the slot as booked in availability_slots
        await pool.query(
          `UPDATE availability_slots 
           SET is_booked = true, updated_at = NOW() 
           WHERE slot_id = $1`,
          [slot.slot_id]
        );
        
        console.log(`Marked slot ${slot.slot_id} as booked`);
        
      } catch (bookingError) {
        console.log(`Error creating booking for slot ${slot.slot_id}:`, bookingError.message);
      }
    }
    
    // Verify bookings were created
    const bookingsCount = await pool.query('SELECT COUNT(*) as count FROM calendar_bookings');
    console.log(`Total bookings: ${bookingsCount.rows[0].count}`);
    
    const bookedSlotsCount = await pool.query('SELECT COUNT(*) as count FROM availability_slots WHERE is_booked = true');
    console.log(`Total booked slots: ${bookedSlotsCount.rows[0].count}`);
    
    // Show sample bookings
    const sampleBookings = await pool.query(`
      SELECT b.*, u.full_name as student_name, q.full_name as qari_name
      FROM calendar_bookings b
      JOIN users u ON u.user_id = b.student_id
      JOIN users q ON q.user_id = b.qari_id
      ORDER BY b.booking_date, b.start_time
      LIMIT 5
    `);
    console.log('Sample bookings:', sampleBookings.rows);
    
    process.exit(0);
  } catch (e) {
    console.error('Error:', e.message);
    process.exit(1);
  }
}

createSampleBookings();
