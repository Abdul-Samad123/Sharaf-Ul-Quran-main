-- Migration: Create qari_payment_methods and qari_withdrawals tables
-- These tables are needed for the Qari Earnings functionality

-- Create function for updating updated_at timestamp if it doesn't exist
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = CURRENT_TIMESTAMP;
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Create qari_payment_methods table
CREATE TABLE IF NOT EXISTS qari_payment_methods (
    id SERIAL PRIMARY KEY,
    qari_id INTEGER NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,
    card_last_4 VARCHAR(4) NOT NULL,
    card_type VARCHAR(20) DEFAULT 'card',
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Create index for qari_payment_methods
CREATE INDEX IF NOT EXISTS idx_qari_payment_methods_qari_id ON qari_payment_methods(qari_id);
CREATE INDEX IF NOT EXISTS idx_qari_payment_methods_is_active ON qari_payment_methods(is_active);

-- Create qari_withdrawals table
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
