const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000'

export async function getQaris(token) {
  const res = await fetch(`${API_URL}/api/auth/users/Qari`, {
    headers: { Authorization: `Bearer ${token}` }
  })
  const data = await res.json()
  if (!res.ok || !data.success) throw new Error(data.message || 'Failed to load Qaris')
  return data.data?.users || data.data || []
}

export async function getQariAvailability({ token, qariId, year, month, startDate, endDate }) {
  const qs = year && month
    ? `qariId=${qariId}&year=${year}&month=${month}`
    : `qariId=${qariId}&startDate=${startDate}&endDate=${endDate}`
  const res = await fetch(`${API_URL}/api/calendar/availability?${qs}`, {
    headers: { Authorization: `Bearer ${token}` }
  })
  const data = await res.json()
  if (!res.ok || !data.success) throw new Error(data.message || 'Failed to load availability')
  return data.data?.slots || data.data?.availability || data.data || []
}

// Calendly-related functions removed - using direct booking system instead
// getQariCalendlyInfo() and generateScheduleLink() are no longer needed

export async function createDirectBooking({ token, qariId, slot_date, start_time }) {
  const res = await fetch(`${API_URL}/api/calendar/bookings/direct`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    body: JSON.stringify({ qariId, slot_date, start_time })
  })
  const data = await res.json()
  if (!res.ok || !data.success) throw new Error(data.message || 'Booking failed')
  return data.data
}




