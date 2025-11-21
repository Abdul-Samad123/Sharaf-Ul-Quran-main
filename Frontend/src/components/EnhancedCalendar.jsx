import { useState, useEffect, useMemo } from 'react'
import { ChevronLeft, ChevronRight, Search, Bell, Calendar as CalendarIcon, Clock, CheckCircle2, AlertCircle } from 'lucide-react'
import { getUserRole, USER_ROLES } from '../utils/roleUtils'

// --- Date Helper Functions ---

const getStartOfWeek = (date) => {
  const d = new Date(date)
  const day = d.getDay()
  const diff = d.getDate() - day + (day === 0 ? -6 : 1) // Adjust when day is sunday
  return new Date(d.setDate(diff))
}

const addDays = (date, days) => {
  const d = new Date(date)
  d.setDate(d.getDate() + days)
  return d
}

const isSameDay = (d1, d2) => {
  return d1.getFullYear() === d2.getFullYear() &&
    d1.getMonth() === d2.getMonth() &&
    d1.getDate() === d2.getDate()
}

const formatTime = (timeStr) => {
  // Expects "HH:MM:SS" or "HH:MM"
  const [h, m] = timeStr.split(':')
  const hour = parseInt(h)
  const ampm = hour >= 12 ? 'PM' : 'AM'
  const hour12 = hour % 12 || 12
  return `${hour12}:${m} ${ampm}`
}

const formatDateKey = (date) => {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
}

