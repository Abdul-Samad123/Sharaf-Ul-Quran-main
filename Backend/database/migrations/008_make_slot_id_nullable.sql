-- Migration: Make slot_id nullable in calendar_bookings table
-- This allows bookings to be created even if the availability slot is not found
-- Run this migration if slot_id is still NOT NULL

-- Check if column exists and make it nullable
DO $$ 
BEGIN
    -- Check if slot_id column exists and is NOT NULL
    IF EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'calendar_bookings' 
        AND column_name = 'slot_id'
        AND is_nullable = 'NO'
    ) THEN
        -- Drop foreign key constraint if it exists
        ALTER TABLE calendar_bookings 
        DROP CONSTRAINT IF EXISTS calendar_bookings_slot_id_fkey;
        
        -- Make slot_id nullable
        ALTER TABLE calendar_bookings 
        ALTER COLUMN slot_id DROP NOT NULL;
        
        RAISE NOTICE 'Made slot_id column nullable in calendar_bookings table';
    ELSE
        RAISE NOTICE 'slot_id column is already nullable or does not exist';
    END IF;
END $$;

-- Add comment to document the column
COMMENT ON COLUMN calendar_bookings.slot_id IS 'Optional reference to availability slot. May be NULL for bookings created via payment when slot is not found.';


