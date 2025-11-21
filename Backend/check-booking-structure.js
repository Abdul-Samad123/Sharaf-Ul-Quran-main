import pool from './src/config/db.js';

async function checkBookingStructure() {
  try {
    console.log('Checking booking table structure...');
    
    // Check calendar_bookings table structure
    const bookingCols = await pool.query(`
      SELECT column_name, data_type, is_nullable
      FROM information_schema.columns 
      WHERE table_name = 'calendar_bookings'
      ORDER BY ordinal_position
    `);
    console.log('calendar_bookings columns:', bookingCols.rows);
    
    // Check foreign key constraints
    const constraints = await pool.query(`
      SELECT 
        tc.constraint_name, 
        tc.table_name, 
        kcu.column_name, 
        ccu.table_name AS foreign_table_name,
        ccu.column_name AS foreign_column_name 
      FROM 
        information_schema.table_constraints AS tc 
        JOIN information_schema.key_column_usage AS kcu
          ON tc.constraint_name = kcu.constraint_name
          AND tc.table_schema = kcu.table_schema
        JOIN information_schema.constraint_column_usage AS ccu
          ON ccu.constraint_name = tc.constraint_name
          AND ccu.table_schema = tc.table_schema
      WHERE tc.constraint_type = 'FOREIGN KEY' 
        AND tc.table_name='calendar_bookings'
    `);
    console.log('Foreign key constraints:', constraints.rows);
    
    // Check if we need to create bookings without slot_id reference
    const sampleBooking = await pool.query(`
      INSERT INTO calendar_bookings (student_id, qari_id, booking_date, start_time, end_time, status)
      VALUES ($1, $2, $3, $4, $5, 'confirmed')
      RETURNING id
    `, [39, 40, '2024-10-23', '09:00:00', '10:00:00']);
    
    console.log('Created booking without slot_id:', sampleBooking.rows[0]);
    
    // Mark corresponding slot as booked
    await pool.query(`
      UPDATE availability_slots 
      SET is_booked = true, updated_at = NOW() 
      WHERE qari_id = $1 AND slot_date = $2 AND start_time = $3
    `, [40, '2024-10-23', '09:00:00']);
    
    console.log('Marked corresponding slot as booked');
    
    // Verify the booking and slot
    const bookings = await pool.query('SELECT * FROM calendar_bookings ORDER BY id DESC LIMIT 3');
    console.log('Recent bookings:', bookings.rows);
    
    const bookedSlots = await pool.query('SELECT * FROM availability_slots WHERE is_booked = true LIMIT 3');
    console.log('Booked slots:', bookedSlots.rows);
    
    process.exit(0);
  } catch (e) {
    console.error('Error:', e.message);
    process.exit(1);
  }
}

checkBookingStructure();
