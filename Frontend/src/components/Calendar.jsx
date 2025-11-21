import { useEffect, useMemo, useState } from 'react'
import { getUserRole, USER_ROLES } from '../utils/roleUtils'

const DAY_NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']

function startOfMonth(date) {
  return new Date(date.getFullYear(), date.getMonth(), 1)
}
function endOfMonth(date) {
  return new Date(date.getFullYear(), date.getMonth() + 1, 0)
}
function isSameDay(a, b) {
  return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate()
}

function generateMonthGrid(current) {
  const start = startOfMonth(current)
  const end = endOfMonth(current)
  const days = []
  const padStart = start.getDay()
  for (let i = 0; i < padStart; i++) {
    days.push(null)
  }
  for (let d = 1; d <= end.getDate(); d++) {
    days.push(new Date(current.getFullYear(), current.getMonth(), d))
  }
  while (days.length % 7 !== 0) days.push(null)
  return days
}

// Temporary in-memory availability for demo (replaced when API returns)
// No mock slots; only show persisted availability

export default function Calendar() {
  const [today] = useState(new Date())
  const [currentMonth, setCurrentMonth] = useState(new Date(today.getFullYear(), today.getMonth(), 1))
  const [selected, setSelected] = useState(today)
  const [calendlyUrl, setCalendlyUrl] = useState(import.meta.env.VITE_CALENDLY_URL || '')
  const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000'
  const [monthAvailability, setMonthAvailability] = useState({}) // { 'YYYY-MM-DD': [{start_time,end_time,capacity}] }
  const [bookingMsg, setBookingMsg] = useState('')
  const role = getUserRole()

  // Qari availability editor state
  const [newSlot, setNewSlot] = useState({ date: '', start: '' })
  const [savingAvail, setSavingAvail] = useState(false)
  const [availabilityMode, setAvailabilityMode] = useState('single') // 'single' or 'weekly'
  const [selectedDays, setSelectedDays] = useState([])
  const [selectedTimeSlots, setSelectedTimeSlots] = useState([])
  
  // Bulk delete state
  const [bulkDeleteMode, setBulkDeleteMode] = useState(false)
  const [selectedDatesForDelete, setSelectedDatesForDelete] = useState([])
  const [bulkDeleteType, setBulkDeleteType] = useState('week') // 'week', 'range', 'multiple'
  const [deleteDateRange, setDeleteDateRange] = useState({ start: '', end: '' })
  const [weekStartDate, setWeekStartDate] = useState('')

  // Generate time slots from 8AM to 10PM (1 hour each)
  const timeSlots = useMemo(() => {
    const slots = []
    for (let hour = 8; hour <= 22; hour++) {
      const timeString = `${hour.toString().padStart(2, '0')}:00`
      const endHour = hour + 1
      const endTimeString = endHour === 24 ? '00:00' : `${endHour.toString().padStart(2, '0')}:00`
      slots.push({
        value: timeString,
        label: `${timeString} - ${endTimeString}`,
        display: `${hour === 12 ? 12 : hour > 12 ? hour - 12 : hour}:00 ${hour >= 12 ? 'PM' : 'AM'} - ${endHour === 12 ? 12 : endHour > 12 ? endHour - 12 : endHour}:00 ${endHour >= 12 ? 'PM' : 'AM'}`
      })
    }
    return slots
  }, [])

  // Student: select qari to book with
  const [selectedQariId, setSelectedQariId] = useState('')
  const [qariList, setQariList] = useState([])

  useEffect(() => {
    // Load Calendly script for popup widget when URL is present
    if (!calendlyUrl) return
    if (document.querySelector('script[data-calendly]')) return
    const s = document.createElement('script')
    s.src = 'https://assets.calendly.com/assets/external/widget.js'
    s.async = true
    s.setAttribute('data-calendly', 'true')
    document.body.appendChild(s)
    return () => {
      // keep script cached; no removal to avoid reload flicker
    }
  }, [calendlyUrl])

  const openCalendly = () => {
    if (!calendlyUrl) return
    // @ts-ignore
    if (window.Calendly && window.Calendly.initPopupWidget) {
      // @ts-ignore
      window.Calendly.initPopupWidget({ url: calendlyUrl })
    }
  }

  useEffect(() => {
    const load = async () => {
      try {
        const y = currentMonth.getFullYear()
        const m = currentMonth.getMonth() + 1
        const token = localStorage.getItem('token')
        const qParam = role === USER_ROLES.STUDENT && selectedQariId ? `&qariId=${selectedQariId}` : ''
        const res = await fetch(`${API_URL}/api/calendar/availability?year=${y}&month=${m}${qParam}`, {
          headers: token ? { Authorization: `Bearer ${token}` } : {}
        })
        const data = await res.json().catch(() => ({}))
        if (res.ok && data?.success) {
          const map = {}
          for (const s of data.data.slots) {
            const key = String(s.slot_date).slice(0, 10)
            map[key] = map[key] || []
            map[key].push(s)
          }
          setMonthAvailability(map)
        } else {
          setMonthAvailability({})
        }
      } catch {
        setMonthAvailability({})
      }
    }
    load()
  }, [currentMonth, selectedQariId])

  // Load qari list for student role
  useEffect(() => {
    const loadQaris = async () => {
      try {
        if (role !== USER_ROLES.STUDENT) return
        const token = localStorage.getItem('token')
        if (!token) return
        const res = await fetch(`${API_URL}/api/auth/users/Qari`, { headers: { Authorization: `Bearer ${token}` } })
        const data = await res.json().catch(() => ({}))
        if (res.ok && data?.success) {
          const arr = (data.data?.users || []).map(u => ({ id: u.user_id, name: u.full_name }))
          setQariList(arr)
          if (!selectedQariId && arr.length > 0) setSelectedQariId(String(arr[0].id))
        }
      } catch { /* ignore */ }
    }
    loadQaris()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [role])

  const days = useMemo(() => generateMonthGrid(currentMonth), [currentMonth])
  const monthLabel = currentMonth.toLocaleString(undefined, { month: 'long', year: 'numeric' })

  const todaySlots = useMemo(() => {
    const key = `${today.getFullYear()}-${String(today.getMonth()+1).padStart(2,'0')}-${String(today.getDate()).padStart(2,'0')}`
    const apiSlots = monthAvailability[key]
    if (apiSlots && apiSlots.length > 0) {
      return apiSlots.map(s => ({ 
        time: String(s.start_time).slice(0,5), 
        available: true, 
        start_time: s.start_time, 
        end_time: s.end_time,
        booked: s.booked || false,
        capacity: s.capacity || 1
      }))
    }
    return []
  }, [today, monthAvailability])
  const selectedSlots = useMemo(() => {
    const key = `${selected.getFullYear()}-${String(selected.getMonth()+1).padStart(2,'0')}-${String(selected.getDate()).padStart(2,'0')}`
    const apiSlots = monthAvailability[key]
    if (apiSlots && apiSlots.length > 0) {
      return apiSlots.map(s => ({ 
        time: `${String(s.start_time).slice(0,5)} - ${String(s.end_time).slice(0,5)}`, 
        available: true, 
        start_time: s.start_time, 
        end_time: s.end_time,
        booked: s.booked || false,
        capacity: s.capacity || 1,
        slot_id: s.slot_id,
        booking_id: s.booking_id,
        id: s.slot_id || s.id // Fallback ID
      }))
    }
    return []
  }, [selected, monthAvailability])

  const goPrev = () => setCurrentMonth(new Date(currentMonth.getFullYear(), currentMonth.getMonth() - 1, 1))
  const goNext = () => setCurrentMonth(new Date(currentMonth.getFullYear(), currentMonth.getMonth() + 1, 1))

  const deleteBooking = async (bookingId) => {
    try {
      console.log('Cancelling booking with ID:', bookingId)
      const token = localStorage.getItem('token')
      if (!token) {
        setBookingMsg('Please login to cancel bookings')
        return
      }

      if (!bookingId) {
        setBookingMsg('❌ No booking ID found. Cannot cancel this booking.')
        return
      }

      const confirmed = window.confirm('Are you sure you want to cancel this booking?')
      if (!confirmed) return

      const res = await fetch(`${API_URL}/api/calendar/bookings/${bookingId}`, {
        method: 'DELETE',
        headers: { 
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      })

      const data = await res.json()
      if (res.ok && data.success) {
        setBookingMsg('✅ Booking cancelled successfully!')
        // Reload month to refresh availability
        const y = currentMonth.getFullYear()
        const m = currentMonth.getMonth() + 1
        const qParam = role === USER_ROLES.STUDENT && selectedQariId ? `&qariId=${selectedQariId}` : ''
        const res2 = await fetch(`${API_URL}/api/calendar/availability?year=${y}&month=${m}${qParam}`, {
          headers: { Authorization: `Bearer ${token}` }
        })
        const d2 = await res2.json().catch(() => ({}))
        if (res2.ok && d2?.success) {
          const map = {}
          for (const s of d2.data.slots) {
            const key = String(s.slot_date).slice(0, 10)
            map[key] = map[key] || []
            map[key].push(s)
          }
          setMonthAvailability(map)
        }
      } else {
        setBookingMsg(data?.message || 'Failed to cancel booking')
      }
    } catch (error) {
      setBookingMsg('Network error: ' + error.message)
    }
  }

  const holdSlot = async (slot) => {
    try {
      setBookingMsg('')
      const token = localStorage.getItem('token')
      if (!token) {
        setBookingMsg('Please login to hold a slot')
        return
      }
      const body = {
        qariId: selectedQariId ? Number(selectedQariId) : null,
        slot_date: `${selected.getFullYear()}-${String(selected.getMonth()+1).padStart(2,'0')}-${String(selected.getDate()).padStart(2,'0')}`,
        start_time: slot.start_time,
        end_time: slot.end_time
      }
      // Require qariId explicitly if student is booking a qari; for demo set self-hold not valid. Show message.
      if (!body.qariId) {
        setBookingMsg('Select a Qari to book.')
        return
      }
      const res = await fetch(`${API_URL}/api/calendar/bookings/hold`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify(body)
      })
      const data = await res.json().catch(() => ({}))
      if (res.ok && data?.success) {
        const expiresDate = new Date(data.data.expires_at);
        const expiresTime = isNaN(expiresDate.getTime()) ? 'Invalid Date' : expiresDate.toLocaleTimeString();
        setBookingMsg(`Hold placed. Expires at: ${expiresTime}`)
      } else {
        setBookingMsg(data?.message || 'Failed to hold slot')
      }
    } catch {
      setBookingMsg('Network error')
    }
  }

  const deleteSlot = async (slotId) => {
    try {
      console.log('Deleting slot with ID:', slotId)
      const token = localStorage.getItem('token')
      if (!token) {
        setBookingMsg('Please login to delete slots')
        return
      }

      if (!slotId) {
        setBookingMsg('❌ No slot ID found. Cannot delete this slot.')
        return
      }

      const confirmed = window.confirm('Are you sure you want to delete this slot?')
      if (!confirmed) return

      const res = await fetch(`${API_URL}/api/calendar/availability/${slotId}`, {
        method: 'DELETE',
        headers: { 
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      })

      const data = await res.json()
      if (res.ok && data.success) {
        setBookingMsg('✅ Slot deleted successfully!')
        // Reload month
        const y = currentMonth.getFullYear()
        const m = currentMonth.getMonth() + 1
        const res2 = await fetch(`${API_URL}/api/calendar/availability?year=${y}&month=${m}`, {
          headers: { Authorization: `Bearer ${token}` }
        })
        const d2 = await res2.json().catch(() => ({}))
        if (res2.ok && d2?.success) {
          const map = {}
          for (const s of d2.data.slots) {
            const key = String(s.slot_date).slice(0, 10)
            map[key] = map[key] || []
            map[key].push(s)
          }
          setMonthAvailability(map)
        }
      } else {
        setBookingMsg(data?.message || 'Failed to delete slot')
      }
    } catch (error) {
      setBookingMsg('Network error: ' + error.message)
    }
  }

  const bulkDeleteSlots = async () => {
    try {
      const token = localStorage.getItem('token')
      if (!token) {
        setBookingMsg('Please login to delete slots')
        return
      }

      let requestBody = {}
      let confirmMessage = ''

      if (bulkDeleteType === 'week') {
        if (!weekStartDate) {
          setBookingMsg('❌ Please select a week start date')
          return
        }
        requestBody = { weekStartDate }
        const weekEnd = new Date(weekStartDate)
        weekEnd.setDate(weekEnd.getDate() + 6)
        confirmMessage = `Are you sure you want to delete ALL slots for the week starting ${weekStartDate} to ${weekEnd.toISOString().split('T')[0]}?`
      } else if (bulkDeleteType === 'range') {
        if (!deleteDateRange.start || !deleteDateRange.end) {
          setBookingMsg('❌ Please select both start and end dates')
          return
        }
        requestBody = { startDate: deleteDateRange.start, endDate: deleteDateRange.end }
        confirmMessage = `Are you sure you want to delete ALL slots from ${deleteDateRange.start} to ${deleteDateRange.end}?`
      } else if (bulkDeleteType === 'multiple') {
        if (selectedDatesForDelete.length === 0) {
          setBookingMsg('❌ Please select at least one date')
          return
        }
        requestBody = { dates: selectedDatesForDelete }
        confirmMessage = `Are you sure you want to delete ALL slots for ${selectedDatesForDelete.length} selected date(s)?`
      }

      const confirmed = window.confirm(confirmMessage)
      if (!confirmed) return

      const res = await fetch(`${API_URL}/api/calendar/availability/bulk`, {
        method: 'DELETE',
        headers: { 
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(requestBody)
      })

      const data = await res.json()
      if (res.ok && data.success) {
        setBookingMsg(`✅ ${data.message}`)
        // Reload month
        const y = currentMonth.getFullYear()
        const m = currentMonth.getMonth() + 1
        const res2 = await fetch(`${API_URL}/api/calendar/availability?year=${y}&month=${m}`, {
          headers: { Authorization: `Bearer ${token}` }
        })
        const d2 = await res2.json().catch(() => ({}))
        if (res2.ok && d2?.success) {
          const map = {}
          for (const s of d2.data.slots) {
            const key = String(s.slot_date).slice(0, 10)
            map[key] = map[key] || []
            map[key].push(s)
          }
          setMonthAvailability(map)
        }
        // Reset bulk delete state
        setBulkDeleteMode(false)
        setSelectedDatesForDelete([])
        setDeleteDateRange({ start: '', end: '' })
        setWeekStartDate('')
      } else {
        setBookingMsg(data?.message || 'Failed to delete slots')
      }
    } catch (error) {
      setBookingMsg('Network error: ' + error.message)
    }
  }

  const saveAvailability = async () => {
    try {
      setSavingAvail(true)
      const token = localStorage.getItem('token')
      if (!token) return
      
      // Validation
      if (!newSlot.date) {
        setBookingMsg('Please select a date')
        return
      }

      if (selectedTimeSlots.length === 0) {
        setBookingMsg('Please select at least one time slot')
        return
      }

      // Check if the selected date is in the past
      const selectedDate = new Date(newSlot.date)
      const today = new Date()
      const isToday = selectedDate.toDateString() === today.toDateString()
      
      if (isToday) {
        const currentHour = today.getHours()
        const hasFutureSlots = selectedTimeSlots.some(slot => {
          const slotHour = parseInt(slot.split(':')[0])
          return slotHour > currentHour
        })
        
        if (!hasFutureSlots) {
          setBookingMsg('❌ Cannot select past time slots. Please choose future time slots.')
          return
        }
      }

      const slots = []
      
      if (availabilityMode === 'single') {
        // Single day - create slots for selected time slots
        console.log('Single day mode - selected date:', newSlot.date) // Debug log
        selectedTimeSlots.forEach(timeSlot => {
          const [sh, sm] = timeSlot.split(':').map(Number)
      const startMinutes = sh * 60 + sm
          const endMinutes = startMinutes + 60 // 1 hour duration
          
          const sH = String(Math.floor(startMinutes / 60)).padStart(2, '0')
          const sM = String(startMinutes % 60).padStart(2, '0')
          const eH = String(Math.floor(endMinutes / 60)).padStart(2, '0')
          const eM = String(endMinutes % 60).padStart(2, '0')
          
        slots.push({
          slot_date: newSlot.date,
          start_time: `${sH}:${sM}:00`,
          end_time: `${eH}:${eM}:00`,
            capacity: 1
          })
        })
      } else {
        // Weekly - create slots for selected days and time slots
        if (selectedDays.length === 0) {
          setBookingMsg('Please select at least one day for weekly availability')
          return
        }
        
        // Generate slots for the next 4 weeks for selected days and time slots
        const baseDate = new Date(newSlot.date)
        const today = new Date()
        today.setHours(0, 0, 0, 0) // Reset to start of day for comparison
        
        for (let week = 0; week < 4; week++) {
          for (const dayIndex of selectedDays) {
            const slotDate = new Date(baseDate)
            // Calculate the correct day of the week
            const baseDayOfWeek = baseDate.getDay() // 0 = Sunday, 1 = Monday, etc.
            const targetDayOfWeek = dayIndex // 0 = Sunday, 1 = Monday, etc.
            const daysToAdd = (targetDayOfWeek - baseDayOfWeek + 7) % 7 + (week * 7)
            slotDate.setDate(baseDate.getDate() + daysToAdd)
            
            
            // Only create slots for future dates
            if (slotDate >= today) {
              selectedTimeSlots.forEach(timeSlot => {
                const [sh, sm] = timeSlot.split(':').map(Number)
                const startMinutes = sh * 60 + sm
                const endMinutes = startMinutes + 60 // 1 hour duration
                
                const sH = String(Math.floor(startMinutes / 60)).padStart(2, '0')
                const sM = String(startMinutes % 60).padStart(2, '0')
                const eH = String(Math.floor(endMinutes / 60)).padStart(2, '0')
                const eM = String(endMinutes % 60).padStart(2, '0')
                
                slots.push({
                  slot_date: `${slotDate.getFullYear()}-${String(slotDate.getMonth() + 1).padStart(2, '0')}-${String(slotDate.getDate()).padStart(2, '0')}`,
                  start_time: `${sH}:${sM}:00`,
                  end_time: `${eH}:${eM}:00`,
                  capacity: 1
                })
              })
            }
          }
        }
      }
      
      const res = await fetch(`${API_URL}/api/calendar/availability`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ slots })
      })
      const data = await res.json().catch(() => ({}))
      console.log('Save response:', data) // Debug log
      if (res.ok && data?.success) {
        setBookingMsg(`✅ Added ${slots.length} availability slot(s) successfully!`)
        // Reload month
        const y = currentMonth.getFullYear()
        const m = currentMonth.getMonth() + 1
        console.log('Reloading month:', y, m) // Debug log
        const res2 = await fetch(`${API_URL}/api/calendar/availability?year=${y}&month=${m}`, {
          headers: { Authorization: `Bearer ${token}` }
        })
        const d2 = await res2.json().catch(() => ({}))
        console.log('Reload response:', d2) // Debug log
        if (res2.ok && d2?.success) {
          const map = {}
          for (const s of d2.data.slots) {
            const key = String(s.slot_date).slice(0, 10)
            map[key] = map[key] || []
            map[key].push(s)
          }
          console.log('Updated month availability map:', map) // Debug log
          setMonthAvailability(map)
        }
        // Reset form
        setNewSlot({ date: '', start: '' })
        setSelectedDays([])
        setSelectedTimeSlots([])
      } else {
        setBookingMsg(data?.message || 'Failed to save availability')
      }
    } catch (error) {
      setBookingMsg('Network error: ' + error.message)
    } finally {
      setSavingAvail(false)
    }
  }

  return (
    <div className="ml-[180px] min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-100 p-4 lg:p-6">
      <div className="max-w-5xl mx-auto">
        {/* Header card */}
        <div className="mb-8 rounded-3xl bg-gradient-to-r from-islamic-green via-emerald-500 to-teal-600 p-8 shadow-xl text-white relative overflow-hidden">
          <div className="absolute inset-0 bg-gradient-to-r from-white/10 to-transparent"></div>
          <div className="relative z-10">
          <div className="flex items-center justify-between">
            <div>
                <h1 className="text-3xl font-bold mb-2">📅 Calendar</h1>
                <p className="text-white/90 text-base">Manage your availability and bookings with ease</p>
              </div>
              <div className="flex items-center gap-3 bg-white/15 backdrop-blur-sm px-4 py-2 rounded-2xl border border-white/20">
                <button 
                  onClick={goPrev} 
                  className="p-2 rounded-xl bg-white/20 hover:bg-white/30 text-white transition-all duration-200 hover:scale-105"
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                  </svg>
                </button>
                <div className="px-4 py-2 text-base font-semibold bg-white/10 rounded-xl">{monthLabel}</div>
                <button 
                  onClick={goNext} 
                  className="p-2 rounded-xl bg-white/20 hover:bg-white/30 text-white transition-all duration-200 hover:scale-105"
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                  </svg>
                </button>
            </div>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Month grid */}
          <div className="lg:col-span-2 bg-white/90 backdrop-blur-sm border border-white/20 rounded-3xl p-4 lg:p-6 shadow-xl">
            {/* Calendar Legend */}
            <div className="flex items-center justify-between mb-6">
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 bg-gradient-to-r from-islamic-green to-emerald-500 rounded-xl flex items-center justify-center">
                  <svg className="w-4 h-4 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                  </svg>
                </div>
                <h2 className="text-lg font-bold text-gray-800">Monthly View</h2>
              </div>
              <div className="flex items-center gap-6 text-sm">
                <div className="flex items-center gap-2 bg-green-50 px-3 py-2 rounded-xl">
                  <div className="w-3 h-3 bg-green-500 rounded-full shadow-sm"></div>
                  <span className="text-green-700 font-medium">Available</span>
                </div>
                <div className="flex items-center gap-2 bg-red-50 px-3 py-2 rounded-xl">
                  <div className="w-3 h-3 bg-red-500 rounded-full shadow-sm"></div>
                  <span className="text-red-700 font-medium">Booked</span>
                </div>
                <div className="flex items-center gap-2 bg-amber-50 px-3 py-2 rounded-xl">
                  <div className="w-3 h-3 bg-islamic-gold rounded-full shadow-sm"></div>
                  <span className="text-amber-700 font-medium">Today</span>
                </div>
              </div>
            </div>
            
            <div className="grid grid-cols-7 gap-2 lg:gap-3 mb-4">
              {DAY_NAMES.map(d => (
                <div key={d} className="text-center font-bold text-xs lg:text-sm text-gray-600 bg-gray-50 py-2 lg:py-3 rounded-xl">
                  {d}
                </div>
              ))}
            </div>
            <div className="grid grid-cols-7 gap-2 lg:gap-3">
              {days.map((d, idx) => {
                if (!d) return <div key={idx} className="h-20 lg:h-24 rounded-2xl bg-gray-50/50 border-2 border-dashed border-gray-200" />
                
                const isToday = isSameDay(d, today)
                const isSelected = isSameDay(d, selected)
                const isPast = d < new Date(today.getFullYear(), today.getMonth(), today.getDate())
                
                // Check if this day has availability slots
                const dateKey = `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`
                const daySlots = monthAvailability[dateKey] || []
                const hasAvailability = daySlots.length > 0
                const availableSlots = daySlots.filter(slot => !slot.booked).length
                const bookedSlots = daySlots.filter(slot => slot.booked).length
                
                const baseCls = 'h-20 lg:h-24 rounded-2xl border-2 flex flex-col items-start justify-start p-2 lg:p-3 text-sm transition-all duration-200 relative group'
                const stateCls = isSelected
                  ? 'bg-gradient-to-br from-islamic-green/20 to-emerald-100 border-islamic-green text-islamic-green shadow-lg scale-105'
                  : 'bg-white border-gray-200 text-gray-800 hover:shadow-md hover:scale-102 hover:border-islamic-green/30'
                const todayRing = isToday && !isSelected ? 'ring-2 ring-islamic-gold shadow-lg' : ''
                const disabledCls = isPast ? 'opacity-50 cursor-not-allowed pointer-events-none' : 'cursor-pointer'
                
                return (
                  <button
                    aria-disabled={isPast}
                    key={d.toISOString()}
                    onClick={() => { if (!isPast) setSelected(d) }}
                    className={[baseCls, stateCls, todayRing, disabledCls].join(' ')}
                  >
                    <div className="flex items-center justify-between w-full">
                      <span className={`font-bold text-lg ${isToday ? 'text-islamic-gold' : ''}`}>
                        {d.getDate()}
                      </span>
                      {hasAvailability && (
                        <div className="flex items-center gap-1">
                          {availableSlots > 0 && (
                            <div className="flex items-center gap-1 bg-green-100 px-2 py-1 rounded-full">
                              <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                              <span className="text-xs text-green-700 font-bold">{availableSlots}</span>
                            </div>
                          )}
                          {bookedSlots > 0 && (
                            <div className="flex items-center gap-1 bg-red-100 px-2 py-1 rounded-full">
                              <div className="w-2 h-2 bg-red-500 rounded-full"></div>
                              <span className="text-xs text-red-700 font-bold">{bookedSlots}</span>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                    {hasAvailability && (
                      <div className="mt-2 text-xs text-gray-600 truncate w-full font-medium">
                        {availableSlots > 0 && `${availableSlots} available`}
                        {availableSlots > 0 && bookedSlots > 0 && ', '}
                        {bookedSlots > 0 && `${bookedSlots} booked`}
                      </div>
                    )}
                    {isToday && (
                      <div className="absolute -top-1 -right-1 w-3 h-3 bg-islamic-gold rounded-full shadow-sm"></div>
                    )}
                  </button>
                )
              })}
            </div>
          </div>

          {/* Slots and Calendly */}
          <div className="bg-white/90 backdrop-blur-sm border border-white/20 rounded-3xl p-4 lg:p-6 space-y-4 lg:space-y-6 shadow-xl">
            {/* Qari availability editor */}
            {role === USER_ROLES.QARI && (
              <div className="space-y-6 bg-gradient-to-br from-islamic-green/5 via-emerald-50 to-teal-50 p-6 rounded-2xl border border-islamic-green/20 shadow-lg">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-gradient-to-r from-islamic-green to-emerald-500 rounded-xl flex items-center justify-center">
                    <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
                    </svg>
                  </div>
                  <div>
                    <h2 className="text-lg font-bold text-gray-800">Add Availability</h2>
                    <p className="text-sm text-gray-600">Set your teaching schedule</p>
                  </div>
                </div>
                
                {/* Mode Selection */}
                <div className="space-y-3">
                  <label className="text-sm font-semibold text-gray-700">Availability Type</label>
                  <div className="grid grid-cols-2 gap-3">
                    <button
                      onClick={() => setAvailabilityMode('single')}
                      className={`p-4 rounded-xl text-sm font-semibold transition-all duration-200 ${
                        availabilityMode === 'single'
                          ? 'bg-gradient-to-r from-islamic-green to-emerald-500 text-white shadow-lg scale-105'
                          : 'bg-white text-gray-600 border-2 border-gray-200 hover:bg-gray-50 hover:border-islamic-green/30 hover:scale-102'
                      }`}
                    >
                      <div className="flex items-center gap-2">
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                        </svg>
                        Single Day
                      </div>
                    </button>
                    <button
                      onClick={() => setAvailabilityMode('weekly')}
                      className={`p-4 rounded-xl text-sm font-semibold transition-all duration-200 ${
                        availabilityMode === 'weekly'
                          ? 'bg-gradient-to-r from-islamic-green to-emerald-500 text-white shadow-lg scale-105'
                          : 'bg-white text-gray-600 border-2 border-gray-200 hover:bg-gray-50 hover:border-islamic-green/30 hover:scale-102'
                      }`}
                    >
                      <div className="flex items-center gap-2">
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 10h16M4 14h16M4 18h16" />
                        </svg>
                        Weekly Pattern
                      </div>
                    </button>
                  </div>
                </div>

                {/* Date Selection */}
                <div className="space-y-3">
                  <label className="text-sm font-semibold text-gray-700">
                    {availabilityMode === 'single' ? '📅 Select Date' : '📅 Starting Week'}
                  </label>
                  <input 
                    type="date" 
                    min={`${new Date().getFullYear()}-${String(new Date().getMonth() + 1).padStart(2, '0')}-${String(new Date().getDate()).padStart(2, '0')}`}
                    className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-islamic-green focus:border-islamic-green transition-all duration-200 bg-white shadow-sm" 
                    value={newSlot.date} 
                    onChange={(e)=>setNewSlot({...newSlot, date: e.target.value})} 
                  />
                </div>

                {/* Time Slot Selection */}
                <div className="space-y-3">
                  <label className="text-sm font-semibold text-gray-700">⏰ Select Time Slots (8AM - 10PM)</label>
                  <div className="max-h-64 overflow-y-auto border-2 border-gray-200 rounded-xl p-4 bg-gradient-to-br from-gray-50 to-white">
                    <div className="grid grid-cols-2 gap-3">
                      {timeSlots.map((slot) => {
                        const isSelected = selectedTimeSlots.includes(slot.value)
                        const isPast = newSlot.date === `${new Date().getFullYear()}-${String(new Date().getMonth() + 1).padStart(2, '0')}-${String(new Date().getDate()).padStart(2, '0')}` && 
                                      parseInt(slot.value.split(':')[0]) <= new Date().getHours()
                        
                        return (
                          <button
                            key={slot.value}
                            onClick={() => {
                              if (isPast) return // Don't allow selecting past slots
                              
                              if (isSelected) {
                                setSelectedTimeSlots(selectedTimeSlots.filter(t => t !== slot.value))
                              } else {
                                setSelectedTimeSlots([...selectedTimeSlots, slot.value])
                              }
                            }}
                            disabled={isPast}
                            className={`p-3 rounded-xl text-xs font-semibold transition-all duration-200 ${
                              isPast
                                ? 'bg-gray-200 text-gray-400 cursor-not-allowed opacity-50'
                                : isSelected
                                  ? 'bg-gradient-to-r from-islamic-green to-emerald-500 text-white shadow-lg scale-105'
                                  : 'bg-white text-gray-700 border-2 border-gray-200 hover:bg-gray-50 hover:border-islamic-green/30 hover:scale-102'
                            }`}
                          >
                            {slot.display}
                          </button>
                        )
                      })}
                    </div>
                  </div>
              <div className="space-y-2">
                    <div className="text-sm text-gray-600 bg-blue-50 p-3 rounded-xl border border-blue-200">
                      ⏰ Each slot is 1 hour long
                    </div>
                    {newSlot.date === `${new Date().getFullYear()}-${String(new Date().getMonth() + 1).padStart(2, '0')}-${String(new Date().getDate()).padStart(2, '0')}` && (
                      <div className="text-sm text-amber-700 bg-amber-50 p-3 rounded-xl border border-amber-200">
                        ⚠️ For today, only future time slots are selectable
                      </div>
                    )}
                    {selectedTimeSlots.length > 0 && (
                      <div className="text-sm text-green-700 bg-green-50 p-3 rounded-xl border border-green-200">
                        ✅ {selectedTimeSlots.length} slot{selectedTimeSlots.length > 1 ? 's' : ''} selected
                      </div>
                    )}
                  </div>
                </div>

                {/* Weekly Day Selection */}
                {availabilityMode === 'weekly' && (
                  <div className="space-y-3">
                    <label className="text-sm font-semibold text-gray-700">📅 Select Days</label>
                    <div className="grid grid-cols-7 gap-2">
                      {DAY_NAMES.map((day, index) => (
                        <button
                          key={day}
                          onClick={() => {
                            if (selectedDays.includes(index)) {
                              setSelectedDays(selectedDays.filter(d => d !== index))
                            } else {
                              setSelectedDays([...selectedDays, index])
                            }
                          }}
                          className={`p-3 text-xs font-bold rounded-xl transition-all duration-200 ${
                            selectedDays.includes(index)
                              ? 'bg-gradient-to-r from-islamic-green to-emerald-500 text-white shadow-lg scale-105'
                              : 'bg-white text-gray-600 border-2 border-gray-200 hover:bg-gray-50 hover:border-islamic-green/30 hover:scale-102'
                          }`}
                        >
                          {day}
                        </button>
                      ))}
                    </div>
                    <div className="text-sm text-gray-600 bg-purple-50 p-3 rounded-xl border border-purple-200">
                      📅 This will create slots for the next 4 weeks on selected days
                    </div>
                  </div>
                )}

                {/* Capacity - Fixed to 1 */}
                <div className="space-y-3">
                  <label className="text-sm font-semibold text-gray-700">👥 Student Capacity</label>
                  <div className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl text-sm bg-gradient-to-r from-gray-50 to-gray-100 text-gray-700 font-medium">
                    📚 1 student per slot (One-on-one teaching)
                  </div>
                </div>

                {/* Save Button */}
                <button 
                  onClick={saveAvailability} 
                  disabled={savingAvail} 
                  className={`w-full px-6 py-4 rounded-xl font-bold text-base transition-all duration-200 ${
                    savingAvail 
                      ? 'bg-gray-300 text-gray-500 cursor-not-allowed' 
                      : 'bg-gradient-to-r from-islamic-green to-emerald-500 text-white hover:from-green-600 hover:to-emerald-600 shadow-lg hover:shadow-xl hover:scale-105'
                  }`}
                >
                  {savingAvail ? (
                    <div className="flex items-center justify-center gap-2">
                      <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                      Saving...
                    </div>
                  ) : (
                    <div className="flex items-center justify-center gap-2">
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
                      </svg>
                      Add {selectedTimeSlots.length} Slot{selectedTimeSlots.length > 1 ? 's' : ''} {availabilityMode === 'single' ? 'for Selected Day' : 'for Weekly Pattern'}
                    </div>
                  )}
                </button>

                {/* Status Message */}
                {bookingMsg && (
                  <div className={`text-sm p-4 rounded-xl border-2 ${
                    bookingMsg.includes('✅') 
                      ? 'bg-green-50 text-green-700 border-green-200' 
                      : 'bg-red-50 text-red-700 border-red-200'
                  }`}>
                    <div className="flex items-center gap-2">
                      {bookingMsg.includes('✅') ? (
                        <svg className="w-5 h-5 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                        </svg>
                      ) : (
                        <svg className="w-5 h-5 text-red-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                        </svg>
                      )}
                      <span className="font-semibold">{bookingMsg}</span>
                    </div>
                  </div>
                )}

                <div className="text-sm text-gray-600 bg-gradient-to-r from-blue-50 to-indigo-50 p-4 rounded-xl border border-blue-200">
                  <div className="flex items-start gap-3">
                    <div className="w-6 h-6 bg-blue-500 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5">
                      <svg className="w-3 h-3 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                      </svg>
                    </div>
                    <div>
                      <div className="font-semibold text-blue-800 mb-1">💡 Pro Tip</div>
                      <div className="text-blue-700">
                        {availabilityMode === 'single' 
                          ? 'Select multiple time slots for the same day to cover your full availability.' 
                          : 'Weekly patterns are great for setting up regular teaching schedules with the same time slots.'}
                      </div>
                      <div className="text-blue-600 mt-2 text-xs">
                        ⏰ Time slots are from 8AM to 11PM. Only future dates and times are allowed.
                      </div>
                    </div>
                  </div>
                </div>

        {/* Show Created Slots for Selected Day */}
        {selectedSlots.length > 0 && (
          <div className="bg-gradient-to-br from-white to-gray-50 p-4 rounded-xl border-2 border-islamic-green/20 shadow-lg">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-sm font-bold text-gray-800 flex items-center gap-2">
                <div className="w-6 h-6 bg-islamic-green rounded-full flex items-center justify-center">
                  <svg className="w-3 h-3 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                </div>
                Your Slots for {selected.toDateString()}
              </h3>
              {role === USER_ROLES.QARI && (
                <button
                  onClick={() => {
                    const confirmed = window.confirm(`Are you sure you want to delete ALL ${selectedSlots.length} slots for ${selected.toDateString()}?`)
                    if (confirmed) {
                      selectedSlots.forEach(slot => {
                        if (slot.slot_id || slot.id) {
                          deleteSlot(slot.slot_id || slot.id)
                        }
                      })
                    }
                  }}
                  className="px-3 py-1 bg-red-500 text-white text-xs rounded-lg hover:bg-red-600 transition-colors duration-200 flex items-center gap-1"
                  title="Delete all slots for this day"
                >
                  <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                  </svg>
                  Delete All
                </button>
              )}
            </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {selectedSlots.map((slot, index) => (
                        <div key={index} className="bg-white border-2 border-gray-200 rounded-2xl p-4 shadow-lg hover:shadow-xl transition-all duration-300 hover:border-islamic-green/50 relative group">
                          {/* Header with time and status */}
                          <div className="flex items-center justify-between mb-3">
                            <div className="flex items-center space-x-2">
                              <div className="w-3 h-3 bg-islamic-green rounded-full"></div>
                              <span className="text-lg font-bold text-gray-800">
                                {slot.time}
                              </span>
                            </div>
                            <span className={`px-3 py-1 rounded-full text-xs font-semibold ${
                              slot.booked 
                                ? 'bg-red-100 text-red-800 border border-red-200' 
                                : 'bg-green-100 text-green-800 border border-green-200'
                            }`}>
                              {slot.booked ? '📚 Booked' : '✅ Available'}
                            </span>
                          </div>
                          
                          {/* Slot details */}
                          <div className="space-y-2">
                            <div className="flex items-center text-sm text-gray-600">
                              <svg className="w-4 h-4 mr-2 text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                              </svg>
                              <span>Duration: 1 hour</span>
                            </div>
                            <div className="flex items-center text-sm text-gray-600">
                              <svg className="w-4 h-4 mr-2 text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
                              </svg>
                              <span>Capacity: {slot.capacity} student{slot.capacity > 1 ? 's' : ''}</span>
                            </div>
                          </div>
                          
                          {/* Delete button for Qari */}
                          {role === USER_ROLES.QARI && (
                            <button
                              onClick={() => deleteSlot(slot.slot_id || slot.id)}
                              className="absolute top-3 right-3 w-8 h-8 bg-red-500 text-white rounded-full flex items-center justify-center hover:bg-red-600 transition-all duration-200 shadow-md hover:shadow-lg opacity-0 group-hover:opacity-100"
                              title="Delete slot"
                            >
                              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                              </svg>
                            </button>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Bulk Delete Section for Qari */}
            {role === USER_ROLES.QARI && (
              <div className="space-y-6 bg-gradient-to-br from-red-50 via-orange-50 to-yellow-50 p-6 rounded-2xl border border-red-200 shadow-lg">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-gradient-to-r from-red-500 to-orange-500 rounded-xl flex items-center justify-center">
                      <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                      </svg>
                    </div>
                    <div>
                      <h2 className="text-lg font-bold text-gray-800">Bulk Delete Slots</h2>
                      <p className="text-sm text-gray-600">Delete multiple slots at once</p>
                    </div>
                  </div>
                  <button
                    onClick={() => setBulkDeleteMode(!bulkDeleteMode)}
                    className={`px-4 py-2 rounded-xl font-semibold text-sm transition-all duration-200 ${
                      bulkDeleteMode
                        ? 'bg-red-500 text-white hover:bg-red-600'
                        : 'bg-white text-red-600 border-2 border-red-200 hover:bg-red-50'
                    }`}
                  >
                    {bulkDeleteMode ? 'Cancel' : 'Bulk Delete'}
                  </button>
                </div>

                {bulkDeleteMode && (
                  <div className="space-y-4">
                    {/* Delete Type Selection */}
                    <div className="space-y-3">
                      <label className="text-sm font-semibold text-gray-700">Delete Type</label>
                      <div className="grid grid-cols-3 gap-3">
                        <button
                          onClick={() => setBulkDeleteType('week')}
                          className={`p-3 rounded-xl text-sm font-semibold transition-all duration-200 ${
                            bulkDeleteType === 'week'
                              ? 'bg-gradient-to-r from-red-500 to-orange-500 text-white shadow-lg scale-105'
                              : 'bg-white text-gray-600 border-2 border-gray-200 hover:bg-gray-50 hover:border-red-300 hover:scale-102'
                          }`}
                        >
                          <div className="flex items-center gap-2">
                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                            </svg>
                            Whole Week
                          </div>
                        </button>
                        <button
                          onClick={() => setBulkDeleteType('range')}
                          className={`p-3 rounded-xl text-sm font-semibold transition-all duration-200 ${
                            bulkDeleteType === 'range'
                              ? 'bg-gradient-to-r from-red-500 to-orange-500 text-white shadow-lg scale-105'
                              : 'bg-white text-gray-600 border-2 border-gray-200 hover:bg-gray-50 hover:border-red-300 hover:scale-102'
                          }`}
                        >
                          <div className="flex items-center gap-2">
                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 7h.01M7 3h5c.512 0 1.024.195 1.414.586l7 7a2 2 0 010 2.828l-7 7a2 2 0 01-2.828 0l-7-7A1.994 1.994 0 013 12V7a4 4 0 014-4z" />
                            </svg>
                            Date Range
                          </div>
                        </button>
                        <button
                          onClick={() => setBulkDeleteType('multiple')}
                          className={`p-3 rounded-xl text-sm font-semibold transition-all duration-200 ${
                            bulkDeleteType === 'multiple'
                              ? 'bg-gradient-to-r from-red-500 to-orange-500 text-white shadow-lg scale-105'
                              : 'bg-white text-gray-600 border-2 border-gray-200 hover:bg-gray-50 hover:border-red-300 hover:scale-102'
                          }`}
                        >
                          <div className="flex items-center gap-2">
                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v10a2 2 0 002 2h8a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
                            </svg>
                            Multiple Days
                          </div>
                        </button>
                      </div>
                    </div>

                    {/* Week Delete */}
                    {bulkDeleteType === 'week' && (
                      <div className="space-y-3">
                        <label className="text-sm font-semibold text-gray-700">📅 Select Week Start Date</label>
                        <input 
                          type="date" 
                          min={`${new Date().getFullYear()}-${String(new Date().getMonth() + 1).padStart(2, '0')}-${String(new Date().getDate()).padStart(2, '0')}`}
                          className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-red-500 focus:border-red-500 transition-all duration-200 bg-white shadow-sm" 
                          value={weekStartDate} 
                          onChange={(e) => setWeekStartDate(e.target.value)} 
                        />
                        {weekStartDate && (
                          <div className="text-sm text-gray-600 bg-blue-50 p-3 rounded-xl border border-blue-200">
                            📅 This will delete ALL slots for the week starting {weekStartDate} to {new Date(new Date(weekStartDate).getTime() + 6 * 24 * 60 * 60 * 1000).toISOString().split('T')[0]}
                          </div>
                        )}
                      </div>
                    )}

                    {/* Date Range Delete */}
                    {bulkDeleteType === 'range' && (
                      <div className="space-y-3">
                        <label className="text-sm font-semibold text-gray-700">📅 Select Date Range</label>
                        <div className="grid grid-cols-2 gap-3">
                          <div>
                            <label className="block text-xs font-medium text-gray-600 mb-1">Start Date</label>
                            <input 
                              type="date" 
                              min={`${new Date().getFullYear()}-${String(new Date().getMonth() + 1).padStart(2, '0')}-${String(new Date().getDate()).padStart(2, '0')}`}
                              className="w-full px-3 py-2 border-2 border-gray-200 rounded-lg text-sm focus:ring-2 focus:ring-red-500 focus:border-red-500 transition-all duration-200 bg-white" 
                              value={deleteDateRange.start} 
                              onChange={(e) => setDeleteDateRange({...deleteDateRange, start: e.target.value})} 
                            />
                          </div>
                          <div>
                            <label className="block text-xs font-medium text-gray-600 mb-1">End Date</label>
                            <input 
                              type="date" 
                              min={deleteDateRange.start || new Date().toISOString().split('T')[0]}
                              className="w-full px-3 py-2 border-2 border-gray-200 rounded-lg text-sm focus:ring-2 focus:ring-red-500 focus:border-red-500 transition-all duration-200 bg-white" 
                              value={deleteDateRange.end} 
                              onChange={(e) => setDeleteDateRange({...deleteDateRange, end: e.target.value})} 
                            />
                          </div>
                        </div>
                        {deleteDateRange.start && deleteDateRange.end && (
                          <div className="text-sm text-gray-600 bg-blue-50 p-3 rounded-xl border border-blue-200">
                            📅 This will delete ALL slots from {deleteDateRange.start} to {deleteDateRange.end}
                          </div>
                        )}
                      </div>
                    )}

                    {/* Multiple Days Delete */}
                    {bulkDeleteType === 'multiple' && (
                      <div className="space-y-3">
                        <label className="text-sm font-semibold text-gray-700">📅 Select Multiple Dates</label>
                        <div className="max-h-48 overflow-y-auto border-2 border-gray-200 rounded-xl p-4 bg-gradient-to-br from-gray-50 to-white">
                          <div className="grid grid-cols-7 gap-2">
                            {Array.from({ length: 31 }, (_, i) => {
                              const date = new Date(currentMonth.getFullYear(), currentMonth.getMonth(), i + 1)
                              const dateString = date.toISOString().split('T')[0]
                              const isSelected = selectedDatesForDelete.includes(dateString)
                              const hasSlots = monthAvailability[dateString] && monthAvailability[dateString].length > 0
                              const isPast = date < new Date(new Date().setHours(0, 0, 0, 0))
                              
                              return (
                                <button
                                  key={i}
                                  onClick={() => {
                                    if (isPast) return
                                    if (isSelected) {
                                      setSelectedDatesForDelete(selectedDatesForDelete.filter(d => d !== dateString))
                                    } else {
                                      setSelectedDatesForDelete([...selectedDatesForDelete, dateString])
                                    }
                                  }}
                                  disabled={isPast}
                                  className={`p-2 text-xs font-bold rounded-lg transition-all duration-200 ${
                                    isPast
                                      ? 'bg-gray-200 text-gray-400 cursor-not-allowed opacity-50'
                                      : isSelected
                                        ? 'bg-gradient-to-r from-red-500 to-orange-500 text-white shadow-lg scale-105'
                                        : hasSlots
                                          ? 'bg-red-100 text-red-700 border-2 border-red-200 hover:bg-red-200 hover:scale-102'
                                          : 'bg-white text-gray-600 border-2 border-gray-200 hover:bg-gray-50 hover:border-red-300 hover:scale-102'
                                  }`}
                                >
                                  {i + 1}
                                  {hasSlots && <div className="w-1 h-1 bg-red-500 rounded-full mx-auto mt-1"></div>}
                                </button>
                              )
                            })}
                          </div>
                        </div>
                        {selectedDatesForDelete.length > 0 && (
                          <div className="text-sm text-gray-600 bg-blue-50 p-3 rounded-xl border border-blue-200">
                            📅 Selected {selectedDatesForDelete.length} date(s) for deletion
                          </div>
                        )}
                      </div>
                    )}

                    {/* Delete Button */}
                    <button 
                      onClick={bulkDeleteSlots} 
                      className="w-full px-6 py-4 rounded-xl font-bold text-base transition-all duration-200 bg-gradient-to-r from-red-500 to-orange-500 text-white hover:from-red-600 hover:to-orange-600 shadow-lg hover:shadow-xl hover:scale-105"
                    >
                      <div className="flex items-center justify-center gap-2">
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                        </svg>
                        Delete Selected Slots
                      </div>
                    </button>

                    {/* Warning Message */}
                    <div className="text-sm text-red-700 bg-red-50 p-4 rounded-xl border border-red-200">
                      <div className="flex items-start gap-3">
                        <div className="w-6 h-6 bg-red-500 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5">
                          <svg className="w-3 h-3 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L3.732 16.5c-.77.833.192 2.5 1.732 2.5z" />
                          </svg>
                        </div>
                        <div>
                          <div className="font-semibold text-red-800 mb-1">⚠️ Warning</div>
                          <div className="text-red-700">
                            This action cannot be undone. All selected slots will be permanently deleted.
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Student select qari */}
            {role === USER_ROLES.STUDENT && (
              <div className="space-y-4 bg-gradient-to-br from-blue-50 to-indigo-50 p-4 rounded-xl border border-blue-200">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <div className="w-2 h-2 bg-blue-500 rounded-full"></div>
                    <h2 className="text-sm font-semibold text-gray-800">Book with Qari</h2>
                  </div>
                  {selectedSlots.filter(s => s.booked).length > 0 && (
                    <button
                      onClick={() => {
                        const bookedSlots = selectedSlots.filter(s => s.booked)
                        const confirmed = window.confirm(`Are you sure you want to cancel ALL ${bookedSlots.length} bookings for ${selected.toDateString()}?`)
                        if (confirmed) {
                          bookedSlots.forEach(slot => {
                            if (slot.booking_id || slot.id) {
                              deleteBooking(slot.booking_id || slot.id)
                            }
                          })
                        }
                      }}
                      className="px-2 py-1 bg-orange-500 text-white text-xs rounded-lg hover:bg-orange-600 transition-colors duration-200 flex items-center gap-1"
                      title="Cancel all bookings for this day"
                    >
                      <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                      </svg>
                      Cancel All
                    </button>
                  )}
                </div>
                
                <div className="space-y-3">
                  <div>
                    <label className="block text-xs font-medium text-gray-700 mb-2">Select Your Teacher</label>
                    <select 
                      className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent" 
                      value={selectedQariId} 
                      onChange={(e)=>setSelectedQariId(e.target.value)}
                    >
                      <option value="">Choose a Qari...</option>
                      {qariList.map(q => (
                        <option key={q.id} value={q.id}>{q.name}</option>
                      ))}
                    </select>
                  </div>
                  
                  {selectedQariId && (
                    <div className="bg-white/70 p-3 rounded-lg border border-blue-100">
                      <div className="text-xs text-gray-600 mb-2">📅 Available Time Slots</div>
                      <div className="text-xs text-gray-500">
                        Click on any available time slot below to book with your selected Qari. 
                        Each slot is 1 hour long.
                      </div>
                  </div>
                  )}
                </div>
              </div>
            )}
            {/* Today's Slots */}
            <div className="bg-white/60 p-3 rounded-lg border border-gray-200">
              <h2 className="text-sm font-semibold text-gray-800 mb-2 flex items-center gap-2">
                <span className="w-2 h-2 bg-green-500 rounded-full"></span>
                Today's Available Slots
              </h2>
              <div className="flex flex-wrap gap-2">
                {todaySlots.length === 0 && (
                  <div className="text-xs text-gray-500 bg-gray-50 p-2 rounded-lg w-full text-center">
                    No availability today
                  </div>
                )}
                {todaySlots.map((s, i) => (
                  <div key={i} className={`px-3 py-2 rounded-lg border text-xs shadow-sm ${
                    s.booked 
                      ? 'bg-red-50 text-red-700 border-red-200' 
                      : 'bg-green-50 text-green-700 border-green-200'
                  }`}>
                    {s.time} - {s.time.split(':')[0]}:00
                    <div className="text-xs mt-1">
                      {s.booked ? '📚 Booked' : '✅ Available'}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Selected Day Slots */}
            <div className="bg-white/60 p-3 rounded-lg border border-gray-200">
              <h2 className="text-sm font-semibold text-gray-800 mb-2 flex items-center gap-2">
                <span className="w-2 h-2 bg-blue-500 rounded-full"></span>
                {selected.toDateString()} Slots
              </h2>
              <div className="flex flex-wrap gap-2">
                {selectedSlots.length === 0 && (
                  <div className="text-xs text-gray-500 bg-gray-50 p-2 rounded-lg w-full text-center">
                    {role === USER_ROLES.STUDENT 
                      ? 'No available slots for this day' 
                      : 'No slots scheduled for this day'}
                  </div>
                )}
                {selectedSlots.map((s, i) => (
                  <div key={i} className="relative group">
                    <button 
                      onClick={() => role === USER_ROLES.STUDENT && !s.booked ? holdSlot(s) : null}
                      disabled={s.booked}
                      className={`w-full px-3 py-2 rounded-lg border text-xs shadow-sm transition-all ${
                        s.booked
                          ? 'bg-red-50 text-red-700 border-red-200 cursor-not-allowed opacity-75'
                          : role === USER_ROLES.STUDENT
                            ? 'bg-blue-50 text-blue-700 border-blue-200 hover:bg-blue-100 hover:shadow-md cursor-pointer'
                            : 'bg-green-50 text-green-700 border-green-200 cursor-default'
                      }`}
                    >
                      {s.time} - {s.time.split(':')[0]}:00
                      <div className="text-xs mt-1">
                        {s.booked ? '📚 Booked' : role === USER_ROLES.STUDENT ? 'Click to book' : '✅ Available'}
                      </div>
                    </button>
                    {role === USER_ROLES.QARI && (
                      <button
                        onClick={() => deleteSlot(s.slot_id || s.id)}
                        className="absolute -top-2 -right-2 w-5 h-5 bg-red-500 text-white rounded-full flex items-center justify-center hover:bg-red-600 transition-colors duration-200"
                        title="Delete slot"
                      >
                        <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                        </svg>
                      </button>
                    )}
                    {role === USER_ROLES.STUDENT && s.booked && (
                      <button
                        onClick={() => deleteBooking(s.booking_id || s.id)}
                        className="absolute -top-2 -right-2 w-5 h-5 bg-orange-500 text-white rounded-full flex items-center justify-center hover:bg-orange-600 transition-colors duration-200"
                        title="Cancel booking"
                      >
                        <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                        </svg>
                  </button>
                    )}
                  </div>
                ))}
              </div>
              {bookingMsg && (
                <div className={`mt-3 text-xs p-2 rounded-lg ${
                  bookingMsg.includes('✅') || bookingMsg.includes('Hold placed')
                    ? 'bg-green-50 text-green-700 border border-green-200' 
                    : 'bg-red-50 text-red-700 border border-red-200'
                }`}>
                  {bookingMsg}
                </div>
              )}
            </div>

            <div className="pt-2 border-t border-gray-200">
              <label className="block text-xs text-gray-600 mb-1">Calendly URL (optional)</label>
              <input
                type="url"
                value={calendlyUrl}
                onChange={(e) => setCalendlyUrl(e.target.value)}
                placeholder="https://calendly.com/your-handle/30min"
                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-islamic-green focus:border-transparent"
              />
              {calendlyUrl && (
                <div className="mt-2">
                  <button onClick={openCalendly} className="px-3 py-1.5 rounded bg-islamic-green text-white text-xs hover:bg-islamic-green/90">Book via Calendly (Popup)</button>
                </div>
              )}
              {calendlyUrl && (
                <div className="mt-3">
                  <div className="aspect-video w-full border rounded-xl overflow-hidden shadow-sm">
                    <iframe
                      src={calendlyUrl}
                      title="Calendly"
                      style={{ width: '100%', height: '100%' }}
                      frameBorder="0"
                    />
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="mt-6 text-xs text-gray-500">
          Note: Availability and booking logic will be connected next (conflict-free scheduling, temporary bookings).
        </div>
      </div>
    </div>
  )
}


