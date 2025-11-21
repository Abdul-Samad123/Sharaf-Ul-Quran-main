import pool from './src/config/db.js';

async function fixSlots() {
  try {
    console.log('Copying slots from calendar_availability to availability_slots...');
    
    // Get slots from calendar_availability
    const calendarSlots = await pool.query('SELECT * FROM calendar_availability');
    console.log(`Found ${calendarSlots.rows.length} slots in calendar_availability`);
    
    // Copy slots to availability_slots table
    for (const slot of calendarSlots.rows) {
      try {
        await pool.query(
          `INSERT INTO availability_slots (qari_id, slot_date, start_time, end_time, capacity, is_available, is_booked)
           VALUES ($1, $2, $3, $4, $5, true, false)
           ON CONFLICT (qari_id, slot_date, start_time, end_time)
           DO UPDATE SET capacity = EXCLUDED.capacity, is_available = true, is_booked = false`,
          [slot.user_id, slot.slot_date, slot.start_time, slot.end_time, slot.capacity]
        );
      } catch (insertError) {
        console.log(`Slot already exists or error: ${insertError.message}`);
      }
    }
    
    // Verify slots were copied
    const availabilitySlots = await pool.query('SELECT COUNT(*) as count FROM availability_slots');
    console.log(`Total slots in availability_slots: ${availabilitySlots.rows[0].count}`);
    
    // Show some sample slots
    const sampleSlots = await pool.query('SELECT * FROM availability_slots ORDER BY slot_date, start_time LIMIT 5');
    console.log('Sample slots in availability_slots:', sampleSlots.rows);
    
    process.exit(0);
  } catch (e) {
    console.error('Error:', e.message);
    process.exit(1);
  }
}

fixSlots();
