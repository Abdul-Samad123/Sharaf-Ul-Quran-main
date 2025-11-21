/**
 * Google Meet utility functions for generating meeting links
 * Uses Google Calendar API to create real calendar events with Google Meet links
 */

import { google } from 'googleapis'
import dotenv from 'dotenv'

dotenv.config()

/**
 * Initialize Google OAuth2 client
 * Uses environment variables for authentication
 */
function getOAuth2Client() {
  const oAuth2Client = new google.auth.OAuth2(
    process.env.GOOGLE_CLIENT_ID,
    process.env.GOOGLE_CLIENT_SECRET,
    process.env.GOOGLE_REDIRECT_URI || 'http://localhost:3000/auth/google/callback'
  )

  // Set refresh token if available
  if (process.env.GOOGLE_REFRESH_TOKEN) {
    oAuth2Client.setCredentials({
      refresh_token: process.env.GOOGLE_REFRESH_TOKEN
    })
  }

  return oAuth2Client
}

/**
 * Create a Google Calendar event with Google Meet link
 * This creates a REAL calendar event with a REAL Google Meet room
 * @param {Object} eventDetails - Event information
 * @param {string} eventDetails.qariName - Name of the Qari
 * @param {string} eventDetails.studentName - Name of the student
 * @param {string} eventDetails.studentEmail - Student's email address
 * @param {string} eventDetails.qariEmail - Qari's email address
 * @param {string} eventDetails.slot_date - Date of the session (YYYY-MM-DD)
 * @param {string} eventDetails.start_time - Start time (HH:MM:SS)
 * @param {string} eventDetails.end_time - End time (HH:MM:SS)
 * @param {number} eventDetails.bookingId - Booking ID
 * @returns {Promise<Object>} Calendar event with Meet link
 */
