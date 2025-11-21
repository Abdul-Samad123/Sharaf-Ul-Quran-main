import { useState, useEffect } from 'react'
import { Calendar, Clock, User, MapPin, Star, Search, Filter, BookOpen, Users, ChevronRight, Eye, X, Settings, ChevronLeft, ChevronRight as ChevronRightIcon, Plus, CheckCircle } from 'lucide-react'
import { getUserRole, USER_ROLES } from '../utils/roleUtils'
import QariSelector from './QariSelector'

export default function StudentBookingPortal() {
  console.log('🎓 StudentBookingPortal component loaded with Calendar tab!')
  const [qaris, setQaris] = useState([])
  const [selectedQari, setSelectedQari] = useState(null)
  const [availableSlots, setAvailableSlots] = useState([])
  const [myBookings, setMyBookings] = useState([])
  const [loading, setLoading] = useState(false)
  const [message, setMessage] = useState('')
  const [activeTab, setActiveTab] = useState('browse') // 'browse', 'bookings', 'history', 'calendar'
  const [searchTerm, setSearchTerm] = useState('')
  const [selectedDate, setSelectedDate] = useState('')
  const [showBookingModal, setShowBookingModal] = useState(false)
  const [selectedSlot, setSelectedSlot] = useState(null)
  const [showQariSelector, setShowQariSelector] = useState(false)
  const [currentMonth, setCurrentMonth] = useState(new Date())
  const [selectedCalendarDate, setSelectedCalendarDate] = useState(null)
  const [viewMode, setViewMode] = useState('grid') // 'grid' or 'calendar'
  const [bookingDetails, setBookingDetails] = useState({
    qariId: '',
    slotDate: '',
    startTime: '',
    endTime: '',
    notes: ''
  })

  const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000'
  const role = getUserRole()

  useEffect(() => {
    if (role === USER_ROLES.STUDENT) {
      loadQaris()
      loadMyBookings()
      loadSelectedQari()
    }
  }, [])

  // Listen for Qari selector events
  useEffect(() => {
    const handleOpenQariSelector = () => {
      setShowQariSelector(true)
    }

    window.addEventListener('openQariSelector', handleOpenQariSelector)
    return () => window.removeEventListener('openQariSelector', handleOpenQariSelector)
  }, [])

  const loadQaris = async () => {
    try {
      setLoading(true)
      const token = localStorage.getItem('token')
      const response = await fetch(`${API_URL}/api/auth/users/Qari`, {
        headers: { Authorization: `Bearer ${token}` }
      })
      
      if (response.ok) {
        const data = await response.json()
        setQaris(data.data?.users || [])
      }
    } catch (error) {
      console.error('Error loading Qaris:', error)
      setMessage('Error loading Qaris')
    } finally {
      setLoading(false)
    }
  }

  const loadSelectedQari = () => {
    const savedQari = localStorage.getItem('selectedQari')
    if (savedQari) {
      try {
        const qari = JSON.parse(savedQari)
        setSelectedQari(qari)
        // Automatically load slots for the selected Qari
        loadQariSlots(qari.user_id)
      } catch (error) {
        console.error('Error parsing saved Qari:', error)
      }
    }
  }

  const loadMyBookings = async () => {
    try {
      const token = localStorage.getItem('token')
      const [upcomingRes, pastRes] = await Promise.all([
        fetch(`${API_URL}/api/calendar/bookings/student/upcoming`, {
          headers: { Authorization: `Bearer ${token}` }
        }),
        fetch(`${API_URL}/api/calendar/bookings/student/past`, {
          headers: { Authorization: `Bearer ${token}` }
        })
      ])
      
      const upcomingData = await upcomingRes.json()
      const pastData = await pastRes.json()
      
      if (upcomingRes.ok && upcomingData?.success) {
        setMyBookings(prev => ({
          ...prev,
          upcoming: upcomingData.data.bookings || []
        }))
      }
      
      if (pastRes.ok && pastData?.success) {
        setMyBookings(prev => ({
          ...prev,
          past: pastData.data.bookings || []
        }))
      }
    } catch (error) {
      console.error('Error loading bookings:', error)
    }
  }

  const loadQariSlots = async (qariId, date = null) => {
    try {
      setLoading(true)
      const token = localStorage.getItem('token')
      const year = currentMonth.getFullYear()
      const month = currentMonth.getMonth() + 1
      
      let url = `${API_URL}/api/calendar/availability?year=${year}&month=${month}&qariId=${qariId}`
      if (date) {
        url += `&date=${date}`
      }
      
      const response = await fetch(url, {
        headers: { Authorization: `Bearer ${token}` }
      })
      
      if (response.ok) {
        const data = await response.json()
        setAvailableSlots(data.data?.slots || data.data || [])
      }
    } catch (error) {
      console.error('Error loading slots:', error)
      setMessage('Error loading available slots')
    } finally {
      setLoading(false)
    }
  }

  // Calendar utility functions
  const getDaysInMonth = (date) => {
    const year = date.getFullYear()
    const month = date.getMonth()
    const firstDay = new Date(year, month, 1)
    const lastDay = new Date(year, month + 1, 0)
    const daysInMonth = lastDay.getDate()
    const startingDayOfWeek = firstDay.getDay()
    
    const days = []
    
    // Add empty cells for days before the first day of the month
    for (let i = 0; i < startingDayOfWeek; i++) {
      days.push(null)
    }
    
    // Add days of the month
    for (let day = 1; day <= daysInMonth; day++) {
      days.push(new Date(year, month, day))
    }
    
    return days
  }

  const getSlotsForDate = (date) => {
    if (!date || !availableSlots.length) return []
    const dateStr = date.toISOString().split('T')[0]
    return availableSlots.filter(slot => slot.slot_date === dateStr)
  }

  const navigateMonth = (direction) => {
    const newMonth = new Date(currentMonth)
    newMonth.setMonth(currentMonth.getMonth() + direction)
    setCurrentMonth(newMonth)
    if (selectedQari) {
      loadQariSlots(selectedQari.user_id)
    }
  }

  const handleDateClick = (date) => {
    setSelectedCalendarDate(date)
    const slots = getSlotsForDate(date)
    if (slots.length > 0) {
      setSelectedDate(date.toISOString().split('T')[0])
    }
  }

  const handleQariSelect = (qari) => {
    setSelectedQari(qari)
    // Store in localStorage for persistence
    localStorage.setItem('selectedQari', JSON.stringify(qari))
    // Dispatch custom event to notify other components
    window.dispatchEvent(new CustomEvent('qariSelectionChanged'))
    // Load slots for the selected Qari
    loadQariSlots(qari.user_id)
    setActiveTab('browse')
    setMessage(`✅ Selected ${qari.full_name} as your Qari`)
  }

  const handleSlotBook = (slot) => {
    setSelectedSlot(slot)
    setBookingDetails({
      qariId: selectedQari.user_id,
      slotDate: slot.slot_date,
      startTime: slot.start_time,
      endTime: slot.end_time,
      notes: ''
    })
    setShowBookingModal(true)
  }

  const handleBookingSubmit = async () => {
    try {
      setLoading(true)
      const token = localStorage.getItem('token')
      const response = await fetch(`${API_URL}/api/calendar/bookings`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify(bookingDetails)
      })
      
      const data = await response.json()
      if (response.ok && data.success) {
        setMessage('✅ Booking created successfully!')
        setShowBookingModal(false)
        loadMyBookings()
        loadQariSlots(selectedQari.user_id)
      } else {
        setMessage(data.message || 'Failed to create booking')
      }
    } catch (error) {
      console.error('Error creating booking:', error)
      setMessage('Error creating booking')
    } finally {
      setLoading(false)
    }
  }

  const filteredQaris = qaris.filter(qari => 
    qari.full_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    qari.email?.toLowerCase().includes(searchTerm.toLowerCase())
  )

  const formatDateTime = (date, time) => {
    try {
      const dateObj = new Date(`${date}T${time}`)
      if (isNaN(dateObj.getTime())) return 'Invalid Date'
      return dateObj.toLocaleString('en-US', {
        weekday: 'short',
        year: 'numeric',
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
      })
    } catch (e) {
      return 'Invalid Date'
    }
  }

  if (role !== USER_ROLES.STUDENT) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-100 p-4 lg:p-6">
        <div className="max-w-4xl mx-auto">
          <div className="bg-white rounded-2xl p-8 text-center">
            <h2 className="text-2xl font-bold text-gray-800 mb-4">Access Denied</h2>
            <p className="text-gray-600">This page is only available for students.</p>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="ml-[180px] min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-100 p-4 lg:p-6">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="mb-8 rounded-3xl bg-gradient-to-r from-blue-600 via-indigo-600 to-purple-600 p-8 shadow-xl text-white relative overflow-hidden">
          <div className="absolute inset-0 bg-gradient-to-r from-white/10 to-transparent"></div>
          <div className="relative z-10">
            <div className="flex items-center justify-between">
              <div>
                <h1 className="text-3xl font-bold mb-2">🎓 Student Booking Portal</h1>
                <p className="text-white/90 text-base">Discover Qaris, book lessons, and manage your learning journey</p>
              </div>
              <div className="flex items-center gap-4">
                <div className="bg-white/20 backdrop-blur-sm rounded-xl px-4 py-2">
                  <span className="text-sm">Total Qaris: </span>
                  <span className="font-bold text-lg">{qaris.length}</span>
                </div>
                <button
                  onClick={() => {
                    loadQaris()
                    loadMyBookings()
                  }}
                  className="px-6 py-3 bg-white/20 backdrop-blur-sm rounded-xl text-white font-semibold hover:bg-white/30 transition-all duration-200 flex items-center gap-2"
                >
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                  </svg>
                  Refresh
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Qari Selector */}
        <div className="mb-6">
          <QariSelector 
            onQariSelect={handleQariSelect}
            selectedQariId={selectedQari?.user_id}
            showSelector={false}
          />
        </div>

        {/* Message */}
        {message && (
          <div className={`mb-6 p-4 rounded-xl border-2 ${
            message.includes('✅') 
              ? 'bg-green-50 text-green-700 border-green-200' 
              : 'bg-red-50 text-red-700 border-red-200'
          }`}>
            <div className="flex items-center gap-2">
              {message.includes('✅') ? (
                <svg className="w-5 h-5 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                </svg>
              ) : (
                <svg className="w-5 h-5 text-red-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              )}
              <span className="font-semibold">{message}</span>
            </div>
          </div>
        )}

        {/* Tabs */}
        <div className="bg-white/90 backdrop-blur-sm border border-white/20 rounded-3xl p-6 shadow-xl mb-6">
          <div className="flex space-x-1 bg-gray-100 p-1 rounded-xl">
            {[
              { key: 'browse', label: 'Browse Qaris', icon: Search },
              { key: 'calendar', label: 'Calendar', icon: Calendar },
              { key: 'bookings', label: 'My Bookings', icon: BookOpen },
              { key: 'history', label: 'History', icon: Clock }
            ].map(({ key, label, icon: Icon }) => (
              <button
                key={key}
                onClick={() => setActiveTab(key)}
                className={`flex-1 flex items-center justify-center gap-2 px-4 py-3 rounded-lg font-semibold transition-all duration-200 ${
                  activeTab === key
                    ? 'bg-white text-blue-600 shadow-sm'
                    : 'text-gray-600 hover:text-blue-600'
                }`}
              >
                <Icon size={18} />
                {label}
              </button>
            ))}
          </div>
        </div>

        {/* Browse Qaris Tab */}
        {activeTab === 'browse' && (
          <div className="space-y-6">
            {/* Search and Filter */}
            <div className="bg-white/90 backdrop-blur-sm border border-white/20 rounded-3xl p-6 shadow-xl">
              <div className="flex items-center gap-4">
                <div className="flex-1 relative">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={20} />
                  <input
                    type="text"
                    placeholder="Search Qaris by name or email..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="w-full pl-10 pr-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  />
                </div>
                <div className="flex items-center gap-2">
                  <Filter className="text-gray-400" size={20} />
                  <input
                    type="date"
                    value={selectedDate}
                    onChange={(e) => setSelectedDate(e.target.value)}
                    className="px-3 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  />
                </div>
              </div>
            </div>

            {/* Qaris Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {filteredQaris.map((qari) => (
                <div key={qari.user_id} className="bg-white/90 backdrop-blur-sm border border-white/20 rounded-3xl p-6 shadow-xl hover:shadow-2xl transition-all duration-300">
                  <div className="flex items-start justify-between mb-4">
                    <div className="flex items-center gap-3">
                      <div className="w-12 h-12 rounded-full bg-gradient-to-r from-blue-500 to-indigo-600 flex items-center justify-center">
                        <User className="text-white" size={24} />
                      </div>
                      <div>
                        <h3 className="font-bold text-gray-800 text-lg">{qari.full_name}</h3>
                        <p className="text-sm text-gray-600">{qari.email}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-1">
                      <Star className="w-4 h-4 text-yellow-500 fill-current" />
                      <span className="text-sm font-semibold text-gray-700">4.8</span>
                    </div>
                  </div>

                  <div className="space-y-2 mb-4">
                    {qari.qari_country && (
                      <div className="flex items-center gap-2 text-sm text-gray-600">
                        <MapPin size={16} />
                        <span>{qari.qari_country}{qari.qari_city && `, ${qari.qari_city}`}</span>
                      </div>
                    )}
                    {qari.qari_phone && (
                      <div className="flex items-center gap-2 text-sm text-gray-600">
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" />
                        </svg>
                        <span>{qari.qari_phone}</span>
                      </div>
                    )}
                  </div>

                  <button
                    onClick={() => handleQariSelect(qari)}
                    className="w-full flex items-center justify-center gap-2 px-4 py-3 bg-gradient-to-r from-blue-500 to-indigo-600 text-white rounded-xl font-semibold hover:from-blue-600 hover:to-indigo-700 transition-all duration-200"
                  >
                    <Eye size={18} />
                    View Available Slots
                    <ChevronRight size={18} />
                  </button>
                </div>
              ))}
            </div>

            {filteredQaris.length === 0 && (
              <div className="text-center py-12">
                <Users className="mx-auto text-gray-400 mb-4" size={48} />
                <h3 className="text-lg font-medium text-gray-600 mb-2">No Qaris found</h3>
                <p className="text-gray-500">
                  {searchTerm ? 'Try adjusting your search criteria' : 'No Qaris are available at the moment'}
                </p>
              </div>
            )}
          </div>
        )}

        {/* Calendar Tab */}
        {activeTab === 'calendar' && (
          <div className="space-y-6">
            {!selectedQari ? (
              <div className="bg-white/90 backdrop-blur-sm border border-white/20 rounded-3xl p-8 shadow-xl text-center">
                <div className="w-16 h-16 bg-blue-100 rounded-full flex items-center justify-center mx-auto mb-4">
                  <User className="w-8 h-8 text-blue-600" />
                </div>
                <h3 className="text-xl font-bold text-gray-800 mb-2">Select a Qari First</h3>
                <p className="text-gray-600 mb-6">Choose your preferred Qari to view their availability calendar</p>
                <button
                  onClick={() => setShowQariSelector(true)}
                  className="px-6 py-3 bg-blue-500 text-white rounded-xl font-semibold hover:bg-blue-600 transition-colors"
                >
                  Select Qari
                </button>
              </div>
            ) : (
              <div className="space-y-6">
                {/* Calendar Header */}
                <div className="bg-white/90 backdrop-blur-sm border border-white/20 rounded-3xl p-6 shadow-xl">
                  <div className="flex items-center justify-between mb-4">
                    <div>
                      <h2 className="text-2xl font-bold text-gray-800">📅 {selectedQari.full_name}'s Calendar</h2>
                      <p className="text-gray-600">View and book available time slots</p>
                    </div>
                    <div className="flex items-center gap-3">
                      <button
                        onClick={() => setShowQariSelector(true)}
                        className="px-4 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 transition-colors"
                      >
                        Change Qari
                      </button>
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => navigateMonth(-1)}
                          className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
                        >
                          <ChevronLeft size={20} />
                        </button>
                        <span className="text-lg font-semibold text-gray-800 min-w-[150px] text-center">
                          {currentMonth.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}
                        </span>
                        <button
                          onClick={() => navigateMonth(1)}
                          className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
                        >
                          <ChevronRightIcon size={20} />
                        </button>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Calendar Grid */}
                <div className="bg-white/90 backdrop-blur-sm border border-white/20 rounded-3xl p-6 shadow-xl">
                  <div className="grid grid-cols-7 gap-1 mb-4">
                    {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(day => (
                      <div key={day} className="p-3 text-center text-sm font-semibold text-gray-600 bg-gray-50 rounded-lg">
                        {day}
                      </div>
                    ))}
                  </div>
                  
                  <div className="grid grid-cols-7 gap-1">
                    {getDaysInMonth(currentMonth).map((day, index) => {
                      if (!day) {
                        return <div key={index} className="h-24"></div>
                      }
                      
                      const slots = getSlotsForDate(day)
                      const isToday = day.toDateString() === new Date().toDateString()
                      const isSelected = selectedCalendarDate?.toDateString() === day.toDateString()
                      const isPast = day < new Date().setHours(0, 0, 0, 0)
                      
                      return (
                        <div
                          key={index}
                          onClick={() => !isPast && handleDateClick(day)}
                          className={`h-24 p-2 border border-gray-200 rounded-lg cursor-pointer transition-all duration-200 ${
                            isPast 
                              ? 'bg-gray-50 text-gray-400 cursor-not-allowed' 
                              : isSelected
                                ? 'bg-blue-100 border-blue-400'
                                : 'bg-white hover:bg-blue-50 hover:border-blue-300'
                          } ${isToday ? 'ring-2 ring-blue-500' : ''}`}
                        >
                          <div className={`text-sm font-medium ${isToday ? 'text-blue-600' : 'text-gray-800'}`}>
                            {day.getDate()}
                          </div>
                          {slots.length > 0 && !isPast && (
                            <div className="mt-1">
                              <div className="text-xs text-green-600 font-medium">
                                {slots.length} slot{slots.length !== 1 ? 's' : ''}
                              </div>
                              <div className="text-xs text-gray-500">
                                {slots.slice(0, 2).map(slot => slot.start_time.slice(0, 5)).join(', ')}
                                {slots.length > 2 && '...'}
                              </div>
                            </div>
                          )}
                        </div>
                      )
                    })}
                  </div>
                </div>

                {/* Selected Date Slots */}
                {selectedCalendarDate && (
                  <div className="bg-white/90 backdrop-blur-sm border border-white/20 rounded-3xl p-6 shadow-xl">
                    <h3 className="text-xl font-bold text-gray-800 mb-4">
                      Available Slots - {selectedCalendarDate.toLocaleDateString('en-US', { 
                        weekday: 'long', 
                        year: 'numeric', 
                        month: 'long', 
                        day: 'numeric' 
                      })}
                    </h3>
                    
                    {loading ? (
                      <div className="flex items-center justify-center py-8">
                        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
                      </div>
                    ) : (
                      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                        {getSlotsForDate(selectedCalendarDate).map((slot, index) => (
                          <div key={index} className="border border-gray-200 rounded-xl p-4 hover:shadow-md transition-shadow">
                            <div className="flex items-center justify-between mb-3">
                              <div className="flex items-center gap-2">
                                <Clock size={16} className="text-blue-600" />
                                <span className="font-semibold text-gray-800">
                                  {slot.start_time.slice(0, 5)} - {slot.end_time.slice(0, 5)}
                                </span>
                              </div>
                              <span className={`px-2 py-1 rounded-full text-xs font-semibold ${
                                slot.booked ? 'bg-red-100 text-red-800' : 'bg-green-100 text-green-800'
                              }`}>
                                {slot.booked ? '📚 Booked' : '✅ Available'}
                              </span>
                            </div>
                            
                            <div className="space-y-2 mb-4">
                              <div className="flex items-center gap-2 text-sm text-gray-600">
                                <User size={14} />
                                <span>Qari: {selectedQari.full_name}</span>
                              </div>
                              <div className="flex items-center gap-2 text-sm text-gray-600">
                                <Calendar size={14} />
                                <span>Duration: 1 hour</span>
                              </div>
                            </div>
                            
                            <button
                              onClick={() => handleSlotBook(slot)}
                              disabled={slot.booked}
                              className={`w-full py-2 px-4 rounded-lg font-semibold transition-all duration-200 ${
                                slot.booked
                                  ? 'bg-gray-100 text-gray-400 cursor-not-allowed'
                                  : 'bg-blue-500 text-white hover:bg-blue-600'
                              }`}
                            >
                              {slot.booked ? 'Already Booked' : 'Book This Slot'}
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                    
                    {getSlotsForDate(selectedCalendarDate).length === 0 && (
                      <div className="text-center py-8">
                        <div className="w-12 h-12 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-3">
                          <Clock className="w-6 h-6 text-gray-400" />
                        </div>
                        <p className="text-gray-500">No available slots for this date</p>
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* Selected Qari Slots */}
        {selectedQari && activeTab === 'browse' && (
          <div className="mt-6 bg-white/90 backdrop-blur-sm border border-white/20 rounded-3xl p-6 shadow-xl">
            <div className="flex items-center justify-between mb-6">
              <div>
                <h2 className="text-xl font-bold text-gray-800">Available Slots - {selectedQari.full_name}</h2>
                <p className="text-gray-600">Select a time slot to book your lesson</p>
              </div>
              <button
                onClick={() => setSelectedQari(null)}
                className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
              >
                <X size={20} />
              </button>
            </div>

            {loading ? (
              <div className="flex items-center justify-center py-8">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {availableSlots.map((slot, index) => (
                  <div key={index} className="border border-gray-200 rounded-xl p-4 hover:shadow-md transition-shadow">
                    <div className="flex items-center justify-between mb-2">
                      <div className="flex items-center gap-2">
                        <Calendar size={16} className="text-blue-600" />
                        <span className="font-semibold text-gray-800">
                          {(() => {
                            try {
                              const date = new Date(slot.slot_date);
                              if (isNaN(date.getTime())) return 'Invalid Date';
                              return date.toLocaleDateString('en-US', {
                                weekday: 'short',
                                month: 'short',
                                day: 'numeric'
                              });
                            } catch (e) {
                              return 'Invalid Date';
                            }
                          })()}
                        </span>
                      </div>
                      <span className={`px-2 py-1 rounded-full text-xs font-semibold ${
                        slot.booked ? 'bg-red-100 text-red-800' : 'bg-green-100 text-green-800'
                      }`}>
                        {slot.booked ? '📚 Booked' : '✅ Available'}
                      </span>
                    </div>
                    <div className="flex items-center gap-2 mb-3">
                      <Clock size={16} className="text-gray-600" />
                      <span className="text-gray-700">{slot.start_time.slice(0, 5)} - {slot.end_time.slice(0, 5)}</span>
                    </div>
                    <button
                      onClick={() => handleSlotBook(slot)}
                      disabled={slot.booked}
                      className={`w-full py-2 px-4 rounded-lg font-semibold transition-all duration-200 ${
                        slot.booked
                          ? 'bg-gray-100 text-gray-400 cursor-not-allowed'
                          : 'bg-blue-500 text-white hover:bg-blue-600'
                      }`}
                    >
                      {slot.booked ? 'Already Booked' : 'Book This Slot'}
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* My Bookings Tab */}
        {activeTab === 'bookings' && (
          <div className="space-y-6">
            <div className="bg-white/90 backdrop-blur-sm border border-white/20 rounded-3xl p-6 shadow-xl">
              <h2 className="text-xl font-bold text-gray-800 mb-6">My Upcoming Bookings</h2>
              {myBookings.upcoming?.length > 0 ? (
                <div className="space-y-4">
                  {myBookings.upcoming.map((booking, index) => (
                    <div key={index} className="border border-gray-200 rounded-xl p-4">
                      <div className="flex items-center justify-between">
                        <div>
                          <h3 className="font-semibold text-gray-800">Lesson with Qari</h3>
                          <p className="text-sm text-gray-600">{formatDateTime(booking.booking_date, booking.start_time)}</p>
                          <p className="text-sm text-gray-500">Duration: {booking.start_time.slice(0, 5)} - {booking.end_time.slice(0, 5)}</p>
                        </div>
                        <span className={`px-3 py-1 rounded-full text-xs font-semibold ${
                          booking.status === 'confirmed' ? 'bg-green-100 text-green-800' :
                          booking.status === 'pending' ? 'bg-yellow-100 text-yellow-800' :
                          'bg-red-100 text-red-800'
                        }`}>
                          {booking.status?.toUpperCase()}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-8">
                  <BookOpen className="mx-auto text-gray-400 mb-4" size={48} />
                  <h3 className="text-lg font-medium text-gray-600 mb-2">No upcoming bookings</h3>
                  <p className="text-gray-500">Browse Qaris to book your first lesson!</p>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Qari Selector Modal */}
        {showQariSelector && (
          <QariSelector 
            onQariSelect={handleQariSelect}
            selectedQariId={selectedQari?.user_id}
            showSelector={true}
            onClose={() => setShowQariSelector(false)}
          />
        )}

        {/* Booking Modal */}
        {showBookingModal && selectedSlot && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
            <div className="bg-white rounded-2xl max-w-md w-full p-6">
              <div className="flex items-center justify-between mb-6">
                <h3 className="text-xl font-bold text-gray-800">Confirm Booking</h3>
                <button
                  onClick={() => setShowBookingModal(false)}
                  className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
                >
                  <X size={20} />
                </button>
              </div>
              
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-1">Qari</label>
                  <p className="text-gray-800">{selectedQari?.full_name}</p>
                </div>
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-1">Date & Time</label>
                  <p className="text-gray-800">{formatDateTime(selectedSlot.slot_date, selectedSlot.start_time)}</p>
                </div>
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-1">Duration</label>
                  <p className="text-gray-800">{selectedSlot.start_time.slice(0, 5)} - {selectedSlot.end_time.slice(0, 5)}</p>
                </div>
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-1">Notes (Optional)</label>
                  <textarea
                    value={bookingDetails.notes}
                    onChange={(e) => setBookingDetails(prev => ({ ...prev, notes: e.target.value }))}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    rows={3}
                    placeholder="Any special requests or notes for your lesson..."
                  />
                </div>
              </div>
              
              <div className="flex gap-3 mt-6">
                <button
                  onClick={() => setShowBookingModal(false)}
                  className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors"
                >
                  Cancel
                </button>
                <button
                  onClick={handleBookingSubmit}
                  disabled={loading}
                  className="flex-1 px-4 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition-colors disabled:opacity-50"
                >
                  {loading ? 'Booking...' : 'Confirm Booking'}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
