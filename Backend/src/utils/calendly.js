import fetch from 'node-fetch'

// Simple in-memory cache for Calendly event types
const calendlyEventTypeCache = {
  fetchedAt: 0,
  items: []
}

const CALENDLY_EVENT_TYPE_CACHE_TTL = 5 * 60 * 1000 // 5 minutes

async function fetchCalendlyEventTypes({ apiKey, ownerUri, organizationUri }) {
  if (!apiKey) return []

  const now = Date.now()
  if (calendlyEventTypeCache.items.length && (now - calendlyEventTypeCache.fetchedAt) < CALENDLY_EVENT_TYPE_CACHE_TTL) {
    return calendlyEventTypeCache.items
  }

  let url = new URL('https://api.calendly.com/event_types')
  if (ownerUri) {
    url.searchParams.set('user', ownerUri)
  } else if (organizationUri) {
    url.searchParams.set('organization', organizationUri)
  }
  url.searchParams.set('count', '100')

  const all = []

  while (url) {
    const resp = await fetch(url.toString(), {
      headers: {
        'Authorization': `Bearer ${apiKey}`
      }
    })
    if (!resp.ok) {
      const text = await resp.text().catch(() => '')
      throw new Error(`Calendly API error ${resp.status}: ${text}`)
    }
    const json = await resp.json()
    if (json?.collection) all.push(...json.collection)
    const nextPage = json?.pagination?.next_page
    if (nextPage) {
      url = new URL(nextPage)
    } else {
      url = null
    }
  }

  calendlyEventTypeCache.items = all
  calendlyEventTypeCache.fetchedAt = Date.now()
  return all
}

function extractCalendlyEventSlug(calendlyUrl) {
  try {
    const url = new URL(calendlyUrl)
    const parts = url.pathname.split('/').filter(Boolean)
    if (parts.length >= 2) {
      return parts[parts.length - 1].toLowerCase()
    }
  } catch (e) {
    // ignore invalid URL
  }
  return null
}

export async function resolveCalendlyEventTypeUuid({ apiKey, ownerUri, organizationUri, calendlyUrl }) {
  if (!apiKey || !calendlyUrl) return null
  const slug = extractCalendlyEventSlug(calendlyUrl)
  if (!slug) return null

  try {
    const eventTypes = await fetchCalendlyEventTypes({ apiKey, ownerUri, organizationUri })
    const match = eventTypes.find(evt => (evt.slug || '').toLowerCase() === slug)
    if (match?.uri) {
      const segments = String(match.uri).split('/')
      return segments[segments.length - 1] || null
    }
  } catch (error) {
    console.warn('Failed to resolve Calendly event type UUID:', error.message)
  }
  return null
}

export function buildPrefilledCalendlyUrl(baseUrl, {
  utmCampaign,
  utmSource = 'app',
  utmMedium = 'web',
  name,
  email
} = {}) {
  if (!baseUrl) return null

  const url = new URL(baseUrl)
  const params = url.searchParams
  if (utmCampaign) params.set('utm_campaign', String(utmCampaign))
  if (utmSource) params.set('utm_source', String(utmSource))
  if (utmMedium) params.set('utm_medium', String(utmMedium))
  if (name) params.set('name', String(name))
  if (email) params.set('email', String(email))

  url.search = params.toString()
  return url.toString()
}

export async function createSchedulingLinkViaApi({
  eventTypeUuid,
  apiKey,
  startTime,
  endTime,
  maxEventCount = 1
}) {
  if (!eventTypeUuid || !apiKey) return null
  const body = {
    owner: `https://api.calendly.com/event_types/${eventTypeUuid}`,
    owner_type: 'EventType',
    max_event_count: maxEventCount
  }
  if (startTime || endTime) {
    body.booking = {}
    if (startTime) body.booking.start_time = startTime
    if (endTime) body.booking.end_time = endTime
  }
  const resp = await fetch('https://api.calendly.com/scheduling_links', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${apiKey}`
    },
    body: JSON.stringify(body)
  })
  if (!resp.ok) {
    const text = await resp.text().catch(() => '')
    throw new Error(`Calendly API error ${resp.status}: ${text}`)
  }
  const json = await resp.json()
  return json?.resource?.booking_url || null
}

// Enhanced Calendly API functions
export async function getCalendlyUserInfo(apiKey) {
  if (!apiKey) return null
  try {
    const resp = await fetch('https://api.calendly.com/users/me', {
      headers: {
        'Authorization': `Bearer ${apiKey}`
      }
    })
    if (!resp.ok) return null
    const json = await resp.json()
    return json?.resource || null
  } catch (error) {
    console.error('Error fetching Calendly user info:', error)
    return null
  }
}

export async function getCalendlyEventTypes(apiKey, userUri) {
  if (!apiKey || !userUri) return []
  try {
    const resp = await fetch(`https://api.calendly.com/event_types?user=${encodeURIComponent(userUri)}`, {
      headers: {
        'Authorization': `Bearer ${apiKey}`
      }
    })
    if (!resp.ok) return []
    const json = await resp.json()
    return json?.collection || []
  } catch (error) {
    console.error('Error fetching Calendly event types:', error)
    return []
  }
}

