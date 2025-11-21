import React, { useState, useEffect } from 'react'
import { Calendar, Clock, User, MapPin, Star, Search, Filter, BookOpen, Users, ChevronRight, Eye, X, Settings, ChevronLeft, ChevronRight as ChevronRightIcon, Plus, CheckCircle, Bookmark } from 'lucide-react'
import { USER_ROLES } from '../utils/roleUtils'

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000'

const CalendlyCalendar = () => {
  const [role, setRole] = useState('')
  const [userInfo, setUserInfo] = useState(null)
  const [qariList, setQariList] = useState([])
  const [selectedQari, setSelectedQari] = useState(null)
  const [calendlyUrl, setCalendlyUrl] = useState('')
  const [showCalendlyModal, setShowCalendlyModal] = useState(false)
  const [loading, setLoading] = useState(false)
  const [message, setMessage] = useState('')
  const [selectedDate, setSelectedDate] = useState('')
  const [selectedTime, setSelectedTime] = useState('')
  const [availableSlots, setAvailableSlots] = useState([])
  const [allQarisAvailability, setAllQarisAvailability] = useState({})
  const [currentMonth, setCurrentMonth] = useState(new Date())
  const [viewMode, setViewMode] = useState('calendar') // 'calendar' or 'list'
  const [selectedCalendarDate, setSelectedCalendarDate] = useState(null)
  const [showQariSelector, setShowQariSelector] = useState(false)
  const [searchTerm, setSearchTerm] = useState('')
  const [selectedQariFilter, setSelectedQariFilter] = useState('all')
  const [showBookingModal, setShowBookingModal] = useState(false)
  const [selectedSlot, setSelectedSlot] = useState(null)
  const [bookingLoading, setBookingLoading] = useState(false)

  useEffect(() => {
    // Try multiple possible keys for user role
    let userRole = localStorage.getItem('userRole')
    const possibleRoleKeys = ['userRole', 'role', 'user_role', 'userType', 'user_type']
    
    for (const key of possibleRoleKeys) {
      const stored = localStorage.getItem(key)
      if (stored) {
        userRole = stored
        break
      }
    }
    
    // Try multiple possible keys for user info
    let user = null
    const possibleKeys = ['userInfo', 'user', 'currentUser', 'authUser']
    
    for (const key of possibleKeys) {
      const stored = localStorage.getItem(key)
      if (stored) {
        try {
          const parsed = JSON.parse(stored)
          if (parsed && (parsed.role || parsed.userType || parsed.user_type)) {
            user = parsed
            if (!userRole) {
              userRole = parsed.role || parsed.userType || parsed.user_type
            }
            break
          }
        } catch (e) {
          console.log(`Failed to parse ${key}:`, e)
        }
      }
    }
    
    // If no user found, create a basic user object from available data
    if (!user) {
      user = {
        id: localStorage.getItem('userId') || localStorage.getItem('id') || localStorage.getItem('user_id'),
        name: localStorage.getItem('userName') || localStorage.getItem('name'),
        email: localStorage.getItem('userEmail') || localStorage.getItem('email'),
        role: userRole
      }
    }
    
    // If we have a token but no role, assume user is authenticated and set a default role
    const token = localStorage.getItem('token')
    if (token && !userRole) {
      userRole = USER_ROLES.STUDENT // Default to student if we have a token but no role
    }
    
    console.log('Extracted user info:', user)
    console.log('Detected role:', userRole)
    setRole(userRole)
    setUserInfo(user)
    
    if (userRole === USER_ROLES.STUDENT) {
      loadQaris()
    } else if (userRole === USER_ROLES.QARI) {
      loadQariCalendlyInfo()
    }
  }, [])

  const loadQaris = async () => {
    try {
      setLoading(true)
      const token = localStorage.getItem('token')
      const res = await fetch(`${API_URL}/api/auth/users/Qari`, {
        headers: { Authorization: `Bearer ${token}` }
      })
      
      console.log('Response status:', res.status)
      console.log('Response ok:', res.ok)
      
      const data = await res.json()
      console.log('Response data:', data)
      
      if (res.ok && data.success) {
        const qaris = data.data?.users || data.data || []
        setQariList(qaris)
        setMessage('✅ Qaris loaded successfully!')
        loadAllQarisAvailability(qaris)
      } else {
        setMessage('❌ Failed to load Qaris')
      }
    } catch (error) {
      console.error('Error loading Qaris:', error)
      setMessage(`❌ Error loading Qaris: ${error.message}`)
    } finally {
      setLoading(false)
    }
  }

  const loadAllQarisAvailability = async (qaris) => {
    try {
      // Safety check: ensure qaris is an array
      if (!Array.isArray(qaris)) {
        console.error('Qaris is not an array:', qaris)
        return
      }
      
      const token = localStorage.getItem('token')
      const year = currentMonth.getFullYear()
      const month = currentMonth.getMonth() + 1 // API expects 1-based month
      
      const availabilityPromises = qaris.map(async (qari) => {
        try {
          const qariId = qari.user_id || qari.id
          const qariName = qari.full_name || qari.name
          
          const res = await fetch(`${API_URL}/api/calendar/availability?qariId=${qariId}&year=${year}&month=${month}`, {
            headers: { Authorization: `Bearer ${token}` }
          })
          const data = await res.json()
          console.log(`API response for Qari ${qariName}:`, data)
          if (res.ok && data.success) {
            const availability = data.data?.slots || data.data?.availability || data.data || []
            console.log(`Found ${availability.length} slots for ${qariName}`)
            return {
              qariId: qariId,
              qariName: qariName,
              availability: availability
            }
          }
          return { qariId: qariId, qariName: qariName, availability: [] }
        } catch (error) {
          const qariName = qari.full_name || qari.name
          console.error(`Error loading availability for ${qariName}:`, error)
          return { qariId: qari.user_id || qari.id, qariName: qariName, availability: [] }
        }
      })
      
      const results = await Promise.all(availabilityPromises)
      const availabilityMap = {}
      results.forEach(result => {
        availabilityMap[result.qariId] = result
      })
      
      setAllQarisAvailability(availabilityMap)
      console.log('All Qaris availability loaded:', availabilityMap)
    } catch (error) {
      console.error('Error loading all Qaris availability:', error)
    }
  }

  const loadQariCalendlyInfo = async () => {
    try {
      setLoading(true)
      const token = localStorage.getItem('token')
      const res = await fetch(`${API_URL}/api/calendly/qari-info`, {
        headers: { Authorization: `Bearer ${token}` }
      })
      const data = await res.json()
      if (res.ok && data.success) {
        setMessage('✅ Ready to manage bookings!')
        console.log('User Calendly config:', data.data)
      } else {
        setMessage('✅ Ready to manage bookings!')
        loadCalendlyScript()
      }
    } catch (error) {
      console.error('Error loading Qari info:', error)
      setMessage('✅ Ready to manage bookings!')
      loadCalendlyScript()
    } finally {
      setLoading(false)
    }
  }

  const loadCalendlyScript = () => {
    if (window.Calendly) return
    
    const script = document.createElement('script')
    script.src = 'https://assets.calendly.com/assets/external/widget.js'
    script.async = true
    document.body.appendChild(script)
  }

  const handleQariSelect = (qari) => {
    setSelectedQari(qari)
    setCalendlyUrl(qari.calendly_url || '')
    setSelectedDate('')
    setSelectedTime('')
    setAvailableSlots([])
    if (qari.calendly_url) {
      setMessage('✅ Qari selected. Choose a date and time to book.')
    } else {
      setMessage('⚠️ This Qari has not set up their Calendly link yet.')
    }
  }

  const loadAvailableSlots = async (qariId, date) => {
    try {
      setLoading(true)
      const token = localStorage.getItem('token')
      const res = await fetch(`${API_URL}/api/calendar/availability?qariId=${qariId}&startDate=${date}&endDate=${date}`, {
        headers: { Authorization: `Bearer ${token}` }
      })
      const data = await res.json()
      if (res.ok && data.success) {
        // Filter only available slots (not fully booked)
        const availableSlots = (data.data.availability || []).filter(slot => 
          slot.booked_count < slot.capacity
        )
        setAvailableSlots(availableSlots)
        setMessage(`Found ${availableSlots.length} available slots for ${date}`)
      } else {
        setMessage('❌ Failed to load available slots')
        setAvailableSlots([])
      }
    } catch (error) {
      console.error('Error loading slots:', error)
      setMessage('❌ Error loading available slots')
      setAvailableSlots([])
    } finally {
      setLoading(false)
    }
  }

  const handleDateChange = (date) => {
    setSelectedDate(date)
    setSelectedTime('')
    if (selectedQari && date) {
      loadAvailableSlots(selectedQari.user_id || selectedQari.id, date)
    }
  }

  const handleTimeSelect = (time) => {
    setSelectedTime(time)
  }

  const navigateMonth = (direction) => {
    const newMonth = new Date(currentMonth)
    newMonth.setMonth(currentMonth.getMonth() + direction)
    setCurrentMonth(newMonth)
    if (qariList.length > 0) {
      loadAllQarisAvailability(qariList)
    }
  }

  const getAvailabilityForDate = (date) => {
    // Fix timezone issue by using local date format
    const year = date.getFullYear()
    const month = String(date.getMonth() + 1).padStart(2, '0')
    const day = String(date.getDate()).padStart(2, '0')
    const dateStr = `${year}-${month}-${day}`
    
    const allSlots = []
    
    Object.values(allQarisAvailability).forEach(qariData => {
      if (qariData.availability && Array.isArray(qariData.availability)) {
        const slotsForDate = qariData.availability.filter(slot => {
          const slotDate = slot.slot_date || slot.date
          // Convert UTC date to local date string for comparison
          let slotDateStr = slotDate
          if (slotDate && slotDate.includes('T')) {
            // If it's a UTC date string, convert to local date
            const utcDate = new Date(slotDate)
            const year = utcDate.getFullYear()
            const month = String(utcDate.getMonth() + 1).padStart(2, '0')
            const day = String(utcDate.getDate()).padStart(2, '0')
            slotDateStr = `${year}-${month}-${day}`
          }
          // Backend now only returns available slots, so no need to check booking status
          console.log('Comparing dates:', slotDateStr, '===', dateStr)
          return slotDateStr === dateStr
        })
        
      slotsForDate.forEach(slot => {
        allSlots.push({
          ...slot,
          qariId: qariData.qariId,
          qariName: slot.qari_name || qariData.qariName
        })
      })
      }
    })
    
    console.log('Available slots for date:', dateStr, 'Found:', allSlots.length, 'slots')
    console.log('All Qaris availability data:', allQarisAvailability)
    return allSlots.sort((a, b) => a.start_time.localeCompare(b.start_time))
  }

  const handleDateClick = (date) => {
    // Fix timezone issue by using local date format
    const year = date.getFullYear()
    const month = String(date.getMonth() + 1).padStart(2, '0')
    const day = String(date.getDate()).padStart(2, '0')
    const dateStr = `${year}-${month}-${day}`
    
    setSelectedDate(dateStr)
    setSelectedTime('')
    setSelectedCalendarDate(date)
    
    // Get slots for the selected date
    const slots = getAvailabilityForDate(date)
    console.log('Selected date:', dateStr, 'Available slots:', slots)
    console.log('Original date object:', date)
    
    if (slots.length > 0) {
    setAvailableSlots(slots)
      setMessage(`✅ Found ${slots.length} available slot${slots.length !== 1 ? 's' : ''} for ${dateStr}`)
    } else {
      setAvailableSlots([])
      setMessage(`ℹ️ No available slots for ${dateStr}`)
    }
    
    // Clear message after 5 seconds
    setTimeout(() => {
      setMessage('')
    }, 5000)
  }

  const handleSlotSelect = (slot) => {
    // Check if slot is full
    if ((slot.booked_count || 0) >= (slot.capacity || 1)) {
      setMessage('❌ This slot is already full. Please select another time.')
      setTimeout(() => {
        setMessage('')
      }, 5000)
      return
    }
    
    setSelectedSlot(slot)
    setShowBookingModal(true)
  }

  const confirmBooking = async () => {
    if (!selectedSlot) return
    
    try {
      setBookingLoading(true)
      const token = localStorage.getItem('token')
      const userInfo = JSON.parse(localStorage.getItem('user') || '{}')
      
      console.log('Token exists:', !!token)
      console.log('User info:', userInfo)
      
      const bookingData = {
        qariId: selectedSlot.qariId,
        slot_date: selectedSlot.slot_date,
        start_time: selectedSlot.start_time
      }
      
      console.log('Creating booking:', bookingData)
      console.log('Selected slot data:', selectedSlot)
      
      const response = await fetch(`${API_URL}/api/calendar/bookings/hold`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(bookingData)
      })
      
      const result = await response.json()
      
      console.log('Booking response status:', response.status)
      console.log('Booking response data:', result)
      
      if (response.ok && result.success) {
        setMessage('✅ Booking confirmed successfully!')
        setShowBookingModal(false)
        setSelectedSlot(null)
        
        // Refresh the calendar to show updated availability
        loadAllQarisAvailability(qariList)
        
        // Notify other components (like BookingManager) that a booking was made
        window.dispatchEvent(new CustomEvent('bookingCreated', {
          detail: { booking: result.data?.booking }
        }))
        
        // Clear message after 5 seconds
        setTimeout(() => {
          setMessage('')
        }, 5000)
      } else {
        console.error('Booking failed with status:', response.status)
        console.error('Error response:', result)
        setMessage(`❌ Booking failed: ${result.message || 'Unknown error'}`)
        setTimeout(() => {
          setMessage('')
        }, 5000)
      }
    } catch (error) {
      console.error('Booking error:', error)
      setMessage('❌ Booking failed: Network error')
      setTimeout(() => {
        setMessage('')
      }, 5000)
    } finally {
      setBookingLoading(false)
    }
  }

  const openCalendlyBooking = () => {
    if (calendlyUrl) {
      setShowCalendlyModal(true)
    } else {
      setMessage('❌ No Calendly link available for this Qari')
    }
  }

  const renderCalendar = () => {
    const year = currentMonth.getFullYear()
    const month = currentMonth.getMonth()
    const firstDay = new Date(year, month, 1)
    const lastDay = new Date(year, month + 1, 0)
    const daysInMonth = lastDay.getDate()
    const startingDayOfWeek = firstDay.getDay()
    
    const days = []
    
    // Add empty cells for days before the first day of the month
    for (let i = 0; i < startingDayOfWeek; i++) {
      days.push(<div key={`empty-${i}`} className="h-24"></div>)
    }
    
    // Add days of the month
    for (let day = 1; day <= daysInMonth; day++) {
      const date = new Date(year, month, day)
      // Fix timezone issue by using local date format
      const yearStr = date.getFullYear()
      const monthStr = String(date.getMonth() + 1).padStart(2, '0')
      const dayStr = String(date.getDate()).padStart(2, '0')
      const dateStr = `${yearStr}-${monthStr}-${dayStr}`
      
      const isToday = date.toDateString() === new Date().toDateString()
      const isPast = date < new Date().setHours(0, 0, 0, 0)
      const slotsForDate = getAvailabilityForDate(date)
      const hasAvailability = slotsForDate.length > 0
      
      console.log(`Date ${dateStr}: Found ${slotsForDate.length} slots`)
      
      days.push(
        <div
          key={day}
          className={`h-24 p-2 border border-gray-200 transition-all duration-200 ${
            isPast 
              ? 'bg-gray-50 text-gray-400 cursor-not-allowed' 
              : selectedDate === dateStr
                ? 'bg-blue-100 border-blue-400 shadow-md'
                : hasAvailability
                  ? 'bg-white cursor-pointer hover:bg-green-50 hover:border-green-300 hover:shadow-sm'
                  : 'bg-white'
          } ${isPast ? 'opacity-50' : ''}`}
          onClick={() => !isPast && handleDateClick(date)}
        >
          <div className={`text-sm font-medium ${
            isToday ? 'text-blue-600 font-bold' : 'text-gray-800'
          }`}>
            {day}
          </div>
          {hasAvailability && !isPast && (
            <div className="mt-1">
              <div className="text-xs text-green-600 font-medium">
                {slotsForDate.length} slot{slotsForDate.length !== 1 ? 's' : ''}
              </div>
              <div className="text-xs text-gray-500 truncate">
                {slotsForDate.slice(0, 2).map(slot => slot.qariName).join(', ')}
                {slotsForDate.length > 2 && '...'}
              </div>
            </div>
          )}
          {!hasAvailability && !isPast && (
            <div className="mt-1">
              <div className="text-xs text-gray-400">No slots</div>
            </div>
          )}
        </div>
      )
    }
    
    return days
  }

  const generateCalendlyLink = async () => {
    try {
      setLoading(true)
      const token = localStorage.getItem('token')
      const qariId = userInfo?.id || userInfo?.userId || userInfo?.user_id
      const qariName = userInfo?.name || userInfo?.full_name || 'Qari'
      const qariEmail = userInfo?.email || 'qari@example.com'
      
      const res = await fetch(`${API_URL}/api/calendly/schedule-link`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          qariId: qariId,
          qariName: qariName,
          qariEmail: qariEmail,
          studentName: 'Student',
          studentEmail: 'student@example.com'
        })
      })
      const data = await res.json()
      if (res.ok && data.success) {
        setCalendlyUrl(data.data.schedulingUrl)
        setMessage('✅ Booking link generated successfully!')
      } else {
        setMessage('❌ Failed to generate booking link')
      }
    } catch (error) {
      console.error('Error generating booking link:', error)
      setMessage('❌ Error generating booking link')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-100">
      {/* Professional Header */}
      <div className="bg-white shadow-lg border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-20">
            <div className="flex items-center space-x-4">
              <div className="w-12 h-12 bg-gradient-to-r from-blue-600 to-indigo-600 rounded-xl flex items-center justify-center shadow-lg">
                <Calendar className="w-6 h-6 text-white" />
          </div>
              <div>
                <h1 className="text-2xl font-bold text-gray-900">Qari Availability Calendar</h1>
                <p className="text-sm text-gray-600">Professional booking system for Quran lessons</p>
        </div>
                </div>
            <div className="flex items-center space-x-4">
              <div className="flex items-center space-x-2 bg-green-50 px-3 py-2 rounded-lg border border-green-200">
                <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></div>
                <span className="text-sm font-medium text-green-700">Live System</span>
                  </div>
                      <button
                onClick={() => setViewMode(viewMode === 'calendar' ? 'list' : 'calendar')}
                className="flex items-center space-x-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors shadow-sm"
              >
                {viewMode === 'calendar' ? (
                  <>
                    <Bookmark className="w-4 h-4" />
                    <span>List View</span>
                  </>
                ) : (
                  <>
                    <Calendar className="w-4 h-4" />
                    <span>Calendar View</span>
                  </>
                )}
                      </button>
                    </div>
                        </div>
                    </div>
                  </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">

        {/* Professional Dashboard Layout */}
        <div className="grid grid-cols-1 xl:grid-cols-4 gap-8">
          {/* Left Sidebar - Qari Selection */}
          <div className="xl:col-span-1">
            <div className="bg-white rounded-2xl shadow-lg border border-gray-200 p-6 sticky top-8">
              <div className="flex items-center space-x-3 mb-6">
                <div className="w-10 h-10 bg-gradient-to-r from-blue-500 to-indigo-600 rounded-lg flex items-center justify-center">
                  <User className="w-5 h-5 text-white" />
                </div>
                            <div>
                  <h2 className="text-xl font-bold text-gray-900">Select Qari</h2>
                  <p className="text-sm text-gray-600">Choose your preferred teacher</p>
                            </div>
                          </div>

              {/* Search Qaris */}
              <div className="relative mb-4">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={18} />
                <input
                  type="text"
                  placeholder="Search Qaris..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full pl-10 pr-4 py-3 border border-gray-200 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
                        </div>

              {/* Qari List */}
              <div className="space-y-3 max-h-96 overflow-y-auto">
                {loading ? (
                  <div className="flex items-center justify-center py-8">
                    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
                  </div>
                ) : (
                  qariList
                    .filter(qari => 
                      qari.full_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                      qari.email?.toLowerCase().includes(searchTerm.toLowerCase())
                    )
                    .map((qari) => (
                      <div
                        key={qari.user_id || qari.id}
                        onClick={() => handleQariSelect(qari)}
                        className={`p-4 border-2 rounded-xl cursor-pointer transition-all duration-200 hover:shadow-md ${
                          selectedQari?.user_id === qari.user_id || selectedQari?.id === qari.id
                            ? 'border-blue-500 bg-blue-50'
                            : 'border-gray-200 hover:border-blue-300'
                        }`}
                      >
                        <div className="flex items-center space-x-3">
                          <div className="w-10 h-10 bg-gradient-to-r from-green-500 to-emerald-600 rounded-full flex items-center justify-center">
                            <User className="w-5 h-5 text-white" />
                          </div>
                          <div className="flex-1 min-w-0">
                            <h3 className="font-semibold text-gray-900 truncate">{qari.full_name || qari.name}</h3>
                            <p className="text-sm text-gray-600 truncate">{qari.email}</p>
                            <div className="flex items-center space-x-1 mt-1">
                              <Star className="w-3 h-3 text-yellow-500 fill-current" />
                              <span className="text-xs text-gray-500">4.8 (24 reviews)</span>
                          </div>
                    </div>
                          {(selectedQari?.user_id === qari.user_id || selectedQari?.id === qari.id) && (
                            <CheckCircle className="w-5 h-5 text-blue-500" />
                    )}
                  </div>
                      </div>
                    ))
                )}
              </div>
                </div>
                  </div>

          {/* Main Content Area */}
          <div className="xl:col-span-3">
            <div className="bg-white rounded-2xl shadow-lg border border-gray-200 overflow-hidden">
              {/* Professional Calendar Header */}
              <div className="bg-gradient-to-r from-blue-600 to-indigo-600 p-6 text-white">
                <div className="flex items-center justify-between">
                  <div>
                    <h2 className="text-2xl font-bold">📅 Availability Calendar</h2>
                    <p className="text-blue-100 mt-1">View and book lessons with available Qaris</p>
                      </div>
                  <div className="flex items-center space-x-3">
                    <button
                      onClick={() => navigateMonth(-1)}
                      className="p-2 hover:bg-white/20 rounded-lg transition-colors"
                    >
                      <ChevronLeft size={20} />
                    </button>
                    <span className="text-lg font-semibold min-w-[150px] text-center">
                      {currentMonth.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}
                    </span>
                          <button
                      onClick={() => navigateMonth(1)}
                      className="p-2 hover:bg-white/20 rounded-lg transition-colors"
                    >
                      <ChevronRightIcon size={20} />
                          </button>
                        </div>
                      </div>
                      </div>

              {/* Calendar Content */}
              <div className="p-6">
                {/* Message Display */}
                {message && (
                  <div className="mb-6 p-4 bg-blue-50 border border-blue-200 rounded-lg">
                    <div className="flex items-center space-x-2">
                      <div className="w-2 h-2 bg-blue-500 rounded-full"></div>
                      <span className="text-blue-800 font-medium">{message}</span>
                      </div>
                    </div>
                  )}

                {role === USER_ROLES.STUDENT ? (
                  <div className="space-y-6">

                    {/* Professional Calendar Grid */}
                    <div className="bg-white rounded-xl border border-gray-200 overflow-hidden shadow-sm">
                      {/* Calendar Header */}
                      <div className="grid grid-cols-7 bg-gradient-to-r from-gray-50 to-gray-100 border-b border-gray-200">
                        {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(day => (
                          <div key={day} className="p-4 text-center text-sm font-semibold text-gray-700 border-r border-gray-200 last:border-r-0">
                            {day}
                </div>
                        ))}
              </div>

                      {/* Calendar Body */}
                      <div className="grid grid-cols-7">
                        {renderCalendar().map((day, index) => day)}
                </div>
          </div>

                    {/* Selected Date Slots */}
                    {selectedDate && (
                      <div className="bg-gradient-to-r from-blue-50 to-indigo-50 rounded-xl p-6 border border-blue-200">
                        <div className="flex items-center justify-between mb-6">
                  <div>
                            <h3 className="text-xl font-bold text-gray-800">
                              📅 Available Slots
                            </h3>
                            <p className="text-gray-600 mt-1">
                              {selectedCalendarDate ? selectedCalendarDate.toLocaleDateString('en-US', { 
                                weekday: 'long', 
                                year: 'numeric', 
                                month: 'long', 
                                day: 'numeric' 
                              }) : selectedDate}
                            </p>
                  </div>
                          <div className="flex items-center space-x-2">
                            <div className="w-3 h-3 bg-green-500 rounded-full"></div>
                            <span className="text-sm font-medium text-green-700">
                              {selectedCalendarDate ? getAvailabilityForDate(selectedCalendarDate).length : 0} Available
                            </span>
                </div>
              </div>
                        
                        {loading ? (
                          <div className="flex items-center justify-center py-8">
                            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
                            <span className="ml-3 text-gray-600">Loading slots...</span>
                </div>
            ) : (
                          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                            {selectedCalendarDate ? getAvailabilityForDate(selectedCalendarDate).map((slot, index) => (
                              <div key={index} className="bg-white border border-gray-200 rounded-xl p-4 hover:shadow-lg transition-all duration-200 hover:border-blue-300">
                                <div className="flex items-center justify-between mb-3">
                                  <div className="flex items-center space-x-2">
                                    <Clock size={16} className="text-blue-600" />
                                    <span className="font-semibold text-gray-800">
                                      {slot.start_time.slice(0, 5)} - {slot.end_time.slice(0, 5)}
                                    </span>
                </div>
                                  <span className={`px-2 py-1 text-xs font-semibold rounded-full ${
                                    (slot.booked_count || 0) >= (slot.capacity || 1)
                                      ? 'bg-red-100 text-red-800'
                                      : 'bg-green-100 text-green-800'
                                  }`}>
                                    {(slot.booked_count || 0) >= (slot.capacity || 1) ? '🚫 Full' : '📚 Book Now'}
                                  </span>
                </div>

                                <div className="space-y-2 mb-4">
                                  <div className="flex items-center space-x-2 text-sm text-gray-600">
                                    <User size={14} />
                                    <span className="font-medium">Qari: {slot.qariName}</span>
                </div>
                                  <div className="flex items-center space-x-2 text-sm text-gray-600">
                                    <Calendar size={14} />
                                    <span>Duration: 1 hour</span>
                                  </div>
                                  <div className="flex items-center space-x-2 text-sm text-gray-600">
                                    <Users size={14} />
                                    <span>Capacity: {(slot.booked_count || 0)}/{(slot.capacity || 1)}</span>
                                  </div>
                                  <div className="flex items-center space-x-2 text-sm text-gray-600">
                                    <Star size={14} className="text-yellow-500" />
                                    <span>Rating: 4.8/5</span>
              </div>
            </div>

                                <button
                                  onClick={() => handleSlotSelect(slot)}
                                  disabled={(slot.booked_count || 0) >= (slot.capacity || 1)}
                                  className={`w-full py-3 px-4 rounded-lg font-semibold transition-colors shadow-sm ${
                                    (slot.booked_count || 0) >= (slot.capacity || 1)
                                      ? 'bg-gray-400 text-gray-600 cursor-not-allowed'
                                      : 'bg-blue-600 text-white hover:bg-blue-700 hover:shadow-md'
                                  }`}
                                >
                                  {(slot.booked_count || 0) >= (slot.capacity || 1) ? '🚫 Slot Full' : '📚 Book Now'}
                                </button>
                </div>
                            )) : null}
                    </div>
            )}

                        {(!selectedCalendarDate || getAvailabilityForDate(selectedCalendarDate).length === 0) && (
                          <div className="text-center py-12">
                            <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
                              <Clock className="w-8 h-8 text-gray-400" />
                    </div>
                            <h4 className="text-lg font-semibold text-gray-700 mb-2">No Available Slots</h4>
                            <p className="text-gray-500">There are no available time slots for this date.</p>
                            <p className="text-sm text-gray-400 mt-2">Try selecting a different date or check back later.</p>
                    </div>
                )}
              </div>
                    )}
                </div>
                ) : (
                  /* Qari View */
                  <div className="space-y-6">
                    <div className="text-center">
                      <h2 className="text-2xl font-bold text-gray-800 mb-2">🎓 Qari Dashboard</h2>
                      <p className="text-gray-600">Manage your availability and bookings</p>
                    </div>
                    </div>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Calendly Modal */}
        {showCalendlyModal && calendlyUrl && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-2xl shadow-2xl max-w-4xl w-full max-h-[90vh] overflow-hidden">
              <div className="flex items-center justify-between p-4 border-b">
                <h3 className="text-lg font-bold text-gray-800">
                  Book with {selectedQari?.name || 'Qari'}
                </h3>
                <button
                  onClick={() => setShowCalendlyModal(false)}
                  className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
                >
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>
              <div className="h-[600px]">
                <iframe
                  src={calendlyUrl}
                  title="Calendly"
                  style={{ width: '100%', height: '100%' }}
                  frameBorder="0"
                />
              </div>
            </div>
          </div>
        )}

        {/* Booking Confirmation Modal */}
        {showBookingModal && selectedSlot && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full mx-4 transform transition-all">
              {/* Modal Header */}
              <div className="bg-gradient-to-r from-blue-600 to-indigo-600 px-6 py-4 rounded-t-2xl">
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-3">
                    <div className="w-10 h-10 bg-white bg-opacity-20 rounded-full flex items-center justify-center">
                      <Calendar className="w-6 h-6 text-white" />
                    </div>
                    <div>
                      <h3 className="text-lg font-bold text-white">Confirm Booking</h3>
                      <p className="text-blue-100 text-sm">Review your session details</p>
                    </div>
                  </div>
                  <button
                    onClick={() => setShowBookingModal(false)}
                    className="text-white hover:text-blue-200 transition-colors"
                  >
                    <X size={24} />
                  </button>
                </div>
              </div>

              {/* Modal Body */}
              <div className="p-6">
                {/* Session Details */}
                <div className="bg-gray-50 rounded-xl p-4 mb-6">
                  <h4 className="font-semibold text-gray-800 mb-3 flex items-center">
                    <Clock className="w-5 h-5 text-blue-600 mr-2" />
                    Session Details
                  </h4>
                  
                  <div className="space-y-3">
                    <div className="flex justify-between items-center">
                      <span className="text-gray-600">Date:</span>
                      <span className="font-medium text-gray-800">
                        {(() => {
                          try {
                            const date = new Date(selectedSlot.slot_date);
                            if (isNaN(date.getTime())) {
                              return 'Invalid Date';
                            }
                            return date.toLocaleDateString('en-US', {
                              weekday: 'long',
                              year: 'numeric',
                              month: 'long',
                              day: 'numeric'
                            });
                          } catch (e) {
                            return 'Invalid Date';
                          }
                        })()}
                      </span>
                    </div>
                    
                    <div className="flex justify-between items-center">
                      <span className="text-gray-600">Time:</span>
                      <span className="font-medium text-gray-800">
                        {selectedSlot.start_time.slice(0, 5)} - {selectedSlot.end_time.slice(0, 5)}
                      </span>
                    </div>
                    
                    <div className="flex justify-between items-center">
                      <span className="text-gray-600">Duration:</span>
                      <span className="font-medium text-gray-800">1 hour</span>
                    </div>
                    
                    <div className="flex justify-between items-center">
                      <span className="text-gray-600">Qari:</span>
                      <span className="font-medium text-gray-800">{selectedSlot.qariName}</span>
                    </div>
                    
                    <div className="flex justify-between items-center">
                      <span className="text-gray-600">Capacity:</span>
                      <span className="font-medium text-gray-800">
                        {(selectedSlot.booked_count || 0)}/{(selectedSlot.capacity || 1)} students
                      </span>
                    </div>
                  </div>
                </div>

                {/* Booking Terms */}
                <div className="bg-blue-50 rounded-xl p-4 mb-6">
                  <div className="flex items-start space-x-3">
                    <div className="w-6 h-6 bg-blue-100 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5">
                      <span className="text-blue-600 text-sm">ℹ️</span>
                    </div>
                    <div className="text-sm text-blue-800">
                      <p className="font-medium mb-1">Booking Terms:</p>
                      <ul className="space-y-1 text-blue-700">
                        <li>• Session will be held online via video call</li>
                        <li>• You'll receive a confirmation email shortly</li>
                        <li>• Please join 5 minutes before the session starts</li>
                        <li>• Cancellation is allowed up to 2 hours before</li>
                      </ul>
                    </div>
                  </div>
                </div>

                {/* Action Buttons */}
                <div className="flex space-x-3">
                  <button
                    onClick={() => setShowBookingModal(false)}
                    className="flex-1 py-3 px-4 border border-gray-300 text-gray-700 rounded-lg font-semibold hover:bg-gray-50 transition-colors"
                    disabled={bookingLoading}
                  >
                    Cancel
                  </button>
                  <button
                    onClick={confirmBooking}
                    disabled={bookingLoading}
                    className="flex-1 py-3 px-4 bg-gradient-to-r from-blue-600 to-indigo-600 text-white rounded-lg font-semibold hover:from-blue-700 hover:to-indigo-700 transition-all shadow-lg hover:shadow-xl disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center"
                  >
                    {bookingLoading ? (
                      <>
                        <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin mr-2"></div>
                        Booking...
                      </>
                    ) : (
                      <>
                        <Calendar className="w-5 h-5 mr-2" />
                        Confirm Booking
                      </>
                    )}
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

export default CalendlyCalendar