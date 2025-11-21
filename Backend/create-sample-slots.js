import pool from './src/config/db.js';

async function createSampleSlots() {
  try {
    // Get the Qari user ID
    const qariResult = await pool.query('SELECT user_id FROM users WHERE role = $1 LIMIT 1', ['qari']);
    if (qariResult.rows.length === 0) {
      console.log('No Qari users found');
      return;
    }
    
    const qariId = qariResult.rows[0].user_id;
    console.log('Creating slots for Qari ID:', qariId);
    
    // Create sample slots for the next 7 days
    const today = new Date();
    const slots = [];
    
    for (let i = 0; i < 7; i++) {
      const date = new Date(today);
      date.setDate(today.getDate() + i);
      const dateStr = date.toISOString().split('T')[0];
      
      // Create 3 slots per day: 9:00, 14:00, 19:00
      const timeSlots = ['09:00:00', '14:00:00', '19:00:00'];
      
      for (const time of timeSlots) {
        const endTime = new Date(`2000-01-01T${time}`);
        endTime.setHours(endTime.getHours() + 1);
        const endTimeStr = endTime.toTimeString().split(' ')[0];
        
        slots.push({
          user_id: qariId,
          slot_date: dateStr,
          start_time: time,
          end_time: endTimeStr,
          capacity: 1
        });
      }
    }
    
    // Insert slots into database
    for (const slot of slots) {
      await pool.query(
        `INSERT INTO calendar_availability (user_id, slot_date, start_time, end_time, capacity)
         VALUES ($1, $2, $3, $4, $5)
         ON CONFLICT (user_id, slot_date, start_time, end_time)
         DO UPDATE SET capacity = EXCLUDED.capacity, updated_at = NOW()`,
        [slot.user_id, slot.slot_date, slot.start_time, slot.end_time, slot.capacity]
      );
    }
    
    console.log(`Created ${slots.length} availability slots for the next 7 days`);
    
    // Verify the slots were created
    const countResult = await pool.query('SELECT COUNT(*) as count FROM calendar_availability');
    console.log('Total availability slots now:', countResult.rows[0].count);
    
    // Show some sample slots
    const sampleSlots = await pool.query('SELECT * FROM calendar_availability ORDER BY slot_date, start_time LIMIT 10');
    console.log('Sample created slots:', sampleSlots.rows);
    
    process.exit(0);
  } catch (e) {
    console.error('Error:', e.message);
    process.exit(1);
  }
}

createSampleSlots();