export async function createCalendlyEvent({
  apiKey,
  eventTypeUri,
  startTime,
  endTime,
  inviteeName,
  inviteeEmail,
  notes = ''
}) {
  if (!apiKey || !eventTypeUri || !startTime || !endTime || !inviteeName || !inviteeEmail) {
    return null
  }
  
  try {
    const body = {
      event_type: eventTypeUri,
      start_time: startTime,
      end_time: endTime,
      invitees: [{
        name: inviteeName,
        email: inviteeEmail
      }]
    }
    
    if (notes) {
      body.notes = notes
    }
    
    const resp = await fetch('https://api.calendly.com/scheduled_events', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey}`
      },
      body: JSON.stringify(body)
    })
    
    if (!resp.ok) {
      const text = await resp.text().catch(() => '')
      throw new Error(`Calendly API error ${resp.status}: ${text}`)
    }
    
    const json = await resp.json()
    return json?.resource || null
  } catch (error) {
    console.error('Error creating Calendly event:', error)
    return null
  }
}

export async function cancelCalendlyEvent(apiKey, eventUri) {
  if (!apiKey || !eventUri) return false
  
  try {
    const resp = await fetch(eventUri, {
      method: 'DELETE',
      headers: {
        'Authorization': `Bearer ${apiKey}`
      }
    })
    
    return resp.ok
  } catch (error) {
    console.error('Error cancelling Calendly event:', error)
    return false
  }
}

export function validateCalendlyWebhook(payload, signature, secret) {
  if (!secret) return true // Skip validation if no secret provided
  
  try {
    const crypto = require('crypto')
    const expectedSignature = crypto
      .createHmac('sha256', secret)
      .update(payload)
      .digest('base64')
    
    return signature === expectedSignature
  } catch (error) {
    console.error('Error validating Calendly webhook:', error)
    return false
  }
}

/**
 * Fetch available time slots from Calendly for a given event type and date range
 * @param {string} eventTypeUuid - Calendly event type UUID
 * @param {string} startDate - Start date in YYYY-MM-DD format
 * @param {string} endDate - End date in YYYY-MM-DD format
 * @param {string} apiKey - Calendly API key
 * @returns {Promise<Array>} Array of available time slots
 */
export async function fetchCalendlyAvailability(eventTypeUuid, startDate, endDate, apiKey) {
  if (!eventTypeUuid || !startDate || !endDate || !apiKey) {
    console.warn('Missing required parameters for fetchCalendlyAvailability')
    return []
  }

  try {
    // Convert dates to ISO 8601 format with timezone (required by Calendly API)
    // Use UTC time to avoid timezone issues, and ensure start is in the future
    // Parse dates - use local midnight for the date range, then convert to UTC
    // This ensures we're asking for the full day in the user's timezone
    const startDateObj = new Date(`${startDate}T00:00:00Z`)
    const endDateObj = new Date(`${endDate}T23:59:59Z`)
    const now = new Date()
    
    // Calendly API requires start_time to be in the future
    // But we want to include today if there are future slots today
    // So we'll adjust the start time to be at least now (or slightly in the future)
    // but keep the date range intact
    
    const hoursFromNow = (startDateObj.getTime() - now.getTime()) / (1000 * 60 * 60)
    
    // If the entire range is significantly in the past (more than 24 hours), adjust
    if (hoursFromNow < -24) {
      // More than 24 hours in the past, adjust to 24 hours from now
      const adjustedStart = new Date(now.getTime() + 24 * 60 * 60 * 1000)
      if (adjustedStart > endDateObj) {
        console.log('⚠️ Adjusted start date is after end date, returning empty slots')
        return []
      }
      startDateObj.setTime(adjustedStart.getTime())
    } else if (startDateObj <= now) {
      // Start is in the past or now, but within 24 hours - adjust to 1 hour from now
      const adjustedStart = new Date(now.getTime() + 60 * 60 * 1000) // +1 hour
      if (adjustedStart > endDateObj) {
        console.log('⚠️ Adjusted start date is after end date, returning empty slots')
        return []
      }
      startDateObj.setTime(adjustedStart.getTime())
    }
    
    const startISO = startDateObj.toISOString()
    const endISO = endDateObj.toISOString()

    const url = new URL('https://api.calendly.com/event_type_available_times')
    url.searchParams.set('event_type', `https://api.calendly.com/event_types/${eventTypeUuid}`)
    url.searchParams.set('start_time', startISO)
    url.searchParams.set('end_time', endISO)

    console.log(`📅 Fetching Calendly availability:`)
    console.log(`   Event Type: ${eventTypeUuid}`)
    console.log(`   Date Range: ${startDate} to ${endDate}`)
    console.log(`   ISO Range: ${startISO} to ${endISO}`)
    console.log(`   URL: ${url.toString()}`)

    const resp = await fetch(url.toString(), {
      headers: {
        'Authorization': `Bearer ${apiKey}`
      }
    })

    if (!resp.ok) {
      const text = await resp.text().catch(() => '')
      console.error(`❌ Calendly API error ${resp.status}:`, text)
      try {
        const errorJson = JSON.parse(text)
        if (errorJson.details) {
          console.error(`   Details:`, JSON.stringify(errorJson.details, null, 2))
        }
      } catch {}
      return []
    }

    const json = await resp.json()
    console.log(`✅ Calendly API response:`, {
      collectionLength: json?.collection?.length || 0,
      hasCollection: !!json?.collection,
      isArray: Array.isArray(json?.collection)
    })
    
    if (!json?.collection || !Array.isArray(json.collection)) {
      console.log(`⚠️ No collection found in response or not an array`)
      return []
    }
    
    if (json.collection.length > 0) {
      console.log(`   First slot example (full object):`, JSON.stringify(json.collection[0], null, 2))
    }

    // Transform Calendly availability to our slot format
    const slots = []
    for (const item of json.collection) {
      if (!item.start_time) {
        console.log(`⚠️ Skipping item with no start_time:`, item)
        continue
      }
      
      const slotStartDate = new Date(item.start_time)
      
      // Calendly API might not always provide end_time in the response
      // If end_time is missing, we need to calculate it based on the event type duration
      // For now, let's check if end_time exists, otherwise calculate based on duration
      let slotEndDate
      if (item.end_time) {
        slotEndDate = new Date(item.end_time)
      } else {
        // Default to 1 hour duration if end_time is not provided
        // This is a common duration for Calendly events
        slotEndDate = new Date(slotStartDate.getTime() + 60 * 60 * 1000) // +1 hour
        console.log(`⚠️ Item missing end_time, calculating +1 hour from start:`, item.start_time)
      }
      
      // Format slot to match our database structure
      // Use local timezone for display but keep UTC for calculations
      const slot = {
        slot_date: `${slotStartDate.getFullYear()}-${String(slotStartDate.getMonth() + 1).padStart(2, '0')}-${String(slotStartDate.getDate()).padStart(2, '0')}`,
        start_time: `${String(slotStartDate.getHours()).padStart(2, '0')}:${String(slotStartDate.getMinutes()).padStart(2, '0')}:00`,
        end_time: `${String(slotEndDate.getHours()).padStart(2, '0')}:${String(slotEndDate.getMinutes()).padStart(2, '0')}:00`,
        capacity: 1, // Default capacity, can be enhanced later
        booked_count: 0, // Will be checked against existing bookings
        calendly_uri: item.uri || null,
        calendly_start_time: item.start_time, // Keep original ISO string for reference
        calendly_end_time: item.end_time || slotEndDate.toISOString()
      }
      slots.push(slot)
    }
    
    console.log(`✅ Transformed ${slots.length} slots from Calendly response`)
    
    // Group slots by date to show distribution
    if (slots.length > 0) {
      const slotsByDate = {}
      slots.forEach(slot => {
        const date = slot.slot_date
        if (!slotsByDate[date]) slotsByDate[date] = []
        slotsByDate[date].push(slot)
      })
      
      const dateKeys = Object.keys(slotsByDate).sort()
      console.log(`   📊 Slot distribution:`)
      console.log(`      Total dates with slots: ${dateKeys.length}`)
      console.log(`      Date range: ${dateKeys[0]} to ${dateKeys[dateKeys.length - 1]}`)
      
      // Show first few dates with slot counts
      dateKeys.slice(0, 5).forEach(date => {
        console.log(`      ${date}: ${slotsByDate[date].length} slot(s)`)
      })
      if (dateKeys.length > 5) {
        console.log(`      ... and ${dateKeys.length - 5} more dates`)
      }
      
      console.log(`   📝 Example slot:`, {
        slot_date: slots[0].slot_date,
        start_time: slots[0].start_time,
        end_time: slots[0].end_time,
        calendly_start: slots[0].calendly_start_time
      })
    }

    return slots
  } catch (error) {
    console.error('Error fetching Calendly availability:', error)
    return []
  }
}



