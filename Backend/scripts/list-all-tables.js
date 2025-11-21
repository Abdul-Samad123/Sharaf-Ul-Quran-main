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

async function listAllTables() {
    try {
        console.log('📊 Listing all tables in the database...\n');

        const result = await pool.query(`
            SELECT table_name 
            FROM information_schema.tables 
            WHERE table_schema = 'public' 
            ORDER BY table_name
        `);

        console.log(`Found ${result.rows.length} tables:\n`);

        for (const row of result.rows) {
            const tableName = row.table_name;

            // Get row count for each table
            try {
                const countResult = await pool.query(`SELECT COUNT(*) as count FROM ${tableName}`);
                const count = countResult.rows[0].count;
                console.log(`   📋 ${tableName.padEnd(40)} (${count} rows)`);
            } catch (error) {
                console.log(`   📋 ${tableName.padEnd(40)} (error counting rows)`);
            }
        }

    } catch (error) {
        console.error('❌ Error:', error);
    } finally {
        await pool.end();
    }
}

listAllTables();
