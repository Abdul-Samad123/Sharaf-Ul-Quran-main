-- Migration: Add recording_consent to payment_intents table
-- This allows recording consent to be captured during payment flow

-- Add recording_consent column to payment_intents
DO $$ 
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'payment_intents' 
        AND column_name = 'recording_consent'
    ) THEN
        ALTER TABLE payment_intents 
        ADD COLUMN recording_consent BOOLEAN DEFAULT false;
        
        RAISE NOTICE 'Added recording_consent column to payment_intents table';
    ELSE
        RAISE NOTICE 'recording_consent column already exists in payment_intents table';
    END IF;
END $$;

-- Add comment
COMMENT ON COLUMN payment_intents.recording_consent IS 'Whether the user consented to recording this session during payment';

