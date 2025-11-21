-- Migration: Add Calendly events table for enhanced booking system
-- Run this after the basic calendar setup

-- Create calendly_events table to track Calendly bookings
CREATE TABLE IF NOT EXISTS calendly_events (
    id SERIAL PRIMARY KEY,
    qari_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    student_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    event_uri VARCHAR(500) UNIQUE NOT NULL,
    event_type_uri VARCHAR(500),
    start_time TIMESTAMP WITH TIME ZONE NOT NULL,
    end_time TIMESTAMP WITH TIME ZONE NOT NULL,
    status VARCHAR(50) DEFAULT 'scheduled' CHECK (status IN ('scheduled', 'cancelled', 'completed')),
    invitee_name VARCHAR(255),
    invitee_email VARCHAR(255),
    notes TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Create indexes for calendly_events table
CREATE INDEX IF NOT EXISTS idx_calendly_events_qari_id ON calendly_events(qari_id);
CREATE INDEX IF NOT EXISTS idx_calendly_events_student_id ON calendly_events(student_id);
CREATE INDEX IF NOT EXISTS idx_calendly_events_start_time ON calendly_events(start_time);
CREATE INDEX IF NOT EXISTS idx_calendly_events_status ON calendly_events(status);

-- Create trigger for calendly_events updated_at
DROP TRIGGER IF EXISTS update_calendly_events_updated_at ON calendly_events;
CREATE TRIGGER update_calendly_events_updated_at
    BEFORE UPDATE ON calendly_events
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

-- Add calendly_url column to users table if it doesn't exist
ALTER TABLE users ADD COLUMN IF NOT EXISTS calendly_url VARCHAR(500);

-- Create qari_details table if it doesn't exist (for storing Qari-specific settings)
CREATE TABLE IF NOT EXISTS qari_details (
    id SERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    calendly_url VARCHAR(500),
    calendly_api_key VARCHAR(500),
    event_type_uuid VARCHAR(100),
    timezone VARCHAR(50) DEFAULT 'UTC',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(user_id)
);

-- Create indexes for qari_details table
CREATE INDEX IF NOT EXISTS idx_qari_details_user_id ON qari_details(user_id);

-- Create trigger for qari_details updated_at
DROP TRIGGER IF EXISTS update_qari_details_updated_at ON qari_details;
CREATE TRIGGER update_qari_details_updated_at
    BEFORE UPDATE ON qari_details
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

-- Add conflict resolution for bookings table
ALTER TABLE bookings ADD COLUMN IF NOT EXISTS calendly_event_uri VARCHAR(500);
CREATE INDEX IF NOT EXISTS idx_bookings_calendly_event_uri ON bookings(calendly_event_uri);

-- Add booking status for temporary holds
ALTER TABLE bookings ADD COLUMN IF NOT EXISTS expires_at TIMESTAMP;
CREATE INDEX IF NOT EXISTS idx_bookings_expires_at ON bookings(expires_at);

-- Update booking status constraint to include 'hold' status
ALTER TABLE bookings DROP CONSTRAINT IF EXISTS bookings_status_check;
ALTER TABLE bookings ADD CONSTRAINT bookings_status_check 
    CHECK (status IN ('hold', 'confirmed', 'cancelled', 'completed', 'expired'));

-- Create function to clean up expired holds
CREATE OR REPLACE FUNCTION cleanup_expired_holds()
RETURNS void AS $$
BEGIN
    UPDATE bookings 
    SET status = 'expired', updated_at = NOW() 
    WHERE status = 'hold' AND expires_at < NOW();
END;
$$ LANGUAGE plpgsql;

-- Create a scheduled job to clean up expired holds (requires pg_cron extension)
-- This is optional and requires superuser privileges
-- SELECT cron.schedule('cleanup-expired-holds', '*/5 * * * *', 'SELECT cleanup_expired_holds();');
