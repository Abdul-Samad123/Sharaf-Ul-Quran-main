/**
 * DEPRECATED: Calendly integration has been removed in favor of direct booking with Google Meet
 * This file is kept for reference but all routes are disabled
 * Use the direct booking endpoint in calendarRoutes.js instead
 */

import express from 'express'
// import pool from '../config/db.js'
// import { authenticateToken } from '../middlewares/authMiddleware.js'
// import { buildPrefilledCalendlyUrl, createSchedulingLinkViaApi, getCalendlyUserInfo, getCalendlyEventTypes, createCalendlyEvent, cancelCalendlyEvent, resolveCalendlyEventTypeUuid } from '../utils/calendly.js'

const router = express.Router()

// All Calendly routes are deprecated - return appropriate error messages
const deprecationMessage = {
  success: false,
  message: 'Calendly integration has been removed. Please use the direct booking system at /api/calendar/bookings/direct instead.'
}

// Handle preflight requests
router.options('*', (req, res) => {
  res.header('Access-Control-Allow-Origin', req.headers.origin || '*');
  res.header('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
  res.header('Access-Control-Allow-Headers', 'Content-Type, Authorization, Origin, X-Requested-With, Accept');
  res.header('Access-Control-Allow-Credentials', 'true');
  res.sendStatus(200);
});

// Deprecated Calendly routes - all return deprecation messages

router.post('/webhook', (req, res) => {
  res.status(410).json(deprecationMessage)
})

router.post('/schedule-link', (req, res) => {
  res.status(410).json(deprecationMessage)
})

router.get('/user-info', (req, res) => {
  res.status(410).json(deprecationMessage)
})

router.post('/create-event', (req, res) => {
  res.status(410).json(deprecationMessage)
})

router.post('/cancel-event', (req, res) => {
  res.status(410).json(deprecationMessage)
})

router.put('/qari-config', (req, res) => {
  res.status(410).json(deprecationMessage)
})

export default router

/* 
ORIGINAL CALENDLY IMPLEMENTATION REMOVED - REPLACED WITH DIRECT BOOKING

The following routes were removed:
- POST /webhook - Calendly webhook handler
- POST /schedule-link - Generate Calendly scheduling links
- GET /user-info - Get user's Calendly configuration
- POST /create-event - Create Calendly events programmatically
- POST /cancel-event - Cancel Calendly events
- PUT /qari-config - Update Qari's Calendly configuration

All functionality has been replaced with:
- POST /api/calendar/bookings/direct - Direct booking with Google Meet integration
- PUT /api/calendar/availability - Qaris create availability slots directly
- GET /api/calendar/availability - Fetch availability from database

For Google Meet integration, see: Backend/src/utils/googleMeet.js
For email notifications, see: Backend/src/utils/emailService.js
*/