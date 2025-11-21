import pool from '../config/db.js';

/**
 * Get student hours spent data for the last 5 months
 * Returns monthly breakdown of learning and lesson hours
 */
export const getStudentHoursSpent = async (req, res) => {
    try {
        const { studentId } = req.params;

        // Verify the requesting user is the student or an admin
        if (req.user.userId !== parseInt(studentId) && req.user.user_type !== 'Admin') {
            return res.status(403).json({
                success: false,
                message: 'Unauthorized to view this data'
            });
        }

        // Get last 5 months of data
        const query = `
      WITH months AS (
        SELECT 
          DATE_TRUNC('month', CURRENT_DATE - INTERVAL '4 months' + INTERVAL '1 month' * generate_series(0, 4))::DATE AS month
      ),
      session_hours AS (
        SELECT 
          DATE_TRUNC('month', session_date)::DATE AS month,
          session_type,
          COALESCE(SUM(duration_minutes) / 60.0, 0) AS hours
        FROM student_sessions
        WHERE student_id = $1
          AND session_date >= CURRENT_DATE - INTERVAL '5 months'
        GROUP BY DATE_TRUNC('month', session_date), session_type
      )
      SELECT 
        TO_CHAR(m.month, 'Mon') AS month,
        COALESCE(MAX(CASE WHEN sh.session_type = 'learning' THEN sh.hours END), 0) AS learning,
        COALESCE(MAX(CASE WHEN sh.session_type = 'lesson' THEN sh.hours END), 0) AS lessons
      FROM months m
      LEFT JOIN session_hours sh ON m.month = sh.month
      GROUP BY m.month
      ORDER BY m.month;
    `;

        const result = await pool.query(query, [studentId]);

        res.json({
            success: true,
            data: result.rows
        });
    } catch (error) {
        console.error('Error fetching hours spent:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to fetch hours spent data',
            error: error.message
        });
    }
};

/**
 * Get student performance metrics for the current month
 * Returns point value out of 10 and total points
 */
export const getStudentPerformance = async (req, res) => {
    try {
        const { studentId } = req.params;

        // Verify the requesting user is the student or an admin
        if (req.user.userId !== parseInt(studentId) && req.user.user_type !== 'Admin') {
            return res.status(403).json({
                success: false,
                message: 'Unauthorized to view this data'
            });
        }

        const currentMonth = new Date();
        currentMonth.setDate(1); // First day of current month

        const query = `
      SELECT 
        student_id,
        total_points,
        total_hours,
        lessons_completed,
        courses_completed,
        TO_CHAR(month, 'Mon YYYY') AS month
      FROM student_performance
      WHERE student_id = $1
        AND month = $2
      LIMIT 1;
    `;

        const result = await pool.query(query, [studentId, currentMonth]);

        let performanceData;
        if (result.rows.length > 0) {
            const data = result.rows[0];
            // Calculate point value out of 10 (normalize to max 10000 points = 10.0)
            const pointValue = Math.min((parseFloat(data.total_points) / 1000), 10).toFixed(3);

            performanceData = {
                pointValue: parseFloat(pointValue),
                totalPoints: parseFloat(data.total_points),
                totalHours: parseFloat(data.total_hours),
                lessonsCompleted: data.lessons_completed,
                coursesCompleted: data.courses_completed,
                maxPoints: 10000,
                month: data.month
            };
        } else {
            // No data for current month
            performanceData = {
                pointValue: 0,
                totalPoints: 0,
                totalHours: 0,
                lessonsCompleted: 0,
                coursesCompleted: 0,
                maxPoints: 10000,
                month: currentMonth.toLocaleDateString('en-US', { month: 'short', year: 'numeric' })
            };
        }

        res.json({
            success: true,
            data: performanceData
        });
    } catch (error) {
        console.error('Error fetching performance:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to fetch performance data',
            error: error.message
        });
    }
};

/**
 * Get leaderboard of top students
 * Ranked by total points, with trend indicators
 */
