-- Migration: Relax slot_id constraint on calendar_bookings to support holds without strict FK

-- Drop foreign key constraint if it exists (name may vary across DBs)
ALTER TABLE IF EXISTS calendar_bookings DROP CONSTRAINT IF EXISTS calendar_bookings_slot_id_fkey;

-- Make slot_id nullable to avoid insertion failures when availability source differs
ALTER TABLE IF EXISTS calendar_bookings ALTER COLUMN slot_id DROP NOT NULL;

-- Optional: add a comment to document rationale
COMMENT ON COLUMN calendar_bookings.slot_id IS 'Optional reference to availability slot. May be NULL for holds or legacy data.';


