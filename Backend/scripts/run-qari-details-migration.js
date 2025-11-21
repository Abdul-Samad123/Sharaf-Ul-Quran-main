import pool from '../src/config/db.js';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function runQariDetailsMigration() {
  let client;
  
  try {
    console.log('🔄 Running qari_details table migration...');
    
    client = await pool.connect();
    
    // Read the migration file
    const migrationPath = path.join(__dirname, '../database/migrations/002_add_calendly_events.sql');
    
    if (!fs.existsSync(migrationPath)) {
      console.error('❌ Migration file not found:', migrationPath);
      process.exit(1);
    }
    
    const migration = fs.readFileSync(migrationPath, 'utf8');
    
    // Execute the migration
    await client.query(migration);
    
    console.log('✅ Migration completed successfully!');
    console.log('📅 Created calendly_events table');
    console.log('👤 Created qari_details table with event_type_uuid column');
    console.log('🔗 Added calendly_url to users table');
    console.log('📊 Created indexes for better performance');
    
  } catch (error) {
    console.error('❌ Migration failed:', error.message);
    if (error.code === '42P01') {
      console.error('⚠️  Note: Some referenced tables might not exist yet.');
      console.error('   Make sure you have run migration 001 first.');
    }
    if (error.code === '42703') {
      console.error('⚠️  Note: Some columns might already exist, but migration should continue.');
    }
    console.error('Full error:', error);
    process.exit(1);
  } finally {
    if (client) client.release();
    await pool.end();
  }
}

// Run the migration
runQariDetailsMigration();


