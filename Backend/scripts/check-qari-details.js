import pool from '../src/config/db.js';

async function checkQariDetails() {
  try {
    console.log('🔍 Checking qari_details table structure...');
    
    // Check if table exists
    const tableCheck = await pool.query(`
      SELECT EXISTS (
        SELECT FROM information_schema.tables 
        WHERE table_name = 'qari_details'
      );
    `);
    
    if (!tableCheck.rows[0].exists) {
      console.log('❌ qari_details table does not exist!');
      console.log('💡 Run: node scripts/run-qari-details-migration.js');
      await pool.end();
      return;
    }
    
    console.log('✅ qari_details table exists');
    
    // Check columns
    const columns = await pool.query(`
      SELECT column_name, data_type 
      FROM information_schema.columns 
      WHERE table_name = 'qari_details'
      ORDER BY column_name;
    `);
    
    console.log('\n📊 Current columns in qari_details:');
    columns.rows.forEach(col => {
      console.log(`   - ${col.column_name} (${col.data_type})`);
    });
    
    // Check if event_type_uuid exists
    const hasEventTypeUuid = columns.rows.some(col => col.column_name === 'event_type_uuid');
    
    if (!hasEventTypeUuid) {
      console.log('\n❌ event_type_uuid column is missing!');
      console.log('🔧 Adding event_type_uuid column...');
      
      await pool.query(`
        ALTER TABLE qari_details 
        ADD COLUMN IF NOT EXISTS event_type_uuid VARCHAR(100);
      `);
      
      console.log('✅ Added event_type_uuid column');
    } else {
      console.log('\n✅ event_type_uuid column exists');
    }
    
    // Check for other required columns
    const requiredColumns = ['calendly_api_key', 'calendly_url', 'timezone'];
    for (const colName of requiredColumns) {
      const hasColumn = columns.rows.some(col => col.column_name === colName);
      if (!hasColumn) {
        console.log(`⚠️  ${colName} column is missing, but not critical for basic functionality`);
      }
    }
    
    console.log('\n✅ Table structure check complete!');
    
  } catch (error) {
    console.error('❌ Error:', error.message);
    console.error(error);
  } finally {
    await pool.end();
  }
}

checkQariDetails();


