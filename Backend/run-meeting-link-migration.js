import fs from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'
import pool from './src/config/db.js'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)

async function runMigration() {
  try {
    console.log('🚀 Running meeting_link column migration...')
    
    // Read the migration file
    const migrationPath = path.join(__dirname, 'database', 'migrations', '007_add_meeting_link_column.sql')
    const migrationSQL = fs.readFileSync(migrationPath, 'utf8')
    
    // Execute the migration
    await pool.query(migrationSQL)
    
    console.log('✅ Migration completed successfully!')
    console.log('📊 Checking calendar_bookings table structure...')
    
    // Verify the column was added
    const result = await pool.query(`
      SELECT column_name, data_type, is_nullable, column_default
      FROM information_schema.columns 
      WHERE table_name = 'calendar_bookings' 
      AND column_name = 'meeting_link'
    `)
    
    if (result.rows.length > 0) {
      console.log('✅ meeting_link column confirmed:')
      console.table(result.rows)
    } else {
      console.log('❌ meeting_link column not found')
    }
    
  } catch (error) {
    console.error('❌ Migration failed:', error.message)
    process.exit(1)
  } finally {
    await pool.end()
  }
}

runMigration()

