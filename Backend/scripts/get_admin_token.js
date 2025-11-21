import pool from '../src/config/db.js';
import { generateToken } from '../src/utils/generateToken.js';
import dotenv from 'dotenv';

dotenv.config();

async function getAdminToken() {
    try {
        console.log('Searching for admin user...');
        const res = await pool.query("SELECT * FROM users WHERE role = 'admin' LIMIT 1");

        if (res.rows.length > 0) {
            const admin = res.rows[0];
            console.log('Found admin:', admin.email);

            const token = generateToken({
                userId: admin.user_id,
                role: admin.role,
                email: admin.email
            });

            console.log('\n--- VALID ADMIN TOKEN ---');
            console.log(token);
            console.log('-------------------------\n');

            console.log('Admin User Details:', JSON.stringify({
                id: admin.user_id,
                email: admin.email,
                role: admin.role,
                name: admin.full_name
            }, null, 2));

        } else {
            console.log('No admin user found in database.');
            // Create one?
        }
    } catch (err) {
        console.error('Error:', err);
    } finally {
        await pool.end();
    }
}

getAdminToken();
