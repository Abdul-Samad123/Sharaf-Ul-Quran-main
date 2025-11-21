import pool from '../src/config/db.js';
import { generateToken } from '../src/utils/generateToken.js';
import dotenv from 'dotenv';
import bcrypt from 'bcryptjs';

dotenv.config();

async function createAdmin() {
    try {
        console.log('Checking for existing admin...');
        const check = await pool.query("SELECT * FROM users WHERE email = 'admin@sharafulquran.com'");

        let adminUser;

        if (check.rows.length > 0) {
            console.log('Admin user already exists.');
            adminUser = check.rows[0];

            // Ensure role is admin
            if (adminUser.role !== 'admin') {
                console.log('Updating role to admin...');
                await pool.query("UPDATE users SET role = 'admin' WHERE user_id = $1", [adminUser.user_id]);
                adminUser.role = 'admin';
            }
        } else {
            console.log('Creating new admin user...');
            const salt = await bcrypt.genSalt(10);
            const hashedPassword = await bcrypt.hash('admin123', salt);

            const result = await pool.query(
                `INSERT INTO users (full_name, email, password, role, created_at, updated_at)
         VALUES ($1, $2, $3, 'admin', NOW(), NOW())
         RETURNING *`,
                ['Super Admin', 'admin@sharafulquran.com', hashedPassword]
            );
            adminUser = result.rows[0];
            console.log('Admin user created successfully.');
        }

        // Generate a valid JWT
        const token = generateToken({
            userId: adminUser.user_id,
            role: adminUser.role,
            email: adminUser.email
        });

        console.log('\n--- ADMIN CREDENTIALS ---');
        console.log('User ID:', adminUser.user_id);
        console.log('Email:', adminUser.email);
        console.log('Role:', adminUser.role);
        console.log('Token:', token);
        console.log('-------------------------\n');

        // Output JSON for easy parsing if needed
        console.log('JSON_OUTPUT_START');
        console.log(JSON.stringify({
            user: {
                id: adminUser.user_id,
                email: adminUser.email,
                role: adminUser.role,
                name: adminUser.full_name
            },
            token: token
        }));
        console.log('JSON_OUTPUT_END');

    } catch (err) {
        console.error('Error:', err);
    } finally {
        await pool.end();
    }
}

createAdmin();
