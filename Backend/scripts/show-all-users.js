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

async function showAllUsers() {
    try {
        console.log('👥 Showing ALL users in the database...\n');

        const result = await pool.query(
            "SELECT user_id, full_name, email, role FROM users ORDER BY user_id"
        );

        console.log(`Total users: ${result.rows.length}\n`);
        console.log('ID'.padEnd(6) + '| ' + 'Name'.padEnd(30) + '| ' + 'Email'.padEnd(40) + '| Role');
        console.log('─'.repeat(100));

        result.rows.forEach(u => {
            console.log(
                u.user_id.toString().padEnd(6) + '| ' +
                (u.full_name || 'N/A').padEnd(30) + '| ' +
                (u.email || 'N/A').padEnd(40) + '| ' +
                (u.role || 'N/A')
            );
        });

        console.log('\n📊 Summary by role:');
        const roleCount = {};
        result.rows.forEach(u => {
            const role = u.role || 'null';
            roleCount[role] = (roleCount[role] || 0) + 1;
        });

        Object.keys(roleCount).sort().forEach(role => {
            console.log(`   ${role}: ${roleCount[role]}`);
        });

    } catch (error) {
        console.error('❌ Error:', error);
    } finally {
        await pool.end();
    }
}

showAllUsers();
