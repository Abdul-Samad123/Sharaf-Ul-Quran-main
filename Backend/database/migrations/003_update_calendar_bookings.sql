-- Migration: Update calendar_bookings table to support temporary holds and Calendly integration
-- Run this after the basic calendar setup

-- Add missing columns to calendar_bookings table
ALTER TABLE calendar_bookings 
ADD COLUMN IF NOT EXISTS expires_at TIMESTAMP,
ADD COLUMN IF NOT EXISTS calendly_event_uri VARCHAR(500);

-- Update the status constraint to include 'hold' and 'expired' statuses
ALTER TABLE calendar_bookings DROP CONSTRAINT IF EXISTS calendar_bookings_status_check;
ALTER TABLE calendar_bookings ADD CONSTRAINT calendar_bookings_status_check 
    CHECK (status IN ('hold', 'confirmed', 'cancelled', 'completed', 'expired'));

-- Create indexes for the new columns
CREATE INDEX IF NOT EXISTS idx_calendar_bookings_expires_at ON calendar_bookings(expires_at);
CREATE INDEX IF NOT EXISTS idx_calendar_bookings_calendly_event_uri ON calendar_bookings(calendly_event_uri);

-- Create function to clean up expired holds
CREATE OR REPLACE FUNCTION cleanup_expired_holds()
RETURNS void AS $$
BEGIN
    UPDATE calendar_bookings 
    SET status = 'expired', updated_at = NOW() 
    WHERE status = 'hold' AND expires_at < NOW();
END;
$$ LANGUAGE plpgsql;
