import pkg from 'pg';
const { Pool } = pkg;
import dotenv from 'dotenv';

dotenv.config();

const pool = new Pool({
    host: process.env.DB_HOST || 'localhost',
    port: process.env.DB_PORT || 5432,
    database: process.env.DB_NAME,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    ssl: process.env.DB_SSL === 'true' ? { rejectUnauthorized: false } : false
});

async function findAllQaris() {
    try {
        console.log('🔍 Finding ALL Qaris in the database...\n');

        const result = await pool.query(
            "SELECT user_id, full_name, email, role FROM users WHERE role = 'qari' ORDER BY user_id"
        );

        console.log(`Found ${result.rows.length} Qaris:\n`);

        result.rows.forEach(q => {
            console.log(`   ID ${q.user_id.toString().padEnd(4)} | ${q.full_name.padEnd(30)} | ${q.email}`);
        });

    } catch (error) {
        console.error('❌ Error:', error);
    } finally {
        await pool.end();
    }
}

findAllQaris();
