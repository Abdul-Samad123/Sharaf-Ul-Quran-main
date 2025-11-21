/**
 * Script to check if Fireflies bot is properly invited to calendar events
 * for bookings with recording consent
 */

import dotenv from 'dotenv'
import { google } from 'googleapis'
import pool from '../src/config/db.js'

dotenv.config()

const FIREFLIES_BOT_EMAIL = process.env.FIREFLIES_BOT_EMAIL

/**
 * Initialize Google OAuth2 client
 */
function getOAuth2Client() {
  const oAuth2Client = new google.auth.OAuth2(
    process.env.GOOGLE_CLIENT_ID,
    process.env.GOOGLE_CLIENT_SECRET,
    process.env.GOOGLE_REDIRECT_URI || 'http://localhost:3000/auth/google/callback'
  )

  if (process.env.GOOGLE_REFRESH_TOKEN) {
    oAuth2Client.setCredentials({
      refresh_token: process.env.GOOGLE_REFRESH_TOKEN
    })
  }

  return oAuth2Client
}

/**
 * Get calendar event and check attendees
 */
async function checkEventAttendees(calendarEventId, bookingId) {
  try {
    const auth = getOAuth2Client()
    const calendar = google.calendar({ version: 'v3', auth })

    const response = await calendar.events.get({
      calendarId: 'primary',
      eventId: calendarEventId,
    })

    const event = response.data
    const attendees = event.attendees || []
    const botPresent = attendees.some(a => a.email === FIREFLIES_BOT_EMAIL)

    return {
      success: true,
      eventId: calendarEventId,
      bookingId: bookingId,
      botPresent: botPresent,
      attendees: attendees.map(a => ({ email: a.email, responseStatus: a.responseStatus })),
      eventLink: event.htmlLink
    }
  } catch (error) {
    return {
      success: false,
      eventId: calendarEventId,
      bookingId: bookingId,
      error: error.message
    }
  }
}

/**
 * Add Fireflies bot to a calendar event
 */
async function addBotToEvent(calendarEventId, bookingId) {
  try {
    const auth = getOAuth2Client()
    const calendar = google.calendar({ version: 'v3', auth })

    // Fetch the event
    const getResponse = await calendar.events.get({
      calendarId: 'primary',
      eventId: calendarEventId,
    })

    const event = getResponse.data
    const attendees = event.attendees || []

    // Check if bot is already present
    const botPresent = attendees.some(a => a.email === FIREFLIES_BOT_EMAIL)
    if (botPresent) {
      return { success: true, alreadyPresent: true }
    }

    // Add bot
    attendees.push({ email: FIREFLIES_BOT_EMAIL })
    event.attendees = attendees

    // Update event
    await calendar.events.update({
      calendarId: 'primary',
      eventId: calendarEventId,
      resource: event,
      sendUpdates: 'all',
    })

    console.log(`   ✅ Added Fireflies bot to event for booking ${bookingId}`)
    return { success: true, added: true }
  } catch (error) {
    console.error(`   ❌ Failed to add bot to booking ${bookingId}:`, error.message)
    return { success: false, error: error.message }
  }
}

/**
 * Main function
 */
async function main() {
  console.log('🔍 Checking Fireflies Bot Invitations in Calendar Events...\n')

  if (!FIREFLIES_BOT_EMAIL) {
    console.error('❌ FIREFLIES_BOT_EMAIL is not set in .env')
    process.exit(1)
  }

  if (!process.env.GOOGLE_CLIENT_ID || !process.env.GOOGLE_CLIENT_SECRET) {
    console.error('❌ Google OAuth credentials not configured')
    process.exit(1)
  }

  console.log(`📧 Fireflies Bot Email: ${FIREFLIES_BOT_EMAIL}\n`)

  const client = await pool.connect()

  try {
    // Get bookings with recording consent
    const result = await client.query(`
      SELECT 
        cb.id as booking_id,
        cb.booking_date,
        cb.start_time,
        cb.end_time,
        cb.meeting_link,
        cb.calendly_event_uri as calendar_event_id,
        cb.recording_consent,
        u_qari.full_name as qari_name,
        u_student.full_name as student_name
      FROM calendar_bookings cb
      LEFT JOIN users u_qari ON cb.qari_id = u_qari.user_id
      LEFT JOIN users u_student ON cb.student_id = u_student.user_id
      WHERE cb.recording_consent = true
        AND cb.calendly_event_uri IS NOT NULL
        AND cb.booking_date >= CURRENT_DATE - INTERVAL '7 days'
      ORDER BY cb.booking_date DESC, cb.start_time DESC
    `)

    const bookings = result.rows

    if (bookings.length === 0) {
      console.log('ℹ️ No bookings with recording consent found in the last 7 days')
      return
    }

    console.log(`📅 Found ${bookings.length} booking(s) with recording consent:\n`)

    const results = []
    let missingBotCount = 0
    let errorCount = 0

    for (const booking of bookings) {
      console.log(`\n📌 Booking ID: ${booking.booking_id}`)
      console.log(`   Date: ${new Date(booking.booking_date).toLocaleDateString()}`)
      console.log(`   Time: ${booking.start_time} - ${booking.end_time}`)
      console.log(`   Qari: ${booking.qari_name}`)
      console.log(`   Student: ${booking.student_name}`)
      console.log(`   Calendar Event ID: ${booking.calendar_event_id}`)

      if (!booking.calendar_event_id) {
        console.log(`   ⚠️ No calendar event ID found`)
        errorCount++
        continue
      }

      const check = await checkEventAttendees(booking.calendar_event_id, booking.booking_id)
      results.push(check)

      if (!check.success) {
        console.log(`   ❌ Error checking event: ${check.error}`)
        errorCount++
      } else {
        console.log(`   📧 Attendees: ${check.attendees.map(a => a.email).join(', ')}`)
        if (check.botPresent) {
          console.log(`   ✅ Fireflies bot IS invited`)
        } else {
          console.log(`   ❌ Fireflies bot IS NOT invited`)
          missingBotCount++
        }
      }
    }

    // Summary
    console.log(`\n\n📊 Summary:`)
    console.log(`   Total bookings checked: ${bookings.length}`)
    console.log(`   Bookings with bot: ${bookings.length - missingBotCount - errorCount}`)
    console.log(`   Bookings missing bot: ${missingBotCount}`)
    console.log(`   Errors: ${errorCount}`)

    // Ask to fix if there are missing bots
    if (missingBotCount > 0) {
      console.log(`\n⚠️ Found ${missingBotCount} booking(s) missing the Fireflies bot`)
      
      const autoFix = process.argv.includes('--fix')
      
      if (autoFix) {
        console.log(`\n🔧 Auto-fix mode enabled. Adding bot to missing events...\n`)
        
        for (const check of results) {
          if (check.success && !check.botPresent) {
            console.log(`🔧 Fixing booking ${check.bookingId}...`)
            const fixResult = await addBotToEvent(check.eventId, check.bookingId)
            if (fixResult.success) {
              console.log(`   ✅ Fixed`)
            }
          }
        }
        
        console.log(`\n✅ Auto-fix complete!`)
      } else {
        console.log(`\nℹ️ To automatically fix these, run: node scripts/check-calendar-bot-invites.js --fix`)
      }
    } else {
      console.log(`\n✅ All bookings have the Fireflies bot invited!`)
    }

  } catch (error) {
    console.error('❌ Error:', error)
  } finally {
    client.release()
    await pool.end()
  }
}

main()

