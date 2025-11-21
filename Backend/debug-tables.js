import pool from './src/config/db.js';

async function debugTables() {
  try {
    console.log('Checking database tables and structure...');
    
    // Check what tables exist
    const tables = await pool.query(`
      SELECT table_name 
      FROM information_schema.tables 
      WHERE table_schema = 'public' 
      AND table_name LIKE '%availability%' OR table_name LIKE '%calendar%'
      ORDER BY table_name
    `);
    console.log('Available tables:', tables.rows);
    
    // Check calendar_availability table structure
    const calendarAvailabilityCols = await pool.query(`
      SELECT column_name, data_type 
      FROM information_schema.columns 
      WHERE table_name = 'calendar_availability'
      ORDER BY ordinal_position
    `);
    console.log('calendar_availability columns:', calendarAvailabilityCols.rows);
    
    // Check if availability_slots table exists
    const availabilitySlotsCols = await pool.query(`
      SELECT column_name, data_type 
      FROM information_schema.columns 
      WHERE table_name = 'availability_slots'
      ORDER BY ordinal_position
    `);
    console.log('availability_slots columns:', availabilitySlotsCols.rows);
    
    // Check data in calendar_availability
    const calendarData = await pool.query('SELECT * FROM calendar_availability LIMIT 3');
    console.log('calendar_availability data:', calendarData.rows);
    
    // Check data in availability_slots (if exists)
    try {
      const availabilityData = await pool.query('SELECT * FROM availability_slots LIMIT 3');
      console.log('availability_slots data:', availabilityData.rows);
    } catch (e) {
      console.log('availability_slots table does not exist or has no data');
    }
    
    process.exit(0);
  } catch (e) {
    console.error('Error:', e.message);
    process.exit(1);
  }
}

debugTables();
