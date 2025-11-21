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
 * Script to create sample earnings data for testing the QariEarnings component
 * This will create:
 * - Sample bookings with confirmed/completed status
 * - Sample payment intents with succeeded status
 * - Sample withdrawals
 */
async function seedEarningsData() {
    try {
        console.log('🌱 Starting earnings data seeding...\n');

        // Get a Qari user
        const qariResult = await pool.query(
            "SELECT user_id, full_name, email FROM users WHERE LOWER(user_type) = 'qari' LIMIT 1"
        );

        if (qariResult.rows.length === 0) {
            console.log('⚠️ No Qari found in the database. Please create a Qari user first.');
            return;
        }

        const qari = qariResult.rows[0];
        console.log(`📋 Using Qari: ${qari.full_name} (${qari.email})`);
        console.log(`   Qari ID: ${qari.user_id}\n`);

        // Get some student users
        const studentsResult = await pool.query(
            "SELECT user_id, full_name, email FROM users WHERE LOWER(user_type) = 'student' LIMIT 5"
        );

        if (studentsResult.rows.length === 0) {
            console.log('⚠️ No students found in the database. Please create some student users first.');
            return;
        }

        console.log(`📊 Found ${studentsResult.rows.length} students\n`);

        let totalBookings = 0;
        let totalEarnings = 0;

        // Create bookings and payment intents for each student
        for (const student of studentsResult.rows) {
            // Create 2-3 bookings per student
            const numBookings = Math.floor(Math.random() * 2) + 2; // 2-3 bookings

            for (let i = 0; i < numBookings; i++) {
                // Generate random date in the past month
                const bookingDate = new Date();
                bookingDate.setDate(bookingDate.getDate() - Math.floor(Math.random() * 30));
                const dateStr = bookingDate.toISOString().split('T')[0];

                // Generate random time
                const hour = Math.floor(Math.random() * 8) + 9; // 9 AM - 5 PM
                const startTime = `${hour.toString().padStart(2, '0')}:00:00`;
                const endTime = `${(hour + 1).toString().padStart(2, '0')}:00:00`;

                // Random amount between $20-$50
                const amount = (Math.floor(Math.random() * 31) + 20) * 100; // in cents

                // Create payment intent first
                const paymentResult = await pool.query(
                    `INSERT INTO payment_intents 
                     (qari_id, student_id, amount, currency, status, slot_date, start_time, end_time, stripe_payment_intent_id)
                     VALUES ($1, $2, $3, 'usd', 'succeeded', $4, $5, $6, $7)
                     RETURNING id`,
                    [
                        qari.user_id,
                        student.user_id,
                        amount,
                        dateStr,
                        startTime,
                        endTime,
                        `pi_test_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`
                    ]
                );

                const paymentIntentId = paymentResult.rows[0].id;

                // Create booking
                await pool.query(
                    `INSERT INTO calendar_bookings 
                     (qari_id, student_id, booking_date, start_time, end_time, status, payment_intent_id)
                     VALUES ($1, $2, $3, $4, $5, 'completed', $6)`,
                    [
                        qari.user_id,
                        student.user_id,
                        dateStr,
                        startTime,
                        endTime,
                        paymentIntentId
                    ]
                );

                totalBookings++;
                totalEarnings += amount;

                console.log(`   ✅ Created booking for ${student.full_name} on ${dateStr} at ${startTime} - $${(amount / 100).toFixed(2)}`);
            }
        }

        console.log(`\n✅ Created ${totalBookings} bookings with total earnings of $${(totalEarnings / 100).toFixed(2)}\n`);

        // Create a sample withdrawal
        // First, add a payment method
        const paymentMethodResult = await pool.query(
            `INSERT INTO qari_payment_methods (qari_id, card_last_4, card_type, is_active)
             VALUES ($1, '4242', 'card', true)
             ON CONFLICT (qari_id, is_active) WHERE is_active = true
             DO UPDATE SET card_last_4 = '4242'
             RETURNING id`,
            [qari.user_id]
        );

        const paymentMethodId = paymentMethodResult.rows[0].id;
        console.log(`💳 Added payment method (card ending in 4242)\n`);

        // Create a sample withdrawal (10% of total earnings)
        const withdrawalAmount = Math.floor((totalEarnings / 100) * 0.1);
        if (withdrawalAmount > 0) {
            await pool.query(
                `INSERT INTO qari_withdrawals (qari_id, amount, currency, payment_method_id, status)
                 VALUES ($1, $2, 'USD', $3, 'completed')`,
                [qari.user_id, withdrawalAmount, paymentMethodId]
            );
            console.log(`💰 Created sample withdrawal of $${withdrawalAmount.toFixed(2)}\n`);
        }

        // Show final summary
        console.log('📈 Final Summary:');
        const statsResult = await pool.query(
            `SELECT 
                COUNT(DISTINCT student_id) as total_students,
                COUNT(*) as total_appointments,
                (SELECT COALESCE(SUM(amount), 0) FROM payment_intents WHERE qari_id = $1 AND status = 'succeeded') as total_earnings,
                (SELECT COALESCE(SUM(amount), 0) FROM qari_withdrawals WHERE qari_id = $1 AND status = 'completed') as total_withdrawals
             FROM calendar_bookings 
             WHERE qari_id = $1 AND status IN ('confirmed', 'completed')`,
            [qari.user_id]
        );

        const stats = statsResult.rows[0];
        const totalEarningsUSD = parseFloat(stats.total_earnings) / 100;
        const totalWithdrawalsUSD = parseFloat(stats.total_withdrawals);
        const availableBalance = totalEarningsUSD - totalWithdrawalsUSD;

        console.log(`   Total Students: ${stats.total_students}`);
        console.log(`   Total Appointments: ${stats.total_appointments}`);
        console.log(`   Total Earnings: $${totalEarningsUSD.toFixed(2)}`);
        console.log(`   Total Withdrawals: $${totalWithdrawalsUSD.toFixed(2)}`);
        console.log(`   Available Balance: $${availableBalance.toFixed(2)}`);

        console.log('\n✅ Earnings data seeding completed successfully!');
        console.log(`\n🔐 Login as: ${qari.email}`);
        console.log('   Then navigate to the Earnings page to see the data.\n');

    } catch (error) {
        console.error('❌ Error seeding earnings data:', error);
        throw error;
    } finally {
        await pool.end();
    }
}

// Run the seeding
seedEarningsData()
    .then(() => {
        console.log('🎉 Done!');
        process.exit(0);
    })
    .catch((error) => {
        console.error('💥 Fatal error:', error);
        process.exit(1);
    });
