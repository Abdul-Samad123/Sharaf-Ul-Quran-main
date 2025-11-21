import pool from '../src/config/db.js';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function runPaymentMigration() {
  let client;
  
  try {
    console.log('🔄 Running payment_intents table migration...');
    
    client = await pool.connect();
    
    // Read the migration file
    const migrationPath = path.join(__dirname, '../database/migrations/007_create_payment_intents.sql');
    
    if (!fs.existsSync(migrationPath)) {
      console.error('❌ Migration file not found:', migrationPath);
      process.exit(1);
    }
    
    const migration = fs.readFileSync(migrationPath, 'utf8');
    
    // Execute the migration
    await client.query(migration);
    
    console.log('✅ Migration completed successfully!');
    console.log('💳 Created payment_intents table for Stripe payment processing');
    console.log('🔗 Added payment_intent_id column to calendar_bookings');
    console.log('📊 Created indexes for better performance');
    
  } catch (error) {
    console.error('❌ Migration failed:', error.message);
    if (error.code === '42P01') {
      console.error('⚠️  Note: Some referenced tables might not exist yet.');
      console.error('   Make sure you have run all previous migrations first.');
    }
    console.error('Full error:', error);
    process.exit(1);
  } finally {
    if (client) client.release();
    await pool.end();
  }
}

// Run the migration
runPaymentMigration();