export async function createGoogleCalendarEventWithMeet(eventDetails) {
  try {
    const { qariName, studentName, studentEmail, qariEmail, slot_date, start_time, end_time, bookingId } = eventDetails

    // Validate required environment variables
    if (!process.env.GOOGLE_CLIENT_ID || !process.env.GOOGLE_CLIENT_SECRET) {
      console.warn('Google OAuth credentials not configured. Using fallback method.')
      return await createGoogleMeetLinkFallback(eventDetails)
    }

    const auth = getOAuth2Client()
    const calendar = google.calendar({ version: 'v3', auth })

    // Parse date and time
    // Normalize date format to YYYY-MM-DD
    let normalizedDate = String(slot_date)
    const dateMatch = normalizedDate.match(/^(\d{4})-(\d{2})-(\d{2})/)
    if (!dateMatch) {
      // Try to parse and reformat
      const dateObj = new Date(normalizedDate + 'T12:00:00')
      if (!isNaN(dateObj.getTime())) {
        const year = dateObj.getFullYear()
        const month = String(dateObj.getMonth() + 1).padStart(2, '0')
        const day = String(dateObj.getDate()).padStart(2, '0')
        normalizedDate = `${year}-${month}-${day}`
      } else {
        throw new Error(`Invalid date format: ${slot_date}`)
      }
    }
    
    // Normalize time format to HH:MM:SS (ensure it has seconds)
    let normalizedStartTime = String(start_time)
    if (normalizedStartTime.match(/^\d{2}:\d{2}$/)) {
      // If format is HH:MM, add :00 for seconds
      normalizedStartTime = normalizedStartTime + ':00'
    }
    if (!normalizedStartTime.match(/^\d{2}:\d{2}:\d{2}$/)) {
      throw new Error(`Invalid start_time format: ${start_time}`)
    }
    
    let normalizedEndTime = String(end_time)
    if (normalizedEndTime.match(/^\d{2}:\d{2}$/)) {
      // If format is HH:MM, add :00 for seconds
      normalizedEndTime = normalizedEndTime + ':00'
    }
    if (!normalizedEndTime.match(/^\d{2}:\d{2}:\d{2}$/)) {
      throw new Error(`Invalid end_time format: ${end_time}`)
    }
    
    // Create date objects in local timezone, then convert to ISO for Google Calendar
    // Use the timezone from environment or default to Asia/Karachi
    const timezone = process.env.TIMEZONE || 'Asia/Karachi'
    
    // Parse as local date/time first
    const startDateTimeStr = `${normalizedDate}T${normalizedStartTime}`
    const endDateTimeStr = `${normalizedDate}T${normalizedEndTime}`
    
    // Create Date objects - these will be in local time
    const startDateTime = new Date(startDateTimeStr)
    const endDateTime = new Date(endDateTimeStr)

    // Ensure dates are valid
    if (isNaN(startDateTime.getTime()) || isNaN(endDateTime.getTime())) {
      console.error('Date parsing error:', {
        slot_date,
        start_time,
        end_time,
        normalizedDate,
        normalizedStartTime,
        normalizedEndTime,
        startDateTimeStr,
        endDateTimeStr,
        startDateTime: startDateTime.toString(),
        endDateTime: endDateTime.toString()
      })
      throw new Error(`Invalid date or time format. Date: ${slot_date}, Start: ${start_time}, End: ${end_time}`)
    }
    
    console.log('Parsed dates for Google Calendar:', {
      original: { slot_date, start_time, end_time },
      normalized: { normalizedDate, normalizedStartTime, normalizedEndTime },
      startISO: startDateTime.toISOString(),
      endISO: endDateTime.toISOString(),
      timezone
    })

    // Create calendar event with Google Meet
    const event = {
      summary: `Quran Session: ${qariName} & ${studentName}`,
      description: `Online Quran teaching session.\n\nBooking ID: ${bookingId}\nQari: ${qariName}\nStudent: ${studentName}`,
      start: {
        dateTime: startDateTime.toISOString(),
        timeZone: process.env.TIMEZONE || 'Asia/Karachi',
      },
      end: {
        dateTime: endDateTime.toISOString(),
        timeZone: process.env.TIMEZONE || 'Asia/Karachi',
      },
      conferenceData: {
        createRequest: {
          requestId: `booking-${bookingId}-${Date.now()}`,
          conferenceSolutionKey: { type: 'hangoutsMeet' },
        },
      },
      attendees: [
        { email: qariEmail || process.env.DEFAULT_QARI_EMAIL },
        { email: studentEmail },
      ],
      reminders: {
        useDefault: false,
        overrides: [
          { method: 'email', minutes: 24 * 60 }, // 1 day before
          { method: 'popup', minutes: 10 }, // 10 minutes before
        ],
      },
    }

    // Insert event with conference data
    const response = await calendar.events.insert({
      calendarId: 'primary',
      resource: event,
      conferenceDataVersion: 1,
      sendUpdates: 'all', // Send calendar invites to all attendees
    })

    const createdEvent = response.data
    const meetLink = createdEvent.hangoutLink || createdEvent.conferenceData?.entryPoints?.[0]?.uri

    if (!meetLink) {
      console.warn('Google Meet link not found in event response, using fallback')
      return await createGoogleMeetLinkFallback(eventDetails)
    }

    console.log(`✅ Created Google Calendar event with Meet link for booking ${bookingId}`)
    console.log(`   Event ID: ${createdEvent.id}`)
    console.log(`   Meet Link: ${meetLink}`)

    return {
      meetLink,
      calendarEventId: createdEvent.id,
      calendarEventUrl: createdEvent.htmlLink,
      event: createdEvent
    }
  } catch (error) {
    console.error('Error creating Google Calendar event:', error)
    
    // If it's an auth error, log it specifically
    if (error.code === 401 || error.message?.includes('Invalid Credentials')) {
      console.error('⚠️ Google OAuth authentication failed. Please check your GOOGLE_REFRESH_TOKEN.')
    }
    
    // Fallback to simple link generation
    console.log('Falling back to simple link generation')
    return await createGoogleMeetLinkFallback(eventDetails)
  }
}