export const getLeaderboard = async (req, res) => {
    try {
        const limit = parseInt(req.query.limit) || 10;
        const currentMonth = new Date();
        currentMonth.setDate(1);

        const lastMonth = new Date(currentMonth);
        lastMonth.setMonth(lastMonth.getMonth() - 1);

        const query = `
      WITH current_month_rankings AS (
        SELECT 
          sp.student_id,
          u.full_name AS name,
          sp.courses_completed AS course,
          sp.total_hours AS hour,
          sp.total_points AS point,
          ROW_NUMBER() OVER (ORDER BY sp.total_points DESC, sp.total_hours DESC) AS current_rank
        FROM student_performance sp
        JOIN users u ON sp.student_id = u.user_id
        WHERE sp.month = $1
          AND u.user_type = 'Student'
      ),
      last_month_rankings AS (
        SELECT 
          student_id,
          ROW_NUMBER() OVER (ORDER BY total_points DESC, total_hours DESC) AS last_rank
        FROM student_performance
        WHERE month = $2
      )
      SELECT 
        cm.current_rank AS rank,
        cm.name,
        SUBSTRING(cm.name, 1, 1) AS avatar,
        cm.student_id AS user_id,
        cm.course,
        ROUND(cm.hour::numeric, 0) AS hour,
        TO_CHAR(cm.point, 'FM999,999,999') AS point,
        CASE 
          WHEN lm.last_rank IS NULL THEN 'up'
          WHEN cm.current_rank < lm.last_rank THEN 'up'
          WHEN cm.current_rank > lm.last_rank THEN 'down'
          ELSE 'same'
        END AS trend
      FROM current_month_rankings cm
      LEFT JOIN last_month_rankings lm ON cm.student_id = lm.student_id
      ORDER BY cm.current_rank
      LIMIT $3;
    `;

        const result = await pool.query(query, [currentMonth, lastMonth, limit]);

        res.json({
            success: true,
            data: result.rows
        });
    } catch (error) {
        console.error('Error fetching leaderboard:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to fetch leaderboard data',
            error: error.message
        });
    }
};

/**
 * Log a new student session
 * Automatically calculates duration and updates performance metrics
 */
export const logStudentSession = async (req, res) => {
    try {
        const { session_type, start_time, end_time, qari_id, booking_id, notes } = req.body;
        const student_id = req.user.userId;

        // Validate required fields
        if (!start_time) {
            return res.status(400).json({
                success: false,
                message: 'start_time is required'
            });
        }

        // Validate session_type
        const validTypes = ['learning', 'lesson', 'practice'];
        if (session_type && !validTypes.includes(session_type)) {
            return res.status(400).json({
                success: false,
                message: 'Invalid session_type. Must be one of: learning, lesson, practice'
            });
        }

        const sessionDate = new Date(start_time);

        const query = `
      INSERT INTO student_sessions (
        student_id, 
        qari_id, 
        booking_id, 
        session_type, 
        start_time, 
        end_time, 
        session_date,
        notes
      )
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
      RETURNING id, duration_minutes;
    `;

        const values = [
            student_id,
            qari_id || null,
            booking_id || null,
            session_type || 'learning',
            start_time,
            end_time || null,
            sessionDate.toISOString().split('T')[0],
            notes || null
        ];

        const result = await pool.query(query, values);

        res.status(201).json({
            success: true,
            message: 'Session logged successfully',
            data: {
                session_id: result.rows[0].id,
                duration_minutes: result.rows[0].duration_minutes
            }
        });
    } catch (error) {
        console.error('Error logging session:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to log session',
            error: error.message
        });
    }
};

/**
 * Update an existing session (e.g., to set end_time)
 */
export const updateStudentSession = async (req, res) => {
    try {
        const { sessionId } = req.params;
        const { end_time, notes } = req.body;
        const student_id = req.user.userId;

        // Verify the session belongs to the student
        const checkQuery = 'SELECT id FROM student_sessions WHERE id = $1 AND student_id = $2';
        const checkResult = await pool.query(checkQuery, [sessionId, student_id]);

        if (checkResult.rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Session not found or unauthorized'
            });
        }

        const updateQuery = `
      UPDATE student_sessions
      SET 
        end_time = COALESCE($1, end_time),
        notes = COALESCE($2, notes),
        updated_at = CURRENT_TIMESTAMP
      WHERE id = $3
      RETURNING id, duration_minutes;
    `;

        const result = await pool.query(updateQuery, [end_time, notes, sessionId]);

        res.json({
            success: true,
            message: 'Session updated successfully',
            data: {
                session_id: result.rows[0].id,
                duration_minutes: result.rows[0].duration_minutes
            }
        });
    } catch (error) {
        console.error('Error updating session:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to update session',
            error: error.message
        });
    }
};
