import pool from '../src/config/db.js';

async function addCalendlyColumns() {
  try {
    console.log('🔧 Adding Calendly-related columns to qari_details...');
    
    // Add all missing Calendly columns
    await pool.query(`
      ALTER TABLE qari_details 
      ADD COLUMN IF NOT EXISTS event_type_uuid VARCHAR(100),
      ADD COLUMN IF NOT EXISTS calendly_api_key VARCHAR(500),
      ADD COLUMN IF NOT EXISTS timezone VARCHAR(50) DEFAULT 'UTC';
    `);
    
    console.log('✅ Added event_type_uuid column');
    console.log('✅ Added calendly_api_key column');
    console.log('✅ Added timezone column');
    
    // Verify columns exist
    const columns = await pool.query(`
      SELECT column_name 
      FROM information_schema.columns 
      WHERE table_name = 'qari_details' 
      AND column_name IN ('event_type_uuid', 'calendly_api_key', 'timezone')
      ORDER BY column_name;
    `);
    
    console.log('\n✅ Verified Calendly columns:');
    columns.rows.forEach(col => {
      console.log(`   - ${col.column_name}`);
    });
    
    console.log('\n✅ All Calendly columns added successfully!');
    
  } catch (error) {
    console.error('❌ Error:', error.message);
    console.error(error);
  } finally {
    await pool.end();
  }
}

addCalendlyColumns();


