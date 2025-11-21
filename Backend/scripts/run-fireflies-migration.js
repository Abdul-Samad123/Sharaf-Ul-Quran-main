import fs from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'
import pool from '../src/config/db.js'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)

async function runFirefliesMigration() {
  console.log('🚀 Running Fireflies Recording Migration...')
  console.log('📹 Creating meeting_recordings table and adding recording consent columns...\n')
  
  let client
  
  try {
    client = await pool.connect()
    
    // Read the migration file
    const migrationPath = path.join(__dirname, '../database/migrations/009_create_meeting_recordings.sql')
    
    if (!fs.existsSync(migrationPath)) {
      throw new Error(`Migration file not found: ${migrationPath}`)
    }
    
    const migrationSQL = fs.readFileSync(migrationPath, 'utf8')
    
    console.log('📄 Executing migration SQL...')
    
    // Execute the migration
    await client.query(migrationSQL)
    
    console.log('✅ Migration completed successfully!\n')
    
    // Verify the migration
    console.log('🔍 Verifying migration...')
    
    // Check if meeting_recordings table exists
    const tableCheck = await client.query(`
      SELECT EXISTS (
        SELECT FROM information_schema.tables 
        WHERE table_name = 'meeting_recordings'
      )
    `)
    
    if (tableCheck.rows[0].exists) {
      console.log('✅ meeting_recordings table created')
    } else {
      throw new Error('meeting_recordings table was not created')
    }
    
    // Check if recording_consent columns exist
    const consentCheck = await client.query(`
      SELECT column_name 
      FROM information_schema.columns 
      WHERE table_name = 'calendar_bookings' 
      AND column_name IN ('recording_consent', 'recording_consent_given_at')
    `)
    
    const consentColumns = consentCheck.rows.map(r => r.column_name)
    if (consentColumns.includes('recording_consent') && consentColumns.includes('recording_consent_given_at')) {
      console.log('✅ recording_consent columns added to calendar_bookings')
    } else {
      console.warn('⚠️ Some recording_consent columns may be missing')
    }
    
    // Show table structure
    const columns = await client.query(`
      SELECT column_name, data_type, is_nullable
      FROM information_schema.columns 
      WHERE table_name = 'meeting_recordings'
      ORDER BY ordinal_position
    `)
    
    console.log('\n📋 meeting_recordings table structure:')
    columns.rows.forEach(col => {
      console.log(`  - ${col.column_name}: ${col.data_type} ${col.is_nullable === 'NO' ? '(NOT NULL)' : ''}`)
    })
    
    // Check indexes
    const indexes = await client.query(`
      SELECT indexname 
      FROM pg_indexes 
      WHERE tablename = 'meeting_recordings'
    `)
    
    console.log('\n📊 Indexes created:')
    indexes.rows.forEach(idx => {
      console.log(`  - ${idx.indexname}`)
    })
    
    console.log('\n🎉 Fireflies Recording Integration is ready!')
    console.log('✨ Features enabled:')
    console.log('  • Meeting recordings table')
    console.log('  • Recording consent tracking')
    console.log('  • Fireflies integration support')
    console.log('  • Secure access controls')
    
  } catch (error) {
    console.error('\n❌ Migration failed:', error.message)
    if (error.code) {
      console.error(`   Error code: ${error.code}`)
    }
    if (error.detail) {
      console.error(`   Detail: ${error.detail}`)
    }
    console.error('\nFull error:', error)
    process.exit(1)
  } finally {
    if (client) client.release()
    await pool.end()
  }
}

// Run the migration
runFirefliesMigration()