export default function EnhancedCalendar() {
  const [currentDate, setCurrentDate] = useState(new Date())
  const [weekStart, setWeekStart] = useState(getStartOfWeek(new Date()))
  const [availability, setAvailability] = useState({}) // Map: "YYYY-MM-DD" -> [slots]
  const [loading, setLoading] = useState(false)
  const [selectedQariId, setSelectedQariId] = useState('')
  const [qariList, setQariList] = useState([])
  const [bookingMsg, setBookingMsg] = useState('')
  const [showBookingModal, setShowBookingModal] = useState(false)
  const [selectedSlot, setSelectedSlot] = useState(null)

  const [viewMode, setViewMode] = useState('week') // 'week' | 'day'
  const [selectedDayIndex, setSelectedDayIndex] = useState(0) // 0-6 for Day View

  // Detect mobile on mount
  useEffect(() => {
    const checkMobile = () => {
      if (window.innerWidth < 768) {
        setViewMode('day')
      } else {
        setViewMode('week')
      }
    }
    checkMobile()
    window.addEventListener('resize', checkMobile)
    return () => window.removeEventListener('resize', checkMobile)
  }, [])

  // Update selected day index when week changes to keep it in range if needed
  // (Not strictly necessary if we just use weekDays[selectedDayIndex])

  const role = getUserRole()
  const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000'

  // ... (Data Fetching remains same) ...
  // Load Qaris (for students)
  useEffect(() => {
    const loadQaris = async () => {
      if (role !== USER_ROLES.STUDENT) return
      try {
        const token = localStorage.getItem('token')
        const res = await fetch(`${API_URL}/api/auth/users/Qari`, {
          headers: { Authorization: `Bearer ${token}` }
        })
        const data = await res.json()
        if (data.success) {
          const users = data.data.users || []
          setQariList(users)
          if (users.length > 0) {
            setSelectedQariId(users[0].user_id)
          }
        }
      } catch (err) {
        console.error('Error loading qaris:', err)
      }
    }
    loadQaris()
  }, [role])

  // Fetch Availability for the current week
  const fetchAvailability = async () => {
    setLoading(true)
    try {
      const token = localStorage.getItem('token')
      // Determine target Qari ID
      let targetQariId = selectedQariId
      if (role === USER_ROLES.QARI) {
        const user = JSON.parse(localStorage.getItem('user') || '{}')
        targetQariId = user.id || user.userId || user.user_id
      }

      if (!targetQariId) {
        setLoading(false)
        return
      }

      // We need to fetch for the month(s) covered by this week
      // For simplicity, we'll fetch the month of the weekStart
      // Ideally, we should check if the week spans two months and fetch both
      const year = weekStart.getFullYear()
      const month = weekStart.getMonth() + 1

      const res = await fetch(`${API_URL}/api/calendar/availability?year=${year}&month=${month}&qariId=${targetQariId}`, {
        headers: { Authorization: `Bearer ${token}` }
      })
      const data = await res.json()

      if (data.success) {
        const map = {}
        data.data.slots.forEach(slot => {
          const key = String(slot.slot_date).slice(0, 10)
          if (!map[key]) map[key] = []
          map[key].push(slot)
        })
        setAvailability(map)
      }
    } catch (err) {
      console.error('Error fetching availability:', err)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchAvailability()
  }, [weekStart, selectedQariId, role])

  // --- Event Handlers ---

  const handlePrevWeek = () => setWeekStart(addDays(weekStart, -7))
  const handleNextWeek = () => setWeekStart(addDays(weekStart, 7))
  const handleToday = () => {
    setWeekStart(getStartOfWeek(new Date()))
    // Also set selected day to today's index if in day view
    const today = new Date()
    const dayIndex = today.getDay() === 0 ? 6 : today.getDay() - 1
    setSelectedDayIndex(dayIndex)
  }

  const handleSlotClick = (slot, date) => {
    if (role !== USER_ROLES.STUDENT) return // Only students can book for now
    if (slot.booked) return

    setSelectedSlot({ ...slot, date })
    setShowBookingModal(true)
    setBookingMsg('')
  }

  const confirmBooking = async () => {
    if (!selectedSlot) return

    setBookingMsg('Processing...')
    try {
      const token = localStorage.getItem('token')
      const body = {
        qariId: Number(selectedQariId),
        slot_date: formatDateKey(selectedSlot.date),
        start_time: selectedSlot.start_time,
        end_time: selectedSlot.end_time
      }

      const res = await fetch(`${API_URL}/api/calendar/bookings/direct`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(body)
      })

      const data = await res.json()

      if (res.status === 401 || res.status === 403) {
        localStorage.removeItem('token')
        localStorage.removeItem('user')
        window.location.reload()
        return
      }

      if (data.success) {
        setBookingMsg('✅ Booking Confirmed!')
        setTimeout(() => {
          setShowBookingModal(false)
          fetchAvailability() // Refresh grid
        }, 1500)
      } else {
        setBookingMsg(`❌ Error: ${data.message}`)
      }
    } catch (err) {
      setBookingMsg(`❌ Network Error: ${err.message}`)
    }
  }

  // --- Render Helpers ---

  const weekDays = useMemo(() => {
    const days = []
    for (let i = 0; i < 7; i++) {
      days.push(addDays(weekStart, i))
    }
    return days
  }, [weekStart])

  const timeSlots = useMemo(() => {
    const times = []
    for (let i = 0; i < 24; i++) { // 0 to 23 (Full 24 hours)
      times.push(i)
    }
    return times
  }, [])

  const getSlotsForDayAndTime = (date, hour) => {
    const key = formatDateKey(date)
    const daySlots = availability[key] || []

    // Filter slots that start within this hour
    return daySlots.filter(slot => {
      const slotHour = parseInt(slot.start_time.split(':')[0])
      return slotHour === hour
    })
  }

  // Determine which days to show based on viewMode
  const daysToShow = viewMode === 'week' ? weekDays : [weekDays[selectedDayIndex]]

  return (
    <div className="min-h-screen bg-gray-50 p-2 md:p-6">
      <div className="max-w-7xl mx-auto bg-white rounded-2xl md:rounded-3xl shadow-sm border border-gray-100 overflow-hidden">

        {/* Header */}
        <div className="p-4 md:p-6 border-b border-gray-100 flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="w-full md:w-auto flex justify-between items-center">
            <div>
              <h1 className="text-xl md:text-2xl font-bold text-gray-900">Calendar</h1>
              <p className="text-xs md:text-sm text-gray-500">Let's learn something new today!</p>
            </div>
            {/* Mobile Search/Profile could go here if needed */}
          </div>

          {/* Search & Profile (Mock) */}
          <div className="flex items-center gap-4 w-full md:w-auto hidden md:flex">
            <div className="relative flex-1 md:w-64">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 w-4 h-4" />
              <input
                type="text"
                placeholder="Search"
                className="w-full pl-10 pr-4 py-2 rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-islamic-green/20"
              />
            </div>
            <button className="p-2 rounded-full hover:bg-gray-100 relative">
              <Bell className="w-5 h-5 text-gray-600" />
              <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-red-500 rounded-full border border-white"></span>
            </button>
          </div>
        </div>

        {/* Controls */}
        <div className="p-3 md:p-6 flex flex-col md:flex-row items-center justify-between gap-3">
          {/* Mobile: Compact Controls Row */}
          <div className="flex items-center justify-between w-full md:w-auto">
            <div className="flex items-center gap-2 bg-gray-100 p-1 rounded-lg md:rounded-xl">
              <button
                onClick={handleToday}
                className="px-3 py-1 md:px-4 md:py-1.5 text-xs md:text-sm font-medium bg-white text-gray-900 rounded-md md:rounded-lg shadow-sm"
              >
                Today
              </button>
            </div>

            <div className="flex items-center gap-2 md:gap-4">
              <button onClick={handlePrevWeek} className="p-1 md:p-2 hover:bg-gray-100 rounded-full">
                <ChevronLeft className="w-4 h-4 md:w-5 md:h-5 text-gray-600" />
              </button>
              <span className="text-sm md:text-lg font-semibold text-gray-900">
                {weekStart.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })} - {addDays(weekStart, 6).toLocaleDateString('en-US', { day: 'numeric' })}
              </span>
              <button onClick={handleNextWeek} className="p-1 md:p-2 hover:bg-gray-100 rounded-full">
                <ChevronRight className="w-4 h-4 md:w-5 md:h-5 text-gray-600" />
              </button>
            </div>
          </div>

          <div className="flex items-center gap-2 bg-gray-100 p-1 rounded-xl hidden md:flex">
            <button
              onClick={() => setViewMode('week')}
              className={`px-4 py-1.5 text-sm font-medium rounded-lg shadow-sm transition-all ${viewMode === 'week' ? 'bg-islamic-green text-white' : 'text-gray-500 hover:text-gray-900'}`}
            >
              Week
            </button>
            <button
              onClick={() => setViewMode('day')}
              className={`px-4 py-1.5 text-sm font-medium rounded-lg shadow-sm transition-all ${viewMode === 'day' ? 'bg-islamic-green text-white' : 'text-gray-500 hover:text-gray-900'}`}
            >
              Day
            </button>
          </div>
        </div>

        {/* Mobile Day Selector */}
        {viewMode === 'day' && (
          <div className="px-3 pb-3 flex overflow-x-auto gap-2 no-scrollbar md:hidden">
            {weekDays.map((day, i) => (
              <button
                key={i}
                onClick={() => setSelectedDayIndex(i)}
                className={`flex-shrink-0 flex flex-col items-center justify-center w-12 h-12 rounded-lg border transition-all ${i === selectedDayIndex
                    ? 'bg-islamic-green text-white border-islamic-green shadow-md'
                    : 'bg-white text-gray-600 border-gray-200'
                  }`}
              >
                <span className="text-[9px] uppercase font-medium opacity-80">{day.toLocaleDateString('en-US', { weekday: 'short' })}</span>
                <span className="text-base font-bold leading-none">{day.getDate()}</span>
              </button>
            ))}
          </div>
        )}

        {/* Student: Qari Selector */}
        {role === USER_ROLES.STUDENT && (
          <div className="px-3 md:px-6 pb-3 md:pb-4">
            <div className="flex flex-col md:flex-row md:items-center gap-1 md:gap-2">
              <label className="text-xs md:text-sm font-medium text-gray-700">Select Qari:</label>
              <select
                value={selectedQariId}
                onChange={(e) => setSelectedQariId(e.target.value)}
                className="px-3 py-2 rounded-lg border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-islamic-green/20 w-full md:w-auto"
              >
                {qariList.map(q => (
                  <option key={q.user_id} value={q.user_id}>{q.full_name}</option>
                ))}
              </select>
            </div>
          </div>
        )}

        {/* Grid */}
        <div className="border-t border-gray-100 overflow-x-auto">
          <div className={`min-w-full ${viewMode === 'week' ? 'min-w-[800px]' : ''}`}>
            {/* Header Row */}
            <div className={`grid ${viewMode === 'week' ? 'grid-cols-8' : 'grid-cols-[40px_1fr]'} border-b border-gray-100`}>
              <div className="p-2 md:p-4 text-center text-xs font-medium text-gray-400 border-r border-gray-100 flex items-center justify-center">
                <Clock className="w-3 h-3 md:w-4 md:h-4" />
              </div>
              {daysToShow.map((day, i) => (
                <div key={i} className={`p-2 md:p-4 text-center border-r border-gray-100 last:border-r-0 ${isSameDay(day, new Date()) ? 'bg-green-50' : ''}`}>
                  <div className="text-[10px] md:text-xs font-medium text-gray-500 uppercase mb-0.5 md:mb-1">
                    {day.toLocaleDateString('en-US', { weekday: 'long' })}
                  </div>
                  <div className={`text-base md:text-lg font-bold ${isSameDay(day, new Date()) ? 'text-islamic-green' : 'text-gray-900'}`}>
                    {day.getDate()}
                  </div>
                </div>
              ))}
            </div>

            {/* Time Rows */}
            <div className="max-h-[500px] md:max-h-[600px] overflow-y-auto">
              {timeSlots.map((hour) => (
                <div key={hour} className={`grid ${viewMode === 'week' ? 'grid-cols-8 min-h-[50px]' : 'grid-cols-[40px_1fr] min-h-[30px]'} border-b border-gray-50`}>
                  {/* Time Label */}
                  <div className="p-0.5 text-center text-[9px] md:text-xs font-medium text-gray-400 border-r border-gray-100 flex items-center justify-center leading-none">
                    {hour === 0 ? '12am' : hour === 12 ? '12pm' : hour > 12 ? `${hour - 12}pm` : `${hour}am`}
                  </div>

                  {/* Day Cells */}
                  {daysToShow.map((day, i) => (
                    <div key={i} className="relative border-r border-gray-100 last:border-r-0 p-0.5 group hover:bg-gray-50 transition-colors">
                      {getSlotsForDayAndTime(day, hour).map((slot, idx) => (
                        <button
                          key={idx}
                          onClick={() => handleSlotClick(slot, day)}
                          disabled={slot.booked && role === USER_ROLES.STUDENT}
                          className={`w-full h-full p-0.5 rounded text-left text-[9px] md:text-[10px] transition-all shadow-sm border flex items-center gap-1 ${slot.booked
                            ? 'bg-red-50 border-red-100 text-red-700 cursor-not-allowed'
                            : 'bg-islamic-gold/10 border-islamic-gold/30 text-amber-900 hover:bg-islamic-gold/20 cursor-pointer'
                            }`}
                        >
                          <span className="font-bold truncate leading-none">
                            {formatTime(slot.start_time)}
                          </span>
                          <span className="truncate opacity-80 hidden sm:block leading-none">
                            {slot.booked ? 'Booked' : 'Open'}
                          </span>
                        </button>
                      ))}
                    </div>
                  ))}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Booking Modal */}
      {showBookingModal && selectedSlot && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-xl max-w-md w-full p-6 animate-in fade-in zoom-in duration-200">
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-xl font-bold text-gray-900">Confirm Booking</h3>
              <button onClick={() => setShowBookingModal(false)} className="text-gray-400 hover:text-gray-600">
                ✕
              </button>
            </div>

            <div className="bg-gray-50 rounded-xl p-4 mb-6 space-y-3">
              <div className="flex items-center gap-3">
                <CalendarIcon className="w-5 h-5 text-islamic-green" />
                <div>
                  <div className="text-xs text-gray-500">Date</div>
                  <div className="font-medium text-gray-900">
                    {selectedSlot.date.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })}
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <Clock className="w-5 h-5 text-islamic-green" />
                <div>
                  <div className="text-xs text-gray-500">Time</div>
                  <div className="font-medium text-gray-900">
                    {formatTime(selectedSlot.start_time)} - {formatTime(selectedSlot.end_time)}
                  </div>
                </div>
              </div>
            </div>

            {bookingMsg && (
              <div className={`mb-6 p-3 rounded-lg text-sm flex items-center gap-2 ${bookingMsg.includes('✅') ? 'bg-green-50 text-green-700' : 'bg-red-50 text-red-700'}`}>
                {bookingMsg.includes('✅') ? <CheckCircle2 className="w-4 h-4" /> : <AlertCircle className="w-4 h-4" />}
                {bookingMsg}
              </div>
            )}

            <div className="flex gap-3">
              <button
                onClick={() => setShowBookingModal(false)}
                className="flex-1 px-4 py-2.5 border border-gray-200 text-gray-700 font-medium rounded-xl hover:bg-gray-50 transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={confirmBooking}
                className="flex-1 px-4 py-2.5 bg-islamic-green text-white font-medium rounded-xl hover:bg-emerald-600 transition-colors shadow-lg shadow-green-200"
              >
                Confirm Booking
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
