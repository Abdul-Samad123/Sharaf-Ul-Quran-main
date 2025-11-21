import pool from './src/config/db.js';

async function createBookingsCorrect() {
  try {
    console.log('Creating bookings with correct table references...');
    
    // Get Qari and Student IDs
    const qariResult = await pool.query('SELECT user_id FROM users WHERE role = $1 LIMIT 1', ['qari']);
    const studentResult = await pool.query('SELECT user_id FROM users WHERE role = $1 LIMIT 1', ['student']);
    
    const qariId = qariResult.rows[0].user_id;
    const studentId = studentResult.rows[0].user_id;
    
    console.log('Qari ID:', qariId, 'Student ID:', studentId);
    
    // Get slots from calendar_availability table (which has the correct foreign key)
    const availableSlots = await pool.query(`
      SELECT id, slot_date, start_time, end_time 
      FROM calendar_availability 
      WHERE user_id = $1 
      ORDER BY slot_date, start_time 
      LIMIT 3
    `, [qariId]);
    
    console.log(`Found ${availableSlots.rows.length} slots in calendar_availability to book`);
    
    if (availableSlots.rows.length === 0) {
      console.log('No slots in calendar_availability to book');
      return;
    }
    
    // Create bookings for these slots
    for (const slot of availableSlots.rows) {
      try {
        // Create booking in calendar_bookings table
        const bookingResult = await pool.query(
          `INSERT INTO calendar_bookings (slot_id, student_id, qari_id, booking_date, start_time, end_time, status)
           VALUES ($1, $2, $3, $4, $5, $6, 'confirmed')
           RETURNING id`,
          [slot.id, studentId, qariId, slot.slot_date, slot.start_time, slot.end_time]
        );
        
        const bookingId = bookingResult.rows[0].id;
        console.log(`Created booking ID ${bookingId} for ${slot.slot_date} ${slot.start_time}`);
        
        // Also mark the corresponding slot in availability_slots as booked
        await pool.query(
          `UPDATE availability_slots 
           SET is_booked = true, updated_at = NOW() 
           WHERE qari_id = $1 AND slot_date = $2 AND start_time = $3`,
          [qariId, slot.slot_date, slot.start_time]
        );
        
        console.log(`Marked corresponding slot in availability_slots as booked`);
        
      } catch (bookingError) {
        console.log(`Error creating booking for slot ${slot.id}:`, bookingError.message);
      }
    }
    
    // Verify bookings were created
    const bookingsCount = await pool.query('SELECT COUNT(*) as count FROM calendar_bookings');
    console.log(`Total bookings: ${bookingsCount.rows[0].count}`);
    
    const bookedSlotsCount = await pool.query('SELECT COUNT(*) as count FROM availability_slots WHERE is_booked = true');
    console.log(`Total booked slots in availability_slots: ${bookedSlotsCount.rows[0].count}`);
    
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
    
    // Show booked slots
    const bookedSlots = await pool.query(`
      SELECT * FROM availability_slots 
      WHERE is_booked = true 
      ORDER BY slot_date, start_time
      LIMIT 5
    `);
    console.log('Booked slots:', bookedSlots.rows);
    
    process.exit(0);
  } catch (e) {
    console.error('Error:', e.message);
    process.exit(1);
  }
}

createBookingsCorrect();
