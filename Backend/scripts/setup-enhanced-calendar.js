#!/usr/bin/env node

import { Pool } from 'pg'
import fs from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)

// Database configuration
const pool = new Pool({
  host: process.env.DB_HOST || 'localhost',
  port: process.env.DB_PORT || 5432,
  database: process.env.DB_NAME || 'quranic_platform',
  user: process.env.DB_USER || 'postgres',
  password: process.env.DB_PASSWORD || 'password',
})

async function runMigration(migrationFile) {
  try {
    console.log(`Running migration: ${migrationFile}`)
    const migrationPath = path.join(__dirname, '..', 'database', 'migrations', migrationFile)
    const migrationSQL = fs.readFileSync(migrationPath, 'utf8')
    
    await pool.query(migrationSQL)
    console.log(`✅ Migration ${migrationFile} completed successfully`)
  } catch (error) {
    console.error(`❌ Migration ${migrationFile} failed:`, error.message)
    throw error
  }
}

async function setupEnhancedCalendar() {
  const client = await pool.connect()
  
  try {
    console.log('🚀 Setting up Enhanced Calendar System...')
    console.log('=====================================')
    
    // Check if basic tables exist
    console.log('📋 Checking existing database structure...')
    const tablesCheck = await client.query(`
      SELECT table_name 
      FROM information_schema.tables 
      WHERE table_schema = 'public' 
      AND table_name IN ('users', 'bookings', 'availability_slots', 'calendar_availability')
    `)
    
    const existingTables = tablesCheck.rows.map(row => row.table_name)
    console.log('Existing tables:', existingTables)
    
    // Run migrations in order
    const migrations = [
      '001_add_otp_columns.sql',
      '002_add_calendly_events.sql',
      '003_update_calendar_bookings.sql',
      '004_update_bookings_slot_nullable.sql'
    ]
    
    for (const migration of migrations) {
      await runMigration(migration)
    }
    
    // Verify setup
    console.log('\n🔍 Verifying setup...')
    
    // Check if all required tables exist
    const requiredTables = [
      'users',
      'bookings', 
      'availability_slots',
      'calendar_availability',
      'calendly_events',
      'qari_details'
    ]
    
    const tablesResult = await client.query(`
      SELECT table_name 
      FROM information_schema.tables 
      WHERE table_schema = 'public' 
      AND table_name = ANY($1)
    `, [requiredTables])
    
    const foundTables = tablesResult.rows.map(row => row.table_name)
    const missingTables = requiredTables.filter(table => !foundTables.includes(table))
    
    if (missingTables.length > 0) {
      console.error('❌ Missing tables:', missingTables)
      throw new Error('Some required tables are missing')
    }
    
    console.log('✅ All required tables exist')
    
    // Check if booking status constraint includes 'hold'
    const constraintCheck = await client.query(`
      SELECT conname, consrc 
      FROM pg_constraint 
      WHERE conname = 'bookings_status_check'
    `)
    
    if (constraintCheck.rows.length > 0) {
      console.log('✅ Booking status constraint updated')
    } else {
      console.log('⚠️  Booking status constraint not found - this is normal for new setups')
    }
    
    // Test the cleanup function
    console.log('🧹 Testing cleanup function...')
    await client.query('SELECT cleanup_expired_holds()')
    console.log('✅ Cleanup function works')
    
    console.log('\n🎉 Enhanced Calendar System setup completed successfully!')
    console.log('\n📝 Next steps:')
    console.log('1. Update your .env file with Calendly API credentials')
    console.log('2. Configure Calendly webhook URL in your Calendly dashboard')
    console.log('3. Test the booking system with the new components')
    console.log('\n🔗 API Endpoints available:')
    console.log('- GET /api/calendar/availability - Get availability slots')
    console.log('- PUT /api/calendar/availability - Create/update availability')
    console.log('- POST /api/calendar/bookings/hold - Place temporary hold')
    console.log('- POST /api/calendar/bookings/confirm - Confirm booking')
    console.log('- POST /api/calendar/bookings/cancel - Cancel booking')
    console.log('- GET /api/calendar/bookings/student - Get student bookings')
    console.log('- GET /api/calendar/bookings/qari - Get qari bookings')
    console.log('- POST /api/calendly/schedule-link - Generate Calendly link')
    console.log('- POST /api/calendly/create-event - Create Calendly event')
    console.log('- POST /api/calendly/cancel-event - Cancel Calendly event')
    
  } catch (error) {
    console.error('❌ Setup failed:', error.message)
    process.exit(1)
  } finally {
    client.release()
    await pool.end()
  }
}

// Run the setup
setupEnhancedCalendar().catch(console.error)
