import pool from '../src/config/db.js';
import dotenv from 'dotenv';

dotenv.config();

/**
 * Create a test availability slot for Fireflies testing
 * Creates a slot 10-15 minutes from now (or tomorrow if too late today)
 */
async function createTestSlot() {
  let client;
  
  try {
    client = await pool.connect();
    
    // Get Qari user ID (assuming user_id 51 based on logs)
    const qariResult = await client.query(
      'SELECT user_id, email, full_name FROM users WHERE role = $1 LIMIT 1',
      ['qari']
    );
    
    if (qariResult.rows.length === 0) {
      console.error('❌ No Qari users found');
      return;
    }
    
    const qari = qariResult.rows[0];
    console.log(`👨‍🏫 Found Qari: ${qari.full_name} (ID: ${qari.user_id})`);
    
    // Calculate test time: 15 minutes from now
    const now = new Date();
    const testTime = new Date(now.getTime() + 15 * 60 * 1000); // 15 minutes from now
    
    // If it's too late today (after 10 PM), schedule for tomorrow at 10 AM
    let slotDate, startTime, endTime;
    
    if (testTime.getHours() >= 22 || testTime.getDate() !== now.getDate()) {
      // Too late today, schedule for tomorrow at 10 AM
      const tomorrow = new Date(now);
      tomorrow.setDate(tomorrow.getDate() + 1);
      tomorrow.setHours(10, 0, 0, 0);
      
      slotDate = tomorrow.toISOString().split('T')[0]; // YYYY-MM-DD
      startTime = '10:00:00';
      endTime = '11:00:00';
      
      console.log(`📅 Scheduling for tomorrow: ${slotDate} at ${startTime}`);
    } else {
      // Schedule for 15 minutes from now
      slotDate = testTime.toISOString().split('T')[0];
      const hours = String(testTime.getHours()).padStart(2, '0');
      const minutes = String(testTime.getMinutes()).padStart(2, '0');
      startTime = `${hours}:${minutes}:00`;
      
      // End time is 1 hour later
      const endDateTime = new Date(testTime);
      endDateTime.setHours(endDateTime.getHours() + 1);
      const endHours = String(endDateTime.getHours()).padStart(2, '0');
      const endMinutes = String(endDateTime.getMinutes()).padStart(2, '0');
      endTime = `${endHours}:${endMinutes}:00`;
      
      console.log(`📅 Scheduling for today: ${slotDate} at ${startTime} (15 minutes from now)`);
    }
    
    // Check if slot already exists
    const existingSlot = await client.query(
      `SELECT qari_id, slot_date, start_time FROM availability_slots 
       WHERE qari_id = $1 AND slot_date = $2::DATE AND start_time = $3`,
      [qari.user_id, slotDate, startTime]
    );
    
    if (existingSlot.rows.length > 0) {
      console.log(`⚠️ Slot already exists for ${slotDate} ${startTime}`);
      console.log(`   You can book this slot to test Fireflies!`);
      return;
    }
    
    // Create the slot
    console.log(`\n📝 Creating test availability slot...`);
    await client.query(
      `INSERT INTO availability_slots (qari_id, slot_date, start_time, end_time, capacity, created_at, updated_at)
       VALUES ($1, $2::DATE, $3, $4, 1, NOW(), NOW())
       ON CONFLICT (qari_id, slot_date, start_time, end_time)
       DO UPDATE SET capacity = EXCLUDED.capacity, updated_at = NOW()`,
      [qari.user_id, slotDate, startTime, endTime]
    );
    
    console.log(`\n✅ Test slot created successfully!`);
    console.log(`   Date: ${slotDate}`);
    console.log(`   Time: ${startTime} - ${endTime}`);
    console.log(`   Qari: ${qari.full_name} (${qari.email})`);
    console.log(`\n📋 Next steps:`);
    console.log(`   1. Go to your booking page`);
    console.log(`   2. Select date: ${slotDate}`);
    console.log(`   3. Select time: ${startTime} - ${endTime}`);
    console.log(`   4. Check "Record Meeting" checkbox`);
    console.log(`   5. Complete the booking`);
    console.log(`   6. Join the meeting at ${startTime} to test Fireflies bot!`);
    
  } catch (error) {
    console.error('\n❌ Error creating test slot:', error.message);
    console.error('Full error:', error);
  } finally {
    if (client) client.release();
    await pool.end();
  }
}

createTestSlot();

