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

async function updateWithdrawalTablesForStripe() {
    try {
        console.log('🔧 Updating withdrawal tables for Stripe Connect...\n');

        // Add Stripe columns to qari_payment_methods
        console.log('1️⃣ Adding Stripe columns to qari_payment_methods...');
        await pool.query(`
            ALTER TABLE qari_payment_methods 
            ADD COLUMN IF NOT EXISTS stripe_account_id VARCHAR(255),
            ADD COLUMN IF NOT EXISTS stripe_account_status VARCHAR(50) DEFAULT 'pending';
        `);
        console.log('   ✅ Columns added\n');

        // Add Stripe payout ID to qari_withdrawals
        console.log('2️⃣ Adding stripe_payout_id to qari_withdrawals...');
        await pool.query(`
            ALTER TABLE qari_withdrawals 
            ADD COLUMN IF NOT EXISTS stripe_payout_id VARCHAR(255);
        `);
        console.log('   ✅ Column added\n');

        // Create indexes
        console.log('3️⃣ Creating indexes...');
        await pool.query(`
            CREATE INDEX IF NOT EXISTS idx_qari_payment_methods_stripe_account 
            ON qari_payment_methods(stripe_account_id);
            
            CREATE INDEX IF NOT EXISTS idx_qari_withdrawals_stripe_payout 
            ON qari_withdrawals(stripe_payout_id);
        `);
        console.log('   ✅ Indexes created\n');

        console.log('✅ Database updated for Stripe Connect!\n');

        // Verify columns exist
        const columnsResult = await pool.query(`
            SELECT column_name, data_type 
            FROM information_schema.columns 
            WHERE table_name = 'qari_payment_methods' 
            AND column_name IN ('stripe_account_id', 'stripe_account_status')
            ORDER BY column_name
        `);

        console.log('📋 Verified columns in qari_payment_methods:');
        columnsResult.rows.forEach(row => {
            console.log(`   ✅ ${row.column_name} (${row.data_type})`);
        });

    } catch (error) {
        console.error('❌ Error:', error);
        throw error;
    } finally {
        await pool.end();
    }
}

updateWithdrawalTablesForStripe()
    .then(() => {
        console.log('\n🎉 Done!');
        process.exit(0);
    })
    .catch((error) => {
        console.error('\n💥 Fatal error:', error);
        process.exit(1);
    });
