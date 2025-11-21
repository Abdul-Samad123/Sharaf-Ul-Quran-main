import pkg from 'pg';
const { Pool } = pkg;
import dotenv from 'dotenv';

dotenv.config();

// Use the same connection as the backend (DATABASE_URL for Neon)
const pool = new Pool({
    connectionString: process.env.DATABASE_URL,
    ssl: {
        rejectUnauthorized: false
    }
});

/**
 * Script to create sample bookings and payments for a specific Qari by ID
 */
async function seedDataForQari(qariId) {
    try {
        console.log(`🌱 Starting data seeding for Qari ID ${qariId}...\n`);

        // Find the Qari user by ID or name
        let qariResult;
        if (typeof qariId === 'number') {
            qariResult = await pool.query(
                "SELECT user_id, full_name, email, role FROM users WHERE user_id = $1",
                [qariId]
            );
        } else {
            // Search by name if qariId is a string
            qariResult = await pool.query(
                "SELECT user_id, full_name, email, role FROM users WHERE full_name ILIKE $1",
                [`%${qariId}%`]
            );
        }

        if (qariResult.rows.length === 0) {
            console.log(`⚠️ User not found. Searching for all Qaris with role='qari'...`);
            const allQaris = await pool.query(
                "SELECT user_id, full_name, email, role FROM users WHERE role = 'qari' ORDER BY user_id"
            );
            console.log('\nAvailable Qaris:');
            allQaris.rows.forEach(q => {
                console.log(`   ID ${q.user_id}: ${q.full_name} (${q.email})`);
            });
            return;
        }

        const qari = qariResult.rows[0];
        console.log(`📚 Found User: ${qari.full_name} (${qari.email})`);
        console.log(`   User ID: ${qari.user_id}`);
        console.log(`   Role: ${qari.role}\n`);

        // Get student users
        const studentsResult = await pool.query(
            "SELECT user_id, full_name, email FROM users WHERE user_id != $1 LIMIT 10",
            [qari.user_id]
        );

        if (studentsResult.rows.length === 0) {
            console.log('⚠️ No other users found in the database.');
            return;
        }

        console.log(`👨‍🎓 Found ${studentsResult.rows.length} students\n`);

        // Create 8-12 bookings
        const numBookings = Math.floor(Math.random() * 5) + 8; // 8-12 bookings
        let totalEarnings = 0;

        console.log(`📅 Creating ${numBookings} bookings for ${qari.full_name}...\n`);

        for (let i = 0; i < numBookings; i++) {
            // Pick a random student
            const student = studentsResult.rows[Math.floor(Math.random() * studentsResult.rows.length)];

            // Generate random date in the past 2 months
            const bookingDate = new Date();
            bookingDate.setDate(bookingDate.getDate() - Math.floor(Math.random() * 60));
            const dateStr = bookingDate.toISOString().split('T')[0];

            // Generate random time
            const hour = Math.floor(Math.random() * 8) + 9; // 9 AM - 5 PM
            const startTime = `${hour.toString().padStart(2, '0')}:00:00`;
            const endTime = `${(hour + 1).toString().padStart(2, '0')}:00:00`;

            // Random amount between $30-$70
            const amount = Math.floor(Math.random() * 41) + 30;

            // Create booking
            const bookingResult = await pool.query(
                `INSERT INTO bookings 
                 (qari_id, student_id, slot_date, start_time, end_time, status, created_at)
                 VALUES ($1, $2, $3, $4, $5, 'completed', NOW())
                 RETURNING booking_id`,
                [qari.user_id, student.user_id, dateStr, startTime, endTime]
            );

            const bookingId = bookingResult.rows[0].booking_id;

            // Create payment for this booking
            await pool.query(
                `INSERT INTO payments 
                 (booking_id, amount, method, status, transaction_date)
                 VALUES ($1, $2, 'credit_card', 'confirmed', NOW())`,
                [bookingId, amount]
            );

            totalEarnings += amount;

            console.log(`   ✅ Booking ${bookingId}: ${student.full_name} on ${dateStr} at ${startTime} - $${amount.toFixed(2)}`);
        }

        console.log(`\n✅ Created ${numBookings} bookings with total earnings of $${totalEarnings.toFixed(2)}\n`);

        // Get final stats
        const statsResult = await pool.query(
            `SELECT 
                COUNT(DISTINCT b.student_id) as total_students,
                COUNT(b.booking_id) as total_appointments,
                COALESCE(SUM(p.amount), 0) as total_earnings
             FROM bookings b
             LEFT JOIN payments p ON b.booking_id = p.booking_id
             WHERE b.qari_id = $1 AND b.status IN ('confirmed', 'completed')
             AND p.status = 'confirmed'`,
            [qari.user_id]
        );

        const stats = statsResult.rows[0];

        console.log(`📈 Final Stats for ${qari.full_name}:`);
        console.log(`   Total Students: ${stats.total_students}`);
        console.log(`   Total Appointments: ${stats.total_appointments}`);
        console.log(`   Total Earnings: $${parseFloat(stats.total_earnings).toFixed(2)}`);
        console.log(`   Available Balance: $${parseFloat(stats.total_earnings).toFixed(2)}`);

        console.log('\n✅ Data seeding completed successfully!');
        console.log(`\n🔐 Login as: ${qari.email}`);
        console.log('   Then navigate to the Earnings page to see the data.\n');

    } catch (error) {
        console.error('❌ Error seeding data:', error);
        throw error;
    } finally {
        await pool.end();
    }
}

// Get Qari ID/name from command line argument or use default
const qariArg = process.argv[2];
let qariId;

if (qariArg) {
    // Check if it's a number
    const parsedId = parseInt(qariArg);
    if (!isNaN(parsedId)) {
        qariId = parsedId;
    } else {
        // It's a name
        qariId = qariArg;
    }
} else {
    // Default to FootFlickPk
    qariId = 'FootFlickPk';
}

console.log(`Searching for: ${qariId}\n`);

// Run the seeding
seedDataForQari(qariId)
    .then(() => {
        console.log('🎉 Done!');
        process.exit(0);
    })
    .catch((error) => {
        console.error('💥 Fatal error:', error);
        process.exit(1);
    });
