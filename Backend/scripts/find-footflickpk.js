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

async function findFootFlickPk() {
    try {
        console.log('🔍 Searching for FootFlickPk...\n');

        // Search by name
        const result = await pool.query(
            "SELECT user_id, full_name, email, role, user_type FROM users WHERE full_name ILIKE '%foot%' OR email ILIKE '%foot%'"
        );

        if (result.rows.length === 0) {
            console.log('❌ No users found with "foot" in name or email\n');

            // Show all users with IDs 50-60
            console.log('Showing users with IDs 50-60:');
            const rangeResult = await pool.query(
                "SELECT user_id, full_name, email, role, user_type FROM users WHERE user_id BETWEEN 50 AND 60 ORDER BY user_id"
            );

            rangeResult.rows.forEach(u => {
                console.log(`   ID ${u.user_id}: ${u.full_name} (${u.email}) [role: ${u.role || 'N/A'}, type: ${u.user_type || 'N/A'}]`);
            });
        } else {
            console.log('✅ Found users:');
            result.rows.forEach(u => {
                console.log(`   ID ${u.user_id}: ${u.full_name} (${u.email}) [role: ${u.role || 'N/A'}, type: ${u.user_type || 'N/A'}]`);
            });
        }

    } catch (error) {
        console.error('❌ Error:', error);
    } finally {
        await pool.end();
    }
}

findFootFlickPk();
