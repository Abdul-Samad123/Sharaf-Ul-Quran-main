import fs from 'fs'
import path from 'path'
import pool from './src/config/db.js'

async function runUnifiedBookingMigration() {
  console.log('🚀 Running Unified Booking System Migration...')
  
  try {
    // Read the migration file
    const migrationPath = path.join(process.cwd(), 'database', 'migrations', '005_unified_booking_system.sql')
    const migrationSQL = fs.readFileSync(migrationPath, 'utf8')
    
    // Execute the migration
    await pool.query(migrationSQL)
    
    console.log('✅ Migration completed successfully!')
    
    // Test the new unified system
    console.log('\n🔍 Testing unified booking system...')
    
    // Test the availability function
    const testResult = await pool.query(`
      SELECT * FROM check_slot_availability(1, '2025-01-15', '10:00:00', '11:00:00', 1)
    `)
    console.log('Availability check test:', testResult.rows[0])
    
    // Test the unified view
    const viewResult = await pool.query(`
      SELECT * FROM unified_booking_counts LIMIT 3
    `)
    console.log('Unified booking counts sample:', viewResult.rows)
    
    // Check table structures
    const calendarBookingsColumns = await pool.query(`
      SELECT column_name, data_type 
      FROM information_schema.columns 
      WHERE table_name = 'calendar_bookings'
      ORDER BY ordinal_position
    `)
    console.log('\n📋 calendar_bookings table structure:')
    calendarBookingsColumns.rows.forEach(col => {
      console.log(`  - ${col.column_name}: ${col.data_type}`)
    })
    
    const bookingsColumns = await pool.query(`
      SELECT column_name, data_type 
      FROM information_schema.columns 
      WHERE table_name = 'bookings'
      ORDER BY ordinal_position
    `)
    console.log('\n📋 bookings table structure:')
    bookingsColumns.rows.forEach(col => {
      console.log(`  - ${col.column_name}: ${col.data_type}`)
    })
    
    console.log('\n🎉 Unified Booking System is ready!')
    console.log('✨ Features enabled:')
    console.log('  • Conflict-free scheduling across Calendly and internal bookings')
    console.log('  • Unified availability queries')
    console.log('  • Automatic expired hold cleanup')
    console.log('  • Enhanced booking conflict detection')
    
  } catch (error) {
    console.error('❌ Migration failed:', error.message)
    console.error('Full error:', error)
  } finally {
    await pool.end()
  }
}

runUnifiedBookingMigration()
