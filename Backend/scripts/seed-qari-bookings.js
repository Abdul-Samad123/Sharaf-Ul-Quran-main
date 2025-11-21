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

/**
 * Script to create sample bookings and payments for existing Qaris
 */
async function seedBookingsForQaris() {
    try {
        console.log('🌱 Starting bookings and payments seeding for Qaris...\n');

        // Get all Qari users
        const qarisResult = await pool.query(
            "SELECT user_id, full_name, email FROM users WHERE role = 'qari' OR user_type = 'qari' ORDER BY user_id"
        );

        if (qarisResult.rows.length === 0) {
            console.log('⚠️ No Qari users found in the database.');
            return;
        }

        console.log(`📚 Found ${qarisResult.rows.length} Qaris:\n`);
        qarisResult.rows.forEach(q => {
            console.log(`   - ${q.full_name} (${q.email}) [ID: ${q.user_id}]`);
        });
        console.log('');

        // Get all student users
        const studentsResult = await pool.query(
            "SELECT user_id, full_name, email FROM users WHERE role = 'student' OR user_type = 'student' LIMIT 10"
        );

        if (studentsResult.rows.length === 0) {
            console.log('⚠️ No students found in the database.');
            return;
        }

        console.log(`👨‍🎓 Found ${studentsResult.rows.length} students to create bookings with\n`);

        let totalBookingsCreated = 0;
        let totalPaymentsCreated = 0;
        let totalEarnings = 0;

        // Create bookings for each Qari
        for (const qari of qarisResult.rows) {
            console.log(`\n📅 Creating bookings for ${qari.full_name}...`);

            // Create 3-5 bookings per Qari
            const numBookings = Math.floor(Math.random() * 3) + 3; // 3-5 bookings

            for (let i = 0; i < numBookings; i++) {
                // Pick a random student
                const student = studentsResult.rows[Math.floor(Math.random() * studentsResult.rows.length)];

                // Generate random date in the past month
                const bookingDate = new Date();
                bookingDate.setDate(bookingDate.getDate() - Math.floor(Math.random() * 30));
                const dateStr = bookingDate.toISOString().split('T')[0];

                // Generate random time
                const hour = Math.floor(Math.random() * 8) + 9; // 9 AM - 5 PM
                const startTime = `${hour.toString().padStart(2, '0')}:00:00`;
                const endTime = `${(hour + 1).toString().padStart(2, '0')}:00:00`;

                // Random amount between $20-$50
                const amount = Math.floor(Math.random() * 31) + 20;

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

                totalBookingsCreated++;
                totalPaymentsCreated++;
                totalEarnings += amount;

                console.log(`   ✅ Booking ${bookingId}: ${student.full_name} on ${dateStr} at ${startTime} - $${amount.toFixed(2)}`);
            }
        }

        console.log('\n✅ Seeding completed successfully!');
        console.log('\n📊 Summary:');
        console.log(`   Total Bookings Created: ${totalBookingsCreated}`);
        console.log(`   Total Payments Created: ${totalPaymentsCreated}`);
        console.log(`   Total Earnings: $${totalEarnings.toFixed(2)}`);
        console.log('');

        // Show stats for each Qari
        console.log('📈 Earnings by Qari:');
        for (const qari of qarisResult.rows) {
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
            console.log(`\n   ${qari.full_name}:`);
            console.log(`      Students: ${stats.total_students}`);
            console.log(`      Appointments: ${stats.total_appointments}`);
            console.log(`      Earnings: $${parseFloat(stats.total_earnings).toFixed(2)}`);
        }

        console.log('\n🎉 You can now login as any of the Qaris and see their earnings!');

    } catch (error) {
        console.error('❌ Error seeding bookings:', error);
        throw error;
    } finally {
        await pool.end();
    }
}

// Run the seeding
seedBookingsForQaris()
    .then(() => {
        console.log('\n✨ Done!');
        process.exit(0);
    })
    .catch((error) => {
        console.error('\n💥 Fatal error:', error);
        process.exit(1);
    });
