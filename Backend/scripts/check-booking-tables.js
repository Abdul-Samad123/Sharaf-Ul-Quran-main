import pool from '../src/config/db.js';

async function checkTables() {
  try {
    // Check calendar_bookings columns
    const cols1 = await pool.query(`
      SELECT column_name, data_type 
      FROM information_schema.columns 
      WHERE table_name = 'calendar_bookings'
      ORDER BY column_name;
    `);
    
    console.log('\n📊 calendar_bookings columns:');
    cols1.rows.forEach(col => {
      console.log(`   - ${col.column_name} (${col.data_type})`);
    });
    
    // Check bookings columns
    const cols2 = await pool.query(`
      SELECT column_name, data_type 
      FROM information_schema.columns 
      WHERE table_name = 'bookings'
      ORDER BY column_name;
    `);
    
    console.log('\n📊 bookings columns:');
    cols2.rows.forEach(col => {
      console.log(`   - ${col.column_name} (${col.data_type})`);
    });
    
  } catch (error) {
    console.error('Error:', error.message);
  } finally {
    await pool.end();
  }
}

checkTables();


