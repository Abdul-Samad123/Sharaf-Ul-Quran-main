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

async function checkQariData() {
    try {
        console.log('🔍 Searching for Qari data in all tables...\n');

        // Check users table
        console.log('1️⃣ Checking users table:');
        const usersResult = await pool.query(
            `SELECT user_id, full_name, email, user_type FROM users`
        );
        console.log(`   Total users: ${usersResult.rows.length}`);
        const qariUsers = usersResult.rows.filter(u => u.user_type.toLowerCase().includes('qari'));
        console.log(`   Users with 'qari' in type: ${qariUsers.length}`);
        if (qariUsers.length > 0) {
            qariUsers.forEach(u => {
                console.log(`      - ${u.full_name} (${u.email}) [Type: "${u.user_type}"]`);
            });
        }
        console.log('');

        // Check qari_details table
        console.log('2️⃣ Checking qari_details table:');
        try {
            const qariDetailsResult = await pool.query(
                `SELECT qd.*, u.full_name, u.email, u.user_type 
                 FROM qari_details qd 
                 LEFT JOIN users u ON qd.user_id = u.user_id`
            );
            console.log(`   Total qari_details records: ${qariDetailsResult.rows.length}`);
            if (qariDetailsResult.rows.length > 0) {
                qariDetailsResult.rows.forEach(q => {
                    console.log(`      - ${q.full_name || 'Unknown'} (${q.email || 'No email'}) [User Type: "${q.user_type || 'N/A'}"]`);
                    console.log(`        User ID: ${q.user_id}, Hourly Rate: $${q.hourly_rate || 'N/A'}`);
                });
            }
        } catch (error) {
            console.log(`   ❌ Error: ${error.message}`);
        }
        console.log('');

        // Check calendar_bookings for qari_id
        console.log('3️⃣ Checking calendar_bookings for unique qari_ids:');
        try {
            const bookingsResult = await pool.query(
                `SELECT DISTINCT qari_id FROM calendar_bookings`
            );
            console.log(`   Unique qari_ids in bookings: ${bookingsResult.rows.length}`);
            if (bookingsResult.rows.length > 0) {
                for (const row of bookingsResult.rows) {
                    const userResult = await pool.query(
                        `SELECT full_name, email, user_type FROM users WHERE user_id = $1`,
                        [row.qari_id]
                    );
                    if (userResult.rows.length > 0) {
                        const user = userResult.rows[0];
                        console.log(`      - Qari ID ${row.qari_id}: ${user.full_name} (${user.email}) [Type: "${user.user_type}"]`);
                    } else {
                        console.log(`      - Qari ID ${row.qari_id}: User not found in users table`);
                    }
                }
            }
        } catch (error) {
            console.log(`   ❌ Error: ${error.message}`);
        }
        console.log('');

        // Check payment_intents for qari_id
        console.log('4️⃣ Checking payment_intents for unique qari_ids:');
        try {
            const paymentsResult = await pool.query(
                `SELECT DISTINCT qari_id FROM payment_intents`
            );
            console.log(`   Unique qari_ids in payments: ${paymentsResult.rows.length}`);
            if (paymentsResult.rows.length > 0) {
                for (const row of paymentsResult.rows) {
                    const userResult = await pool.query(
                        `SELECT full_name, email, user_type FROM users WHERE user_id = $1`,
                        [row.qari_id]
                    );
                    if (userResult.rows.length > 0) {
                        const user = userResult.rows[0];
                        console.log(`      - Qari ID ${row.qari_id}: ${user.full_name} (${user.email}) [Type: "${user.user_type}"]`);
                    } else {
                        console.log(`      - Qari ID ${row.qari_id}: User not found in users table`);
                    }
                }
            }
        } catch (error) {
            console.log(`   ❌ Error: ${error.message}`);
        }
        console.log('');

        // List all user_type values
        console.log('5️⃣ All unique user_type values in users table:');
        const typesResult = await pool.query(
            `SELECT DISTINCT user_type, COUNT(*) as count FROM users GROUP BY user_type ORDER BY user_type`
        );
        typesResult.rows.forEach(row => {
            console.log(`   - "${row.user_type}": ${row.count} users`);
        });

    } catch (error) {
        console.error('❌ Error:', error);
    } finally {
        await pool.end();
    }
}

checkQariData();
