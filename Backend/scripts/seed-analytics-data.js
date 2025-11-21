import pkg from 'pg';
const { Pool } = pkg;
import dotenv from 'dotenv';

dotenv.config();

// Create pool directly since the db.js export might not work with this script
const pool = new Pool({
    host: process.env.DB_HOST || 'localhost',
    port: process.env.DB_PORT || 5432,
    database: process.env.DB_NAME,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    ssl: process.env.DB_SSL === 'true' ? { rejectUnauthorized: false } : false
});

/**
 * Script to seed sample analytics data for testing
 * This creates sample sessions and performance data for students
 */
async function seedAnalyticsData() {
    try {
        console.log('🌱 Starting analytics data seeding...\n');

        // Get all students (case-insensitive)
        const studentsResult = await pool.query(
            "SELECT user_id, full_name FROM users WHERE LOWER(user_type) = 'student'"
        );

        if (studentsResult.rows.length === 0) {
            console.log('⚠️ No students found in the database. Please create some students first.');
            return;
        }

        console.log(`📊 Found ${studentsResult.rows.length} students`);

        // Get a qari for the sessions (case-insensitive)
        const qariResult = await pool.query(
            "SELECT user_id FROM users WHERE LOWER(user_type) = 'qari' LIMIT 1"
        );

        const qariId = qariResult.rows.length > 0 ? qariResult.rows[0].user_id : null;

        // Create sample sessions for each student over the last 5 months
        for (const student of studentsResult.rows) {
            console.log(`\n👤 Creating sessions for ${student.full_name}...`);

            for (let monthOffset = 4; monthOffset >= 0; monthOffset--) {
                const month = new Date();
                month.setMonth(month.getMonth() - monthOffset);
                month.setDate(1);

                // Random number of sessions per month (5-15)
                const sessionsCount = Math.floor(Math.random() * 10) + 5;

                for (let i = 0; i < sessionsCount; i++) {
                    const sessionDate = new Date(month);
                    sessionDate.setDate(Math.floor(Math.random() * 28) + 1);

                    const sessionType = Math.random() > 0.5 ? 'learning' : 'lesson';
                    const durationMinutes = Math.floor(Math.random() * 60) + 30; // 30-90 minutes

                    const startTime = new Date(sessionDate);
                    startTime.setHours(Math.floor(Math.random() * 8) + 9); // 9 AM - 5 PM
                    startTime.setMinutes(0);

                    const endTime = new Date(startTime);
                    endTime.setMinutes(endTime.getMinutes() + durationMinutes);

                    await pool.query(
                        `INSERT INTO public.student_sessions 
                     (student_id, qari_id, session_type, start_time, end_time, session_date)
                     VALUES ($1, $2, $3, $4, $5, $6)`,
                        [
                            student.user_id,
                            qariId,
                            sessionType,
                            startTime.toISOString(),
                            endTime.toISOString(),
                            sessionDate.toISOString().split('T')[0]
                        ]
                    );
                }

                console.log(`  ✅ Created ${sessionsCount} sessions for ${month.toLocaleDateString('en-US', { month: 'short', year: 'numeric' })}`);
            }
        }

        console.log('\n✅ Analytics data seeding completed successfully!');
        console.log('\n📈 Summary:');

        // Show summary (case-insensitive)
        const summary = await pool.query(`
          SELECT 
            u.full_name,
            COUNT(ss.id) as total_sessions,
            ROUND(SUM(ss.duration_minutes) / 60.0, 2) as total_hours,
            sp.total_points
          FROM public.users u
          LEFT JOIN public.student_sessions ss ON u.user_id = ss.student_id
          LEFT JOIN public.student_performance sp ON u.user_id = sp.student_id 
            AND sp.month = DATE_TRUNC('month', CURRENT_DATE)::DATE
          WHERE LOWER(u.user_type) = 'student'
          GROUP BY u.user_id, u.full_name, sp.total_points
          ORDER BY total_hours DESC
          LIMIT 10
        `);

        console.table(summary.rows);

    } catch (error) {
        console.error('❌ Error seeding analytics data:', error);
        throw error;
    } finally {
        await pool.end();
    }
}

// Run the seeding
seedAnalyticsData()
    .then(() => {
        console.log('\n🎉 Done!');
        process.exit(0);
    })
    .catch((error) => {
        console.error('\n💥 Fatal error:', error);
        process.exit(1);
    });
