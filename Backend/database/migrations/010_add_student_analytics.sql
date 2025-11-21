-- Migration: Add Student Analytics Tables
-- This migration adds tables for tracking student learning sessions and performance metrics
-- Required for the student dashboard analytics (Hours Spent, Performance, Leaderboard)

-- Create student_sessions table to track individual learning sessions
CREATE TABLE IF NOT EXISTS student_sessions (
    id SERIAL PRIMARY KEY,
    student_id INTEGER NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,
    qari_id INTEGER REFERENCES users(user_id) ON DELETE SET NULL,
    booking_id INTEGER REFERENCES calendar_bookings(id) ON DELETE SET NULL,
    session_type VARCHAR(50) DEFAULT 'learning' CHECK (session_type IN ('learning', 'lesson', 'practice')),
    start_time TIMESTAMP WITH TIME ZONE NOT NULL,
    end_time TIMESTAMP WITH TIME ZONE,
    duration_minutes INTEGER, -- Calculated field
    session_date DATE NOT NULL,
    notes TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Create indexes for student_sessions
CREATE INDEX IF NOT EXISTS idx_student_sessions_student_id ON student_sessions(student_id);
CREATE INDEX IF NOT EXISTS idx_student_sessions_date ON student_sessions(session_date);
CREATE INDEX IF NOT EXISTS idx_student_sessions_qari_id ON student_sessions(qari_id);
CREATE INDEX IF NOT EXISTS idx_student_sessions_booking_id ON student_sessions(booking_id);

-- Create student_performance table for monthly performance tracking
CREATE TABLE IF NOT EXISTS student_performance (
    id SERIAL PRIMARY KEY,
    student_id INTEGER NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,
    month DATE NOT NULL, -- First day of the month
    total_points DECIMAL(10, 2) DEFAULT 0,
    courses_completed INTEGER DEFAULT 0,
    total_hours DECIMAL(10, 2) DEFAULT 0,
    lessons_completed INTEGER DEFAULT 0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(student_id, month)
);

-- Create indexes for student_performance
CREATE INDEX IF NOT EXISTS idx_student_performance_student_id ON student_performance(student_id);
CREATE INDEX IF NOT EXISTS idx_student_performance_month ON student_performance(month);
CREATE INDEX IF NOT EXISTS idx_student_performance_points ON student_performance(total_points DESC);

-- Add optional columns to calendar_bookings for tracking points and ratings
ALTER TABLE calendar_bookings 
ADD COLUMN IF NOT EXISTS points_earned DECIMAL(10, 2) DEFAULT 0,
ADD COLUMN IF NOT EXISTS performance_rating INTEGER CHECK (performance_rating BETWEEN 1 AND 5);

-- Create trigger for student_sessions updated_at
DROP TRIGGER IF EXISTS update_student_sessions_updated_at ON student_sessions;
CREATE TRIGGER update_student_sessions_updated_at
    BEFORE UPDATE ON student_sessions
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

-- Create trigger for student_performance updated_at
DROP TRIGGER IF EXISTS update_student_performance_updated_at ON student_performance;
CREATE TRIGGER update_student_performance_updated_at
    BEFORE UPDATE ON student_performance
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

-- Create trigger to automatically calculate duration when session ends
CREATE OR REPLACE FUNCTION calculate_session_duration()
RETURNS TRIGGER AS $$
BEGIN
    IF NEW.end_time IS NOT NULL AND NEW.start_time IS NOT NULL THEN
        NEW.duration_minutes := EXTRACT(EPOCH FROM (NEW.end_time - NEW.start_time)) / 60;
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trigger_calculate_session_duration ON student_sessions;
CREATE TRIGGER trigger_calculate_session_duration
    BEFORE INSERT OR UPDATE ON student_sessions
    FOR EACH ROW
    EXECUTE FUNCTION calculate_session_duration();

-- Create function to update student performance metrics
CREATE OR REPLACE FUNCTION update_student_performance_metrics(
    p_student_id INTEGER,
    p_month DATE
)
RETURNS void AS $$
DECLARE
    v_total_hours DECIMAL(10, 2);
    v_lessons_count INTEGER;
    v_learning_count INTEGER;
BEGIN
    -- Calculate total hours from sessions
    SELECT 
        COALESCE(SUM(duration_minutes) / 60.0, 0),
        COUNT(CASE WHEN session_type = 'lesson' THEN 1 END),
        COUNT(CASE WHEN session_type = 'learning' THEN 1 END)
    INTO v_total_hours, v_lessons_count, v_learning_count
    FROM student_sessions
    WHERE student_id = p_student_id
        AND DATE_TRUNC('month', session_date) = p_month;
    
    -- Insert or update performance record
    INSERT INTO student_performance (
        student_id, 
        month, 
        total_hours, 
        lessons_completed,
        total_points
    )
    VALUES (
        p_student_id,
        p_month,
        v_total_hours,
        v_lessons_count,
        v_total_hours * 10 -- Simple point calculation: 10 points per hour
    )
    ON CONFLICT (student_id, month) 
    DO UPDATE SET
        total_hours = v_total_hours,
        lessons_completed = v_lessons_count,
        total_points = v_total_hours * 10,
        updated_at = CURRENT_TIMESTAMP;
END;
$$ LANGUAGE plpgsql;

-- Create trigger to auto-update performance when session is added/updated
CREATE OR REPLACE FUNCTION trigger_update_performance_on_session()
RETURNS TRIGGER AS $$
BEGIN
    -- Update performance for the month of the session
    PERFORM update_student_performance_metrics(
        NEW.student_id,
        DATE_TRUNC('month', NEW.session_date)::DATE
    );
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trigger_session_update_performance ON student_sessions;
CREATE TRIGGER trigger_session_update_performance
    AFTER INSERT OR UPDATE ON student_sessions
    FOR EACH ROW
    WHEN (NEW.end_time IS NOT NULL)
    EXECUTE FUNCTION trigger_update_performance_on_session();

-- Add comments for documentation
COMMENT ON TABLE student_sessions IS 'Tracks individual student learning sessions for analytics';
COMMENT ON TABLE student_performance IS 'Monthly aggregated performance metrics for students';
COMMENT ON COLUMN student_sessions.duration_minutes IS 'Auto-calculated duration in minutes';
COMMENT ON COLUMN student_performance.total_points IS 'Points earned based on hours and performance';
COMMENT ON FUNCTION update_student_performance_metrics IS 'Updates monthly performance metrics for a student';
