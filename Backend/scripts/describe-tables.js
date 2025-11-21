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

async function describeTable(tableName) {
    console.log(`\n📋 Table: ${tableName}`);
    console.log('─'.repeat(80));

    const result = await pool.query(`
        SELECT column_name, data_type, is_nullable, column_default
        FROM information_schema.columns
        WHERE table_name = $1
        ORDER BY ordinal_position
    `, [tableName]);

    result.rows.forEach(col => {
        console.log(`   ${col.column_name.padEnd(30)} ${col.data_type.padEnd(20)} ${col.is_nullable === 'YES' ? 'NULL' : 'NOT NULL'}`);
    });
}

async function checkTableStructures() {
    try {
        console.log('🔍 Checking table structures...\n');

        await describeTable('users');
        await describeTable('bookings');
        await describeTable('payments');
        await describeTable('qari_details');
        await describeTable('qari_payment_methods');
        await describeTable('qari_withdrawals');

    } catch (error) {
        console.error('❌ Error:', error.message);
    } finally {
        await pool.end();
    }
}

checkTableStructures();
