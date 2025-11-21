-- Migration: Create payment_intents table for Stripe payment processing
-- Run this to support payment-triggered bookings

-- Create payment_intents table to track Stripe payments
CREATE TABLE IF NOT EXISTS payment_intents (
    id SERIAL PRIMARY KEY,
    booking_id INTEGER REFERENCES calendar_bookings(id) ON DELETE SET NULL,
    student_id INTEGER NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,
    qari_id INTEGER NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,
    amount INTEGER NOT NULL, -- Amount in cents (e.g., 5000 = $50.00)
    currency VARCHAR(3) DEFAULT 'USD',
    stripe_payment_intent_id VARCHAR(255) UNIQUE NOT NULL,
    status VARCHAR(50) DEFAULT 'pending' CHECK (status IN ('pending', 'succeeded', 'failed', 'canceled', 'processing')),
    slot_date DATE NOT NULL,
    start_time TIME NOT NULL,
    end_time TIME NOT NULL,
    metadata JSONB, -- Store additional payment metadata
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Create indexes for payment_intents table
CREATE INDEX IF NOT EXISTS idx_payment_intents_student_id ON payment_intents(student_id);
CREATE INDEX IF NOT EXISTS idx_payment_intents_qari_id ON payment_intents(qari_id);
CREATE INDEX IF NOT EXISTS idx_payment_intents_booking_id ON payment_intents(booking_id);
CREATE INDEX IF NOT EXISTS idx_payment_intents_stripe_payment_intent_id ON payment_intents(stripe_payment_intent_id);
CREATE INDEX IF NOT EXISTS idx_payment_intents_status ON payment_intents(status);
CREATE INDEX IF NOT EXISTS idx_payment_intents_slot_date ON payment_intents(slot_date);

-- Create trigger for payment_intents updated_at
DROP TRIGGER IF EXISTS update_payment_intents_updated_at ON payment_intents;
CREATE TRIGGER update_payment_intents_updated_at
    BEFORE UPDATE ON payment_intents
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

-- Add payment_intent_id column to calendar_bookings for linking
ALTER TABLE calendar_bookings ADD COLUMN IF NOT EXISTS payment_intent_id INTEGER REFERENCES payment_intents(id) ON DELETE SET NULL;
CREATE INDEX IF NOT EXISTS idx_calendar_bookings_payment_intent_id ON calendar_bookings(payment_intent_id);


