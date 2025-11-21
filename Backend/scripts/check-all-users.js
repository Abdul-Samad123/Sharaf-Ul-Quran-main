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

async function checkUsersDetailed() {
    try {
        console.log('👥 Checking ALL users in database (case-insensitive)...\n');

        // Check all users with their exact user_type value
        const allUsers = await pool.query(
            `SELECT user_id, full_name, email, user_type FROM users ORDER BY user_id`
        );

        console.log(`Total users found: ${allUsers.rows.length}\n`);

        if (allUsers.rows.length === 0) {
            console.log('⚠️ No users found in the database.');
            return;
        }

        // Group by user_type (case-insensitive)
        const usersByType = {};
        allUsers.rows.forEach(user => {
            const type = user.user_type.toLowerCase();
            if (!usersByType[type]) {
                usersByType[type] = [];
            }
            usersByType[type].push(user);
        });

        // Display all users
        console.log('📋 All Users:');
        console.log('─'.repeat(80));
        allUsers.rows.forEach(user => {
            console.log(`ID: ${user.user_id.toString().padEnd(4)} | Type: ${user.user_type.padEnd(10)} | ${user.full_name.padEnd(25)} | ${user.email}`);
        });
        console.log('─'.repeat(80));
        console.log('');

        // Display by type
        Object.keys(usersByType).sort().forEach(type => {
            const users = usersByType[type];
            const icon = type === 'qari' ? '📚' : type === 'student' ? '👨‍🎓' : type === 'admin' ? '👑' : '👤';
            console.log(`${icon} ${type.toUpperCase()}S (${users.length}):`);
            users.forEach(u => {
                console.log(`   - ${u.full_name} (${u.email}) [ID: ${u.user_id}]`);
            });
            console.log('');
        });

        // Summary
        console.log('📊 Summary:');
        Object.keys(usersByType).sort().forEach(type => {
            console.log(`   ${type}: ${usersByType[type].length}`);
        });
        console.log(`   Total: ${allUsers.rows.length}`);

        // Check for Qaris specifically
        const qaris = allUsers.rows.filter(u => u.user_type.toLowerCase() === 'qari');
        if (qaris.length > 0) {
            console.log('\n✅ Found Qari users! You can now run seed-earnings-data.js');
        } else {
            console.log('\n⚠️ No Qari users found. Please create a Qari user first.');
        }

    } catch (error) {
        console.error('❌ Error checking users:', error);
    } finally {
        await pool.end();
    }
}

checkUsersDetailed();
