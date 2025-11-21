import pool from './src/config/db.js';

async function checkSlots() {
  try {
    // Check availability slots
    const result = await pool.query('SELECT COUNT(*) as count FROM calendar_availability');
    console.log('Total availability slots:', result.rows[0].count);
    
    const slots = await pool.query('SELECT * FROM calendar_availability LIMIT 5');
    console.log('Sample slots:', slots.rows);
    
    // Check Qari users
    const users = await pool.query('SELECT user_id, full_name, role FROM users WHERE role = $1 LIMIT 3', ['qari']);
    console.log('Qari users:', users.rows);
    
    // Check if there are any bookings
    const bookings = await pool.query('SELECT COUNT(*) as count FROM calendar_bookings');
    console.log('Total bookings:', bookings.rows[0].count);
    
    process.exit(0);
  } catch (e) {
    console.error('Error:', e.message);
    process.exit(1);
  }
}

checkSlots();
