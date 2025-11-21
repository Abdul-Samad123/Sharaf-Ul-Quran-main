import pkg from 'pg';
const { Pool } = pkg;
import dotenv from 'dotenv';

dotenv.config();

// Use DATABASE_URL for Neon
const pool = new Pool({
    connectionString: process.env.DATABASE_URL,
    ssl: {
        rejectUnauthorized: false
    }
});

async function setupWithdrawalTables() {
    try {
        console.log('🔧 Setting up withdrawal tables in Neon database...\n');

        // Create update function if it doesn't exist
        console.log('1️⃣ Creating update_updated_at_column function...');
        await pool.query(`
            CREATE OR REPLACE FUNCTION update_updated_at_column()
            RETURNS TRIGGER AS $$
            BEGIN
                NEW.updated_at = CURRENT_TIMESTAMP;
                RETURN NEW;
            END;
            $$ language 'plpgsql';
        `);
        console.log('   ✅ Function created\n');

        // Create qari_payment_methods table
        console.log('2️⃣ Creating qari_payment_methods table...');
        await pool.query(`
            CREATE TABLE IF NOT EXISTS qari_payment_methods (
                id SERIAL PRIMARY KEY,
                qari_id INTEGER NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,
                card_last_4 VARCHAR(4) NOT NULL,
                card_type VARCHAR(20) DEFAULT 'card',
                is_active BOOLEAN DEFAULT true,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            );
        `);
        console.log('   ✅ Table created\n');

        // Create indexes
        console.log('3️⃣ Creating indexes for qari_payment_methods...');
        await pool.query(`
            CREATE INDEX IF NOT EXISTS idx_qari_payment_methods_qari_id ON qari_payment_methods(qari_id);
            CREATE INDEX IF NOT EXISTS idx_qari_payment_methods_is_active ON qari_payment_methods(is_active);
        `);
        console.log('   ✅ Indexes created\n');

        // Create qari_withdrawals table
        console.log('4️⃣ Creating qari_withdrawals table...');
        await pool.query(`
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
        `);
        console.log('   ✅ Table created\n');

        // Create indexes for qari_withdrawals
        console.log('5️⃣ Creating indexes for qari_withdrawals...');
        await pool.query(`
            CREATE INDEX IF NOT EXISTS idx_qari_withdrawals_qari_id ON qari_withdrawals(qari_id);
            CREATE INDEX IF NOT EXISTS idx_qari_withdrawals_status ON qari_withdrawals(status);
            CREATE INDEX IF NOT EXISTS idx_qari_withdrawals_created_at ON qari_withdrawals(created_at);
        `);
        console.log('   ✅ Indexes created\n');

        // Create triggers
        console.log('6️⃣ Creating triggers...');
        await pool.query(`
            DROP TRIGGER IF EXISTS update_qari_payment_methods_updated_at ON qari_payment_methods;
            CREATE TRIGGER update_qari_payment_methods_updated_at
                BEFORE UPDATE ON qari_payment_methods
                FOR EACH ROW
                EXECUTE FUNCTION update_updated_at_column();
        `);
        await pool.query(`
            DROP TRIGGER IF EXISTS update_qari_withdrawals_updated_at ON qari_withdrawals;
            CREATE TRIGGER update_qari_withdrawals_updated_at
                BEFORE UPDATE ON qari_withdrawals
                FOR EACH ROW
                EXECUTE FUNCTION update_updated_at_column();
        `);
        console.log('   ✅ Triggers created\n');

        console.log('✅ Withdrawal tables setup completed successfully!\n');

        // Verify tables exist
        const tablesResult = await pool.query(`
            SELECT table_name 
            FROM information_schema.tables 
            WHERE table_schema = 'public' 
            AND table_name IN ('qari_payment_methods', 'qari_withdrawals')
            ORDER BY table_name
        `);

        console.log('📋 Verified tables:');
        tablesResult.rows.forEach(row => {
            console.log(`   ✅ ${row.table_name}`);
        });

    } catch (error) {
        console.error('❌ Error:', error);
        throw error;
    } finally {
        await pool.end();
    }
}

setupWithdrawalTables()
    .then(() => {
        console.log('\n🎉 Done!');
        process.exit(0);
    })
    .catch((error) => {
        console.error('\n💥 Fatal error:', error);
        process.exit(1);
    });
