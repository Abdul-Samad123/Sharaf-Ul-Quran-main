-- Migration: Create tables for Qari earnings, payment methods, and withdrawals
-- Run this to support Qari earnings tracking and withdrawal functionality

-- Create qari_payment_methods table to store payment card information
CREATE TABLE IF NOT EXISTS qari_payment_methods (
    id SERIAL PRIMARY KEY,
    qari_id INTEGER NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,
    card_last_4 VARCHAR(4) NOT NULL,
    card_type VARCHAR(20) DEFAULT 'card',
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(qari_id, is_active) -- Only one active payment method per qari
);

-- Create indexes for qari_payment_methods
CREATE INDEX IF NOT EXISTS idx_qari_payment_methods_qari_id ON qari_payment_methods(qari_id);
CREATE INDEX IF NOT EXISTS idx_qari_payment_methods_is_active ON qari_payment_methods(is_active);

-- Create qari_withdrawals table to track withdrawal requests
CREATE TABLE IF NOT EXISTS qari_withdrawals (
    id SERIAL PRIMARY KEY,
    qari_id INTEGER NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,
    amount DECIMAL(10, 2) NOT NULL,
    currency VARCHAR(3) DEFAULT 'USD',
    payment_method_id INTEGER REFERENCES qari_payment_methods(id) ON DELETE SET NULL,
    status VARCHAR(20) DEFAULT 'pending' CHECK (status IN ('pending', 'completed', 'failed', 'cancelled')),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Create indexes for qari_withdrawals
CREATE INDEX IF NOT EXISTS idx_qari_withdrawals_qari_id ON qari_withdrawals(qari_id);
CREATE INDEX IF NOT EXISTS idx_qari_withdrawals_status ON qari_withdrawals(status);
CREATE INDEX IF NOT EXISTS idx_qari_withdrawals_created_at ON qari_withdrawals(created_at);

-- Create triggers for updated_at columns
DROP TRIGGER IF EXISTS update_qari_payment_methods_updated_at ON qari_payment_methods;
CREATE TRIGGER update_qari_payment_methods_updated_at
    BEFORE UPDATE ON qari_payment_methods
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_qari_withdrawals_updated_at ON qari_withdrawals;
CREATE TRIGGER update_qari_withdrawals_updated_at
    BEFORE UPDATE ON qari_withdrawals
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();
