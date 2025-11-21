import express from 'express';
import {
    getStudentHoursSpent,
    getStudentPerformance,
    getLeaderboard,
    logStudentSession,
    updateStudentSession
} from '../controllers/studentAnalyticsController.js';
import { authenticateToken } from '../middlewares/authMiddleware.js';

const router = express.Router();

// All routes require authentication
router.get('/hours-spent/:studentId', authenticateToken, getStudentHoursSpent);
router.get('/performance/:studentId', authenticateToken, getStudentPerformance);
router.get('/leaderboard', authenticateToken, getLeaderboard);
router.post('/session', authenticateToken, logStudentSession);
router.put('/session/:sessionId', authenticateToken, updateStudentSession);

export default router;
