import express from 'express';
import { authenticateToken } from '../middlewares/authMiddleware.js';
import {
    getEarningsStats,
    getPaymentMethod,
    updatePaymentMethod,
    getWithdrawals,
    createWithdrawal
} from '../controllers/earningsController.js';

const router = express.Router();

// All routes require authentication
router.use(authenticateToken);

// GET /api/earnings/stats - Get earnings statistics
router.get('/stats', getEarningsStats);

// GET /api/earnings/payment-method - Get active payment method
router.get('/payment-method', getPaymentMethod);

// PUT /api/earnings/payment-method - Update payment method
router.put('/payment-method', updatePaymentMethod);

// GET /api/earnings/withdrawals - Get withdrawal history
router.get('/withdrawals', getWithdrawals);

// POST /api/earnings/withdraw - Create withdrawal request
router.post('/withdraw', createWithdrawal);

export default router;
