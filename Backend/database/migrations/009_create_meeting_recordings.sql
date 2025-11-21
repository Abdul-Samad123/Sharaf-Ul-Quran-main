-- Migration: Create meeting_recordings table for Fireflies.ai recording integration
-- This table stores recording metadata and links for Google Meet sessions

-- Create meeting_recordings table
CREATE TABLE IF NOT EXISTS meeting_recordings (
    id SERIAL PRIMARY KEY,
    booking_id INTEGER NOT NULL REFERENCES calendar_bookings(id) ON DELETE CASCADE,
    qari_id INTEGER NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,
    student_id INTEGER NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,
    
    -- Fireflies identifiers
    fireflies_meeting_id VARCHAR(255) UNIQUE,
    fireflies_transcript_id VARCHAR(255),
    
    -- Recording status
    recording_status VARCHAR(50) DEFAULT 'pending' 
        CHECK (recording_status IN ('pending', 'scheduled', 'recording', 'processing', 'completed', 'failed', 'cancelled')),
    
    -- Timing information
    scheduled_start_time TIMESTAMP,
    actual_start_time TIMESTAMP,
    actual_end_time TIMESTAMP,
    recording_duration INTEGER, -- in seconds
    
    -- Recording URLs (from Fireflies)
    recording_url TEXT, -- Video/audio recording URL
    recording_url_expires_at TIMESTAMP, -- URL expiration
    transcript_url TEXT, -- Transcript page URL
    transcript_url_expires_at TIMESTAMP,
    audio_url TEXT, -- Audio-only URL (if available)
    audio_url_expires_at TIMESTAMP,
    
    -- Metadata
    file_size BIGINT, -- in bytes
    file_format VARCHAR(20), -- 'mp4', 'webm', etc.
    thumbnail_url TEXT,
    
    -- Transcription data
    transcript_text TEXT, -- Full transcript (optional, can fetch on-demand)
    summary TEXT, -- Meeting summary from Fireflies AI
    action_items TEXT, -- JSON array of action items
    keywords TEXT, -- JSON array of keywords
    
    -- Consent and privacy
    consent_given BOOLEAN DEFAULT false,
    consent_given_at TIMESTAMP,
    consent_given_by INTEGER REFERENCES users(user_id), -- Who gave consent
    
    -- Access control
    access_level VARCHAR(50) DEFAULT 'private' 
        CHECK (access_level IN ('private', 'qari_student', 'public')),
    
    -- Error handling
    error_message TEXT,
    retry_count INTEGER DEFAULT 0,
    last_retry_at TIMESTAMP,
    
    -- Timestamps
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    deleted_at TIMESTAMP, -- soft delete
    
    -- Constraints
    CONSTRAINT unique_booking_recording UNIQUE (booking_id)
);

-- Indexes for performance
CREATE INDEX IF NOT EXISTS idx_meeting_recordings_booking_id ON meeting_recordings(booking_id);
CREATE INDEX IF NOT EXISTS idx_meeting_recordings_qari_id ON meeting_recordings(qari_id);
CREATE INDEX IF NOT EXISTS idx_meeting_recordings_student_id ON meeting_recordings(student_id);
CREATE INDEX IF NOT EXISTS idx_meeting_recordings_status ON meeting_recordings(recording_status);
CREATE INDEX IF NOT EXISTS idx_meeting_recordings_fireflies_id ON meeting_recordings(fireflies_meeting_id);
CREATE INDEX IF NOT EXISTS idx_meeting_recordings_created_at ON meeting_recordings(created_at);

-- Trigger for updated_at
CREATE OR REPLACE FUNCTION update_meeting_recordings_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = CURRENT_TIMESTAMP;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS update_meeting_recordings_updated_at ON meeting_recordings;
CREATE TRIGGER update_meeting_recordings_updated_at
    BEFORE UPDATE ON meeting_recordings
    FOR EACH ROW
    EXECUTE FUNCTION update_meeting_recordings_updated_at();

-- Add recording_consent columns to calendar_bookings table
DO $$ 
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'calendar_bookings' 
        AND column_name = 'recording_consent'
    ) THEN
        ALTER TABLE calendar_bookings 
        ADD COLUMN recording_consent BOOLEAN DEFAULT false;
        
        RAISE NOTICE 'Added recording_consent column to calendar_bookings table';
    ELSE
        RAISE NOTICE 'recording_consent column already exists in calendar_bookings table';
    END IF;
END $$;

DO $$ 
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'calendar_bookings' 
        AND column_name = 'recording_consent_given_at'
    ) THEN
        ALTER TABLE calendar_bookings 
        ADD COLUMN recording_consent_given_at TIMESTAMP;
        
        RAISE NOTICE 'Added recording_consent_given_at column to calendar_bookings table';
    ELSE
        RAISE NOTICE 'recording_consent_given_at column already exists in calendar_bookings table';
    END IF;
END $$;

-- Add comments to document the columns
COMMENT ON TABLE meeting_recordings IS 'Stores Fireflies.ai recording metadata and links for Google Meet sessions';
COMMENT ON COLUMN meeting_recordings.fireflies_meeting_id IS 'Unique identifier from Fireflies.ai for the meeting';
COMMENT ON COLUMN meeting_recordings.recording_status IS 'Current status of the recording process';
COMMENT ON COLUMN calendar_bookings.recording_consent IS 'Whether the user consented to recording this session';

