import pool from '../config/db.js';
import Stripe from 'stripe';

// Initialize Stripe
const stripe = process.env.STRIPE_SECRET_KEY ? new Stripe(process.env.STRIPE_SECRET_KEY, {
    apiVersion: '2024-12-18.acacia'
}) : null;

// Get earnings statistics for a Qari
export const getEarningsStats = async (req, res) => {
    try {
        const qariId = req.user.userId;
        console.log('📊 Fetching earnings stats for Qari ID:', qariId);

        // Get total students (unique students who booked with this qari)
        const studentsResult = await pool.query(
            `SELECT COUNT(DISTINCT student_id) as total_students FROM bookings WHERE qari_id = $1 AND status IN ('confirmed', 'completed')`,
            [qariId]
        );
        console.log('   Total Students:', studentsResult.rows[0].total_students);

        // Get total appointments
        const appointmentsResult = await pool.query(
            `SELECT COUNT(*) as total_appointments FROM bookings WHERE qari_id = $1 AND status IN ('confirmed', 'completed')`,
            [qariId]
        );
        console.log('   Total Appointments:', appointmentsResult.rows[0].total_appointments);

        // Get total earnings from payments table
        // Join with bookings to get qari_id
        const earningsResult = await pool.query(
            `SELECT COALESCE(SUM(p.amount), 0) as total_earnings 
             FROM payments p
             JOIN bookings b ON p.booking_id = b.booking_id
             WHERE b.qari_id = $1 AND p.status = 'confirmed'`,
            [qariId]
        );
        console.log('   Total Earnings:', earningsResult.rows[0].total_earnings);

        // Get total withdrawals (if table exists)
        let totalWithdrawals = 0;
        try {
            const withdrawalsResult = await pool.query(
                `SELECT COALESCE(SUM(amount), 0) as total_withdrawals FROM qari_withdrawals WHERE qari_id = $1 AND status = 'completed'`,
                [qariId]
            );
            totalWithdrawals = parseFloat(withdrawalsResult.rows[0].total_withdrawals);
            console.log('   Total Withdrawals:', totalWithdrawals);
        } catch (error) {
            console.log('   Total Withdrawals: 0 (table does not exist yet)');
        }

        // Payments table stores amount in dollars, not cents
        const totalEarnings = parseFloat(earningsResult.rows[0].total_earnings);
        const availableBalance = totalEarnings - totalWithdrawals;

        console.log('   Calculated Total Earnings (USD):', totalEarnings.toFixed(2));
        console.log('   Calculated Available Balance (USD):', availableBalance.toFixed(2));

        const responseData = {
            success: true,
            data: {
                totalStudents: parseInt(studentsResult.rows[0].total_students),
                totalAppointments: parseInt(appointmentsResult.rows[0].total_appointments),
                totalEarnings: totalEarnings.toFixed(2),
                totalWithdrawals: totalWithdrawals.toFixed(2),
                availableBalance: availableBalance.toFixed(2)
            }
        };

        console.log('   Response:', JSON.stringify(responseData, null, 2));
        res.json(responseData);
    } catch (error) {
        console.error('❌ Error fetching earnings stats:', error);
        res.status(500).json({ success: false, message: 'Failed to fetch earnings statistics', error: error.message });
    }
};

// Get active payment method for a Qari
export const getPaymentMethod = async (req, res) => {
    try {
        const qariId = req.user.userId;

        // Check if Qari has Stripe Connect account
        const stripeAccountResult = await pool.query(
            `SELECT stripe_account_id, stripe_account_status FROM qari_payment_methods WHERE qari_id = $1 AND is_active = true ORDER BY created_at DESC LIMIT 1`,
            [qariId]
        );

        if (stripeAccountResult.rows.length === 0) {
            return res.json({ success: true, data: null });
        }

        const account = stripeAccountResult.rows[0];

        // If they have a Stripe account, get details from Stripe
        if (account.stripe_account_id && stripe) {
            try {
                const stripeAccount = await stripe.accounts.retrieve(account.stripe_account_id);
                return res.json({
                    success: true,
                    data: {
                        ...account,
                        stripe_details: {
                            charges_enabled: stripeAccount.charges_enabled,
                            payouts_enabled: stripeAccount.payouts_enabled,
                            details_submitted: stripeAccount.details_submitted
                        }
                    }
                });
            } catch (error) {
                console.error('Error fetching Stripe account:', error);
            }
        }

        res.json({ success: true, data: account });
    } catch (error) {
        console.error('Error fetching payment method:', error);
        res.status(500).json({ success: false, message: 'Failed to fetch payment method' });
    }
};

// Create or update Stripe Connect account for Qari
export const updatePaymentMethod = async (req, res) => {
    try {
        const qariId = req.user.userId;
        const { email, country = 'US' } = req.body;

        if (!stripe) {
            return res.status(503).json({ success: false, message: 'Stripe is not configured' });
        }

        console.log('💳 Creating Stripe Connect account for Qari:', qariId);

        // Get user details
        const userResult = await pool.query(
            `SELECT email, full_name FROM users WHERE user_id = $1`,
            [qariId]
        );

        if (userResult.rows.length === 0) {
            return res.status(404).json({ success: false, message: 'User not found' });
        }

        const user = userResult.rows[0];
        const userEmail = email || user.email;

        // Create Stripe Connect Express account
        const account = await stripe.accounts.create({
            type: 'express',
            country: country,
            email: userEmail,
            capabilities: {
                transfers: { requested: true },
            },
            business_type: 'individual',
        });

        console.log('   ✅ Stripe account created:', account.id);

        // Create account link for onboarding
        const accountLink = await stripe.accountLinks.create({
            account: account.id,
            refresh_url: `${process.env.FRONTEND_URL}/earnings?refresh=true`,
            return_url: `${process.env.FRONTEND_URL}/earnings?success=true`,
            type: 'account_onboarding',
        });

        console.log('   ✅ Onboarding link created');

        // Save to database
        const client = await pool.query('BEGIN');
        try {
            await pool.query(`UPDATE qari_payment_methods SET is_active = false WHERE qari_id = $1`, [qariId]);
            const result = await pool.query(
                `INSERT INTO qari_payment_methods (qari_id, stripe_account_id, stripe_account_status, card_type, is_active) 
                 VALUES ($1, $2, 'pending', 'stripe_connect', true) 
                 RETURNING id, stripe_account_id, stripe_account_status, created_at`,
                [qariId, account.id]
            );
            await pool.query('COMMIT');

            res.json({
                success: true,
                message: 'Stripe Connect account created. Please complete onboarding.',
                data: result.rows[0],
                onboarding_url: accountLink.url
            });
        } catch (error) {
            await pool.query('ROLLBACK');
            throw error;
        }
    } catch (error) {
        console.error('❌ Error creating Stripe Connect account:', error);
        res.status(500).json({ success: false, message: 'Failed to create payment method', error: error.message });
    }
};

// Get withdrawal history for a Qari
export const getWithdrawals = async (req, res) => {
    try {
        const qariId = req.user.userId;
        const page = parseInt(req.query.page) || 1;
        const limit = parseInt(req.query.limit) || 10;
        const offset = (page - 1) * limit;
        const result = await pool.query(
            `SELECT w.id, w.amount, w.currency, w.status, w.stripe_payout_id, w.created_at, pm.stripe_account_id
             FROM qari_withdrawals w 
             LEFT JOIN qari_payment_methods pm ON w.payment_method_id = pm.id 
             WHERE w.qari_id = $1 
             ORDER BY w.created_at DESC 
             LIMIT $2 OFFSET $3`,
            [qariId, limit, offset]
        );
        const countResult = await pool.query(`SELECT COUNT(*) as total FROM qari_withdrawals WHERE qari_id = $1`, [qariId]);
        res.json({
            success: true,
            data: {
                withdrawals: result.rows,
                pagination: {
                    page,
                    limit,
                    total: parseInt(countResult.rows[0].total),
                    totalPages: Math.ceil(countResult.rows[0].total / limit)
                }
            }
        });
    } catch (error) {
        console.error('Error fetching withdrawals:', error);
        res.status(500).json({ success: false, message: 'Failed to fetch withdrawal history' });
    }
};

// Create a withdrawal request with Stripe Payout
export const createWithdrawal = async (req, res) => {
    try {
        const qariId = req.user.userId;
        const { amount } = req.body;

        console.log('💰 Withdrawal request received');
        console.log('   Qari ID:', qariId);
        console.log('   Amount:', amount);

        if (!stripe) {
            return res.status(503).json({ success: false, message: 'Stripe is not configured' });
        }

        if (!amount || amount <= 0) {
            console.log('   ❌ Invalid amount');
            return res.status(400).json({ success: false, message: 'Invalid withdrawal amount' });
        }

        // Check available balance
        console.log('   Checking available balance...');
        const earningsResult = await pool.query(
            `SELECT COALESCE(SUM(p.amount), 0) as total_earnings 
             FROM payments p
             JOIN bookings b ON p.booking_id = b.booking_id
             WHERE b.qari_id = $1 AND p.status = 'confirmed'`,
            [qariId]
        );

        let totalWithdrawals = 0;
        try {
            const withdrawalsResult = await pool.query(
                `SELECT COALESCE(SUM(amount), 0) as total_withdrawals 
                 FROM qari_withdrawals 
                 WHERE qari_id = $1 AND status IN ('completed', 'pending')`,
                [qariId]
            );
            totalWithdrawals = parseFloat(withdrawalsResult.rows[0].total_withdrawals);
        } catch (error) {
            console.log('   No withdrawals yet');
        }

        const totalEarnings = parseFloat(earningsResult.rows[0].total_earnings);
        const availableBalance = totalEarnings - totalWithdrawals;

        console.log('   Total Earnings:', totalEarnings);
        console.log('   Total Withdrawals:', totalWithdrawals);
        console.log('   Available Balance:', availableBalance);
        console.log('   Requested Amount:', amount);

        if (amount > availableBalance) {
            console.log('   ❌ Insufficient balance');
            return res.status(400).json({
                success: false,
                message: `Insufficient balance. Available: $${availableBalance.toFixed(2)}, Requested: $${amount.toFixed(2)}`
            });
        }

        // Get Stripe Connect account
        console.log('   Checking Stripe Connect account...');
        const paymentMethodResult = await pool.query(
            `SELECT id, stripe_account_id, stripe_account_status FROM qari_payment_methods 
             WHERE qari_id = $1 AND is_active = true ORDER BY created_at DESC LIMIT 1`,
            [qariId]
        );

        if (paymentMethodResult.rows.length === 0) {
            console.log('   ❌ No payment method found');
            return res.status(400).json({ success: false, message: 'No payment method found. Please set up Stripe Connect first.' });
        }

        const paymentMethod = paymentMethodResult.rows[0];

        if (!paymentMethod.stripe_account_id) {
            return res.status(400).json({ success: false, message: 'Stripe account not set up. Please complete onboarding.' });
        }

        console.log('   ✅ Stripe account found:', paymentMethod.stripe_account_id);

        // Create Stripe Transfer (payout to connected account)
        console.log('   Creating Stripe transfer...');
        const transfer = await stripe.transfers.create({
            amount: Math.round(amount * 100), // Convert to cents
            currency: 'usd',
            destination: paymentMethod.stripe_account_id,
            description: `Withdrawal for Qari ID ${qariId}`,
        });

        console.log('   ✅ Stripe transfer created:', transfer.id);

        // Create withdrawal record
        console.log('   Creating withdrawal record...');
        const result = await pool.query(
            `INSERT INTO qari_withdrawals (qari_id, amount, currency, payment_method_id, status, stripe_payout_id) 
             VALUES ($1, $2, 'USD', $3, 'completed', $4) 
             RETURNING id, amount, currency, status, stripe_payout_id, created_at`,
            [qariId, amount, paymentMethod.id, transfer.id]
        );

        console.log('   ✅ Withdrawal created:', result.rows[0]);

        res.json({
            success: true,
            message: 'Withdrawal processed successfully via Stripe!',
            data: {
                ...result.rows[0],
                stripe_transfer_id: transfer.id
            }
        });
    } catch (error) {
        console.error('❌ Error creating withdrawal:', error);
        res.status(500).json({ success: false, message: 'Failed to process withdrawal', error: error.message });
    }
};
