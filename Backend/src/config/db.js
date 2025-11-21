import { Pool } from 'pg';
import dotenv from 'dotenv';

dotenv.config();
const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: false,  // disable SSL entirely
  options: '-c timezone=Asia/Karachi'
});

// Test connection and set timezone
pool.connect(async (err, client, release) => {
  if (err) {
    console.error('Error connecting to Neon DB:', err);
  } else {
    console.log('Connected to Neon DB successfully!');
    try {
      // Set timezone to Pakistan Standard Time
      await client.query("SET timezone = 'Asia/Karachi'");
      console.log('✅ Database timezone set to Asia/Karachi (Pakistan Standard Time)');
    } catch (timezoneErr) {
      console.error('Error setting timezone:', timezoneErr);
    }
    release();
  }
});

export default pool;