import pool from './src/config/db.js'

async function checkUsers() {
  try {
    const result = await pool.query('SELECT user_id, full_name, role FROM users WHERE role = $1 LIMIT 5', ['qari'])
    console.log('Available Qaris:', result.rows)
    
    const studentResult = await pool.query('SELECT user_id, full_name, role FROM users WHERE role = $1 LIMIT 3', ['student'])
    console.log('Available Students:', studentResult.rows)
    
  } catch (error) {
    console.error('Error:', error.message)
  } finally {
    await pool.end()
  }
}

checkUsers()
