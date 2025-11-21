-- Migration: Fix booking constraints for production-grade system
-- This migration addresses the unique constraint issue and improves the booking system

-- Drop the problematic unique constraint on slot_id
-- This constraint prevents multiple bookings for the same slot, but we want to allow
-- multiple students to book the same slot (up to capacity) and handle expired holds properly
ALTER TABLE calendar_bookings DROP CONSTRAINT IF EXISTS unique_slot_booking;

-- Create a better constraint that prevents duplicate active bookings per student per slot
-- This allows multiple students to book the same slot but prevents the same student 
-- from booking the same slot multiple times
CREATE UNIQUE INDEX IF NOT EXISTS unique_active_student_slot_booking 
ON calendar_bookings (qari_id, student_id, booking_date, start_time, end_time) 
WHERE status IN ('hold', 'confirmed');

-- Add a partial index for better performance on active bookings
CREATE INDEX IF NOT EXISTS idx_calendar_bookings_active_status 
ON calendar_bookings (qari_id, booking_date, start_time, end_time, status) 
WHERE status IN ('hold', 'confirmed');

-- Create a function to automatically clean up expired holds
CREATE OR REPLACE FUNCTION auto_cleanup_expired_holds()
RETURNS TRIGGER AS $$
BEGIN
    -- Clean up expired holds before any insert/update
    DELETE FROM calendar_bookings 
    WHERE status = 'hold' AND expires_at < NOW();
    
    DELETE FROM bookings 
    WHERE status = 'hold' AND expires_at < NOW();
    
    RETURN COALESCE(NEW, OLD);
END;
$$ LANGUAGE plpgsql;

-- Create triggers to automatically clean up expired holds
DROP TRIGGER IF EXISTS trigger_cleanup_expired_holds_before_insert ON calendar_bookings;
CREATE TRIGGER trigger_cleanup_expired_holds_before_insert
    BEFORE INSERT ON calendar_bookings
    FOR EACH STATEMENT
    EXECUTE FUNCTION auto_cleanup_expired_holds();

DROP TRIGGER IF EXISTS trigger_cleanup_expired_holds_before_update ON calendar_bookings;
CREATE TRIGGER trigger_cleanup_expired_holds_before_update
    BEFORE UPDATE ON calendar_bookings
    FOR EACH STATEMENT
    EXECUTE FUNCTION auto_cleanup_expired_holds();

-- Add comments to document the new system
COMMENT ON INDEX unique_active_student_slot_booking IS 
'Prevents duplicate active bookings per student per slot while allowing multiple students to book the same slot';

COMMENT ON FUNCTION auto_cleanup_expired_holds IS 
'Automatically cleans up expired holds before database operations to prevent constraint violations';

-- Clean up any existing expired holds
DELETE FROM calendar_bookings WHERE status = 'hold' AND expires_at < NOW();
DELETE FROM bookings WHERE status = 'hold' AND expires_at < NOW();

-- Add a check constraint to ensure expires_at is set for hold status
ALTER TABLE calendar_bookings 
ADD CONSTRAINT check_hold_expires_at 
CHECK (status != 'hold' OR expires_at IS NOT NULL);

ALTER TABLE bookings 
ADD CONSTRAINT check_hold_expires_at 
CHECK (status != 'hold' OR expires_at IS NOT NULL);
