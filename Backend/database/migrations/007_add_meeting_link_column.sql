-- Migration: Add meeting_link column to calendar_bookings table
-- This column stores Google Meet links for direct bookings

-- Check if column exists and add it if it doesn't
DO $$ 
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'calendar_bookings' 
        AND column_name = 'meeting_link'
    ) THEN
        ALTER TABLE calendar_bookings 
        ADD COLUMN meeting_link VARCHAR(500);
        
        RAISE NOTICE 'Added meeting_link column to calendar_bookings table';
    ELSE
        RAISE NOTICE 'meeting_link column already exists in calendar_bookings table';
    END IF;
END $$;

-- Add index for faster lookups (optional but recommended)
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_indexes 
        WHERE tablename = 'calendar_bookings' 
        AND indexname = 'idx_calendar_bookings_meeting_link'
    ) THEN
        CREATE INDEX idx_calendar_bookings_meeting_link 
        ON calendar_bookings(meeting_link) 
        WHERE meeting_link IS NOT NULL;
        
        RAISE NOTICE 'Added index on meeting_link column';
    ELSE
        RAISE NOTICE 'Index on meeting_link column already exists';
    END IF;
END $$;

-- Add comment to document the column
COMMENT ON COLUMN calendar_bookings.meeting_link IS 'Google Meet link for the booking session';

