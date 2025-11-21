-- Migration: Unified Booking System for Conflict-Free Scheduling
-- This migration ensures both calendar_bookings and bookings tables work together
-- to provide conflict-free scheduling across Calendly and internal bookings

-- Ensure calendar_bookings table has all required columns
ALTER TABLE calendar_bookings 
ADD COLUMN IF NOT EXISTS expires_at TIMESTAMP,
ADD COLUMN IF NOT EXISTS calendly_event_uri VARCHAR(500);

-- Ensure bookings table has all required columns for compatibility
ALTER TABLE bookings 
ADD COLUMN IF NOT EXISTS expires_at TIMESTAMP,
ADD COLUMN IF NOT EXISTS calendly_event_uri VARCHAR(500);

-- Update status constraints for both tables
ALTER TABLE calendar_bookings DROP CONSTRAINT IF EXISTS calendar_bookings_status_check;
ALTER TABLE calendar_bookings ADD CONSTRAINT calendar_bookings_status_check 
    CHECK (status IN ('hold', 'confirmed', 'cancelled', 'completed', 'expired'));

ALTER TABLE bookings DROP CONSTRAINT IF EXISTS bookings_status_check;
ALTER TABLE bookings ADD CONSTRAINT bookings_status_check 
    CHECK (status IN ('hold', 'confirmed', 'cancelled', 'completed', 'expired'));

-- Create indexes for better performance on unified queries
CREATE INDEX IF NOT EXISTS idx_calendar_bookings_unified_lookup 
    ON calendar_bookings(qari_id, booking_date, start_time, end_time, status);

CREATE INDEX IF NOT EXISTS idx_bookings_unified_lookup 
    ON bookings(qari_id, slot_date, start_time, end_time, status);

CREATE INDEX IF NOT EXISTS idx_calendar_bookings_expires_at 
    ON calendar_bookings(expires_at);

CREATE INDEX IF NOT EXISTS idx_bookings_expires_at 
    ON bookings(expires_at);

-- Create or replace function to clean up expired holds in both tables
CREATE OR REPLACE FUNCTION cleanup_expired_holds_unified()
RETURNS void AS $$
BEGIN
    -- Clean up calendar_bookings
    UPDATE calendar_bookings 
    SET status = 'expired', updated_at = NOW() 
    WHERE status = 'hold' AND expires_at < NOW();
    
    -- Clean up legacy bookings table
    UPDATE bookings 
    SET status = 'expired', updated_at = NOW() 
    WHERE status = 'hold' AND expires_at < NOW();
    
    RAISE NOTICE 'Cleaned up expired holds in both booking tables';
END;
$$ LANGUAGE plpgsql;

-- Create a view for unified booking counts (optional, for easier querying)
CREATE OR REPLACE VIEW unified_booking_counts AS
SELECT 
    qari_id, 
    booking_date, 
    start_time, 
    end_time,
    COUNT(*) AS total_booked_count,
    COUNT(CASE WHEN status = 'confirmed' THEN 1 END) AS confirmed_count,
    COUNT(CASE WHEN status = 'hold' THEN 1 END) AS hold_count
FROM (
    -- Internal app bookings
    SELECT qari_id, booking_date, start_time, end_time, status
    FROM calendar_bookings 
    WHERE status IN ('confirmed', 'hold')
    
    UNION ALL
    
    -- Calendly webhook bookings (legacy table)
    SELECT qari_id, slot_date AS booking_date, start_time, end_time, status
    FROM bookings 
    WHERE status IN ('confirmed', 'hold')
) all_bookings
GROUP BY qari_id, booking_date, start_time, end_time;

-- Add comment explaining the unified system
COMMENT ON VIEW unified_booking_counts IS 
'Unified view combining bookings from both calendar_bookings (internal app) and bookings (Calendly webhooks) tables for conflict-free scheduling';

-- Create function to check slot availability across both tables
CREATE OR REPLACE FUNCTION check_slot_availability(
    p_qari_id INTEGER,
    p_slot_date DATE,
    p_start_time TIME,
    p_end_time TIME,
    p_capacity INTEGER DEFAULT 1
)
RETURNS TABLE(
    is_available BOOLEAN,
    current_bookings INTEGER,
    available_spots INTEGER
) AS $$
DECLARE
    booking_count INTEGER;
BEGIN
    -- Count bookings from both tables
    SELECT COUNT(*) INTO booking_count
    FROM (
        SELECT 1 FROM calendar_bookings
        WHERE qari_id = p_qari_id 
          AND booking_date = p_slot_date 
          AND start_time = p_start_time 
          AND end_time = p_end_time 
          AND status IN ('confirmed', 'hold')
        
        UNION ALL
        
        SELECT 1 FROM bookings
        WHERE qari_id = p_qari_id 
          AND slot_date = p_slot_date 
          AND start_time = p_start_time 
          AND end_time = p_end_time 
          AND status IN ('confirmed', 'hold')
    ) all_bookings;
    
    RETURN QUERY SELECT 
        (booking_count < p_capacity) AS is_available,
        booking_count AS current_bookings,
        (p_capacity - booking_count) AS available_spots;
END;
$$ LANGUAGE plpgsql;

-- Add comment explaining the availability function
COMMENT ON FUNCTION check_slot_availability IS 
'Function to check slot availability across both booking tables for conflict-free scheduling';