/**
 * Fallback method to generate a Google Meet link when API is not available
 * @param {Object} bookingDetails - Booking information
 * @returns {Promise<Object>} Meeting link info
 */
async function createGoogleMeetLinkFallback(bookingDetails) {
  const { bookingId, slot_date, start_time } = bookingDetails
  
  // Generate a unique meeting ID based on booking details
  const meetingId = generateMeetingId(bookingDetails)
  
  // Create Google Meet link (this will require manual creation)
  const meetLink = `https://meet.google.com/new?hs=${meetingId}`
  
  console.log(`Generated fallback Google Meet link for booking ${bookingId}: ${meetLink}`)
  
  return {
    meetLink,
    calendarEventId: null,
    calendarEventUrl: null,
    isFallback: true
  }
}

/**
 * Generate a Google Meet link for a booking (legacy function, now uses Calendar API)
 * @param {Object} bookingDetails - Booking information
 * @param {string} bookingDetails.qariName - Name of the Qari
 * @param {string} bookingDetails.studentName - Name of the student
 * @param {string} bookingDetails.studentEmail - Student's email
 * @param {string} bookingDetails.qariEmail - Qari's email
 * @param {string} bookingDetails.slot_date - Date of the session (YYYY-MM-DD)
 * @param {string} bookingDetails.start_time - Start time (HH:MM:SS)
 * @param {string} bookingDetails.end_time - End time (HH:MM:SS)
 * @param {number} bookingDetails.bookingId - Booking ID
 * @returns {Promise<string>} Google Meet link
 */
export async function createGoogleMeetLink(bookingDetails) {
  try {
    // Use the full Calendar API integration
    const result = await createGoogleCalendarEventWithMeet(bookingDetails)
    return result.meetLink
  } catch (error) {
    console.error('Error in createGoogleMeetLink:', error)
    // Return fallback link
    const fallback = await createGoogleMeetLinkFallback(bookingDetails)
    return fallback.meetLink
  }
}

/**
 * Generate a unique meeting ID for Google Meet
 * @param {Object} bookingDetails - Booking information
 * @returns {string} Meeting ID in Google Meet format (xxx-xxxx-xxx)
 */
function generateMeetingId(bookingDetails) {
  const { bookingId, slot_date, start_time } = bookingDetails
  
  // Create a hash-like string from booking details
  const baseString = `${bookingId}-${slot_date}-${start_time}`
  let hash = 0
  
  for (let i = 0; i < baseString.length; i++) {
    const char = baseString.charCodeAt(i)
    hash = ((hash << 5) - hash) + char
    hash = hash & hash // Convert to 32bit integer
  }
  
  // Convert to positive number and create meeting ID format
  const positiveHash = Math.abs(hash).toString()
  const padded = positiveHash.padStart(10, '0').substring(0, 10)
  
  // Format as xxx-xxxx-xxx
  const meetingId = `${padded.substring(0, 3)}-${padded.substring(3, 7)}-${padded.substring(7, 10)}`
  
  return meetingId
}

/**
 * Validate a Google Meet link format
 * @param {string} meetLink - Google Meet link to validate
 * @returns {boolean} True if valid Google Meet link
 */
export function isValidGoogleMeetLink(meetLink) {
  if (!meetLink || typeof meetLink !== 'string') {
    return false
  }
  
  // Check if it's a valid Google Meet URL format
  const meetRegex = /^https:\/\/meet\.google\.com\/[a-z0-9-]+$/i
  return meetRegex.test(meetLink)
}

/**
 * Extract meeting ID from Google Meet link
 * @param {string} meetLink - Google Meet link
 * @returns {string|null} Meeting ID or null if invalid
 */
export function extractMeetingId(meetLink) {
  if (!isValidGoogleMeetLink(meetLink)) {
    return null
  }
  
  const parts = meetLink.split('/')
  return parts[parts.length - 1] || null
}
