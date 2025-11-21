import { useEffect, useState } from 'react'
import { getUserRole, USER_ROLES } from '../utils/roleUtils'

export default function BookingManager() {
  const [upcomingBookings, setUpcomingBookings] = useState([])
  const [pastBookings, setPastBookings] = useState([])
  const [availabilitySlots, setAvailabilitySlots] = useState([])
  const [loading, setLoading] = useState(false)
  const [message, setMessage] = useState('')
  const [selectedBooking, setSelectedBooking] = useState(null)
  const [showDetails, setShowDetails] = useState(false)
  const [activeTab, setActiveTab] = useState('upcoming') // 'upcoming', 'past', or 'availability'
  const role = getUserRole()
  const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000'

  // Load user's bookings
  useEffect(() => {
    loadBookings()
    if (role === USER_ROLES.QARI) {
      loadAvailabilitySlots()
    }
  }, [])

  // Listen for booking creation events to refresh data
  useEffect(() => {
    const handleBookingCreated = () => {
      console.log('Booking created event received, refreshing data...')
      loadBookings()
      if (role === USER_ROLES.QARI) {
        loadAvailabilitySlots()
      }
    }

    window.addEventListener('bookingCreated', handleBookingCreated)
    
    return () => {
      window.removeEventListener('bookingCreated', handleBookingCreated)
    }
  }, [role])

  const loadBookings = async () => {
    try {
      setLoading(true)
      const token = localStorage.getItem('token')
      if (!token) return

      // Load upcoming bookings
      const upcomingEndpoint = role === USER_ROLES.STUDENT 
        ? '/api/calendar/bookings/student/upcoming' 
        : '/api/calendar/bookings/qari/upcoming'
      
      const upcomingRes = await fetch(`${API_URL}${upcomingEndpoint}`, {
        headers: { Authorization: `Bearer ${token}` }
      })
      
      const upcomingData = await upcomingRes.json()
      if (upcomingRes.ok && upcomingData?.success) {
        setUpcomingBookings(upcomingData.data.bookings || [])
      }

      // Load past bookings
      const pastEndpoint = role === USER_ROLES.STUDENT 
        ? '/api/calendar/bookings/student/past' 
        : '/api/calendar/bookings/qari/past'
      
      const pastRes = await fetch(`${API_URL}${pastEndpoint}`, {
        headers: { Authorization: `Bearer ${token}` }
      })
      
      const pastData = await pastRes.json()
      if (pastRes.ok && pastData?.success) {
        setPastBookings(pastData.data.bookings || [])
      }

      if (!upcomingRes.ok || !pastRes.ok) {
        setMessage('Failed to load some bookings')
      }
    } catch (error) {
      console.error('Error loading bookings:', error)
      setMessage('Error loading bookings')
    } finally {
      setLoading(false)
    }
  }

  const loadAvailabilitySlots = async () => {
    try {
      const token = localStorage.getItem('token')
      if (!token) return

      // Only load availability slots for Qaris
      console.log('Current role:', role, 'USER_ROLES.QARI:', USER_ROLES.QARI)
      if (role !== USER_ROLES.QARI) {
        console.log('Not a Qari, skipping availability slots load')
        return
      }

      // Get current month
      const now = new Date()
      const year = now.getFullYear()
      const month = now.getMonth() + 1

      // Get user info to get Qari ID
      const userInfo = JSON.parse(localStorage.getItem('user') || '{}')
      console.log('User info from localStorage:', userInfo)
      const qariId = userInfo.id || userInfo.userId || userInfo.user_id
      console.log('Extracted qariId:', qariId, 'Type:', typeof qariId)

      if (!qariId) {
        console.error('No Qari ID found in user info:', userInfo)
        return
      }

      const res = await fetch(`${API_URL}/api/calendar/availability?year=${year}&month=${month}&qariId=${qariId}`, {
        headers: { Authorization: `Bearer ${token}` }
      })
      
      const data = await res.json()
      if (res.ok && data?.success) {
        setAvailabilitySlots(data.data.slots || [])
      } else {
        console.error('Failed to load availability slots:', data)
      }
    } catch (error) {
      console.error('Error loading availability slots:', error)
    }
  }

  const cancelBooking = async (bookingId) => {
    try {
      const token = localStorage.getItem('token')
      if (!token) return

      const confirmed = window.confirm('Are you sure you want to cancel this booking?')
      if (!confirmed) return

      const res = await fetch(`${API_URL}/api/calendar/bookings/cancel`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ booking_id: bookingId })
      })

      const data = await res.json()
      if (res.ok && data?.success) {
        setMessage('✅ Booking cancelled successfully!')
        loadBookings() // Reload bookings
      } else {
        setMessage(data?.message || 'Failed to cancel booking')
      }
    } catch (error) {
      setMessage('Error cancelling booking: ' + error.message)
    }
  }

  const confirmBooking = async (bookingId) => {
    try {
      const token = localStorage.getItem('token')
      if (!token) return

      const res = await fetch(`${API_URL}/api/calendar/bookings/confirm`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ booking_id: bookingId })
      })

      const data = await res.json()
      if (res.ok && data?.success) {
        setMessage('✅ Booking confirmed successfully!')
        loadBookings() // Reload bookings
      } else {
        setMessage(data?.message || 'Failed to confirm booking')
      }
    } catch (error) {
      setMessage('Error confirming booking: ' + error.message)
    }
  }

  const getStatusColor = (status) => {
    switch (status) {
      case 'hold': return 'bg-yellow-100 text-yellow-800 border-yellow-200'
      case 'confirmed': return 'bg-green-100 text-green-800 border-green-200'
      case 'cancelled': return 'bg-red-100 text-red-800 border-red-200'
      case 'completed': return 'bg-blue-100 text-blue-800 border-blue-200'
      case 'expired': return 'bg-gray-100 text-gray-800 border-gray-200'
      default: return 'bg-gray-100 text-gray-800 border-gray-200'
    }
  }

  const getStatusIcon = (status) => {
    switch (status) {
      case 'hold': return '⏳'
      case 'confirmed': return '✅'
      case 'cancelled': return '❌'
      case 'completed': return '🎯'
      case 'expired': return '⏰'
      default: return '❓'
    }
  }

  const formatDateTime = (date, time) => {
    try {
      // Handle both ISO date strings and date objects
      let dateObj
      if (typeof date === 'string' && date.includes('T')) {
        // If date is already an ISO string, use it directly
        dateObj = new Date(date)
      } else {
        // If date is a date string without time, combine with time
        dateObj = new Date(`${date}T${time}`)
      }
      
      if (isNaN(dateObj.getTime())) {
        return 'Invalid Date'
      }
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

  const isExpired = (expiresAt) => {
    if (!expiresAt) return false
    return new Date(expiresAt) < new Date()
  }

  const getTimeRemaining = (expiresAt) => {
    if (!expiresAt) return null
    const now = new Date()
    const expiry = new Date(expiresAt)
    const diff = expiry - now
    
    if (diff <= 0) return 'Expired'
    
    const minutes = Math.floor(diff / 60000)
    const seconds = Math.floor((diff % 60000) / 1000)
    
    return `${minutes}:${seconds.toString().padStart(2, '0')}`
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-100 p-4 lg:p-6">
      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <div className="mb-8 rounded-3xl bg-gradient-to-r from-islamic-green via-emerald-500 to-teal-600 p-8 shadow-xl text-white relative overflow-hidden">
          <div className="absolute inset-0 bg-gradient-to-r from-white/10 to-transparent"></div>
          <div className="relative z-10">
            <div className="flex items-center justify-between">
              <div>
                <h1 className="text-3xl font-bold mb-2">📋 Booking Manager</h1>
                <p className="text-white/90 text-base">
                  {role === USER_ROLES.STUDENT 
                    ? 'Manage your lesson bookings and holds' 
                    : 'Manage your student bookings and availability'}
                </p>
              </div>
              <button
                onClick={() => {
                  loadBookings()
                  if (role === USER_ROLES.QARI) {
                    loadAvailabilitySlots()
                  }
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

        {/* Bookings List */}
        <div className="bg-white/90 backdrop-blur-sm border border-white/20 rounded-3xl p-6 shadow-xl">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-xl font-bold text-gray-800 flex items-center gap-3">
              <div className="w-8 h-8 bg-gradient-to-r from-islamic-green to-emerald-500 rounded-xl flex items-center justify-center">
                <svg className="w-4 h-4 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v10a2 2 0 002 2h8a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
                </svg>
              </div>
              Your Bookings ({upcomingBookings.length + pastBookings.length})
            </h2>
            
            {/* Status Legend */}
            <div className="flex items-center gap-4 text-sm">
              <div className="flex items-center gap-2">
                <span className="w-3 h-3 bg-yellow-500 rounded-full"></span>
                <span className="text-gray-600">Hold</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="w-3 h-3 bg-green-500 rounded-full"></span>
                <span className="text-gray-600">Confirmed</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="w-3 h-3 bg-red-500 rounded-full"></span>
                <span className="text-gray-600">Cancelled</span>
              </div>
            </div>
          </div>

          {/* Tabs */}
          <div className="flex space-x-1 mb-6 bg-gray-100 p-1 rounded-xl">
            <button
              onClick={() => setActiveTab('upcoming')}
              className={`flex-1 py-2 px-4 rounded-lg font-medium transition-all duration-200 ${
                activeTab === 'upcoming'
                  ? 'bg-white text-islamic-green shadow-sm'
                  : 'text-gray-600 hover:text-gray-800'
              }`}
            >
              📅 Upcoming ({upcomingBookings.length})
            </button>
            <button
              onClick={() => setActiveTab('past')}
              className={`flex-1 py-2 px-4 rounded-lg font-medium transition-all duration-200 ${
                activeTab === 'past'
                  ? 'bg-white text-islamic-green shadow-sm'
                  : 'text-gray-600 hover:text-gray-800'
              }`}
            >
              📚 Past ({pastBookings.length})
            </button>
            {role === USER_ROLES.QARI && (
              <button
                onClick={() => setActiveTab('availability')}
                className={`flex-1 py-2 px-4 rounded-lg font-medium transition-all duration-200 ${
                  activeTab === 'availability'
                    ? 'bg-white text-islamic-green shadow-sm'
                    : 'text-gray-600 hover:text-gray-800'
                }`}
              >
                ⏰ Availability ({availabilitySlots.length})
              </button>
            )}
          </div>

          {loading ? (
            <div className="flex items-center justify-center py-12">
              <div className="w-8 h-8 border-4 border-islamic-green border-t-transparent rounded-full animate-spin"></div>
              <span className="ml-3 text-gray-600">Loading bookings...</span>
            </div>
          ) : (() => {
            const currentBookings = activeTab === 'upcoming' ? upcomingBookings : pastBookings;
            const isUpcoming = activeTab === 'upcoming';
            const isAvailability = activeTab === 'availability';
            
            // Handle availability tab separately
            if (isAvailability) {
              const availableSlots = availabilitySlots.filter(slot => !slot.booked); // Show ONLY available slots
              const bookedSlots = availabilitySlots.filter(slot => slot.booked);
              
              return (
                <div className="space-y-6">
                  {/* Availability Slots Table */}
                  <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
            <div className="bg-gray-50 px-6 py-4 border-b border-gray-200">
              <h3 className="text-lg font-semibold text-gray-800">📅 Available Slots ({availableSlots.length})</h3>
              <p className="text-sm text-gray-600 mt-1">Time slots that are currently available for booking</p>
            </div>
                    <div className="overflow-x-auto">
                      {availableSlots.length === 0 ? (
                        <div className="text-center py-8">
                          <div className="w-12 h-12 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-3">
                            <svg className="w-6 h-6 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                            </svg>
                          </div>
                          <p className="text-gray-500">No slots created yet. Create some in the Calendar page.</p>
                        </div>
                      ) : (
                        <table className="w-full">
                          <thead className="bg-gray-50">
                            <tr>
                              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Date</th>
                              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Time</th>
                              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Duration</th>
                              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Capacity</th>
                              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
                            </tr>
                          </thead>
                          <tbody className="bg-white divide-y divide-gray-200">
                            {availableSlots.map((slot, index) => (
                              <tr key={index} className="hover:bg-gray-50">
                                <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                                  {(() => {
                                    try {
                                      const date = new Date(slot.slot_date);
                                      if (isNaN(date.getTime())) {
                                        return 'Invalid Date';
                                      }
                                      return date.toLocaleDateString('en-US', {
                                        weekday: 'short',
                                        year: 'numeric',
                                        month: 'short',
                                        day: 'numeric'
                                      });
                                    } catch (e) {
                                      return 'Invalid Date';
                                    }
                                  })()}
                                </td>
                                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                                  {slot.start_time.slice(0, 5)}
                                </td>
                                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                                  {slot.start_time.slice(0, 5)} - {slot.end_time.slice(0, 5)}
                                </td>
                                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                                  {slot.capacity || 1}
                                </td>
                                <td className="px-6 py-4 whitespace-nowrap">
                                  {slot.booked ? (
                                    <span className="inline-flex px-2 py-1 text-xs font-semibold rounded-full bg-red-100 text-red-800">
                                      📚 Booked
                                    </span>
                                  ) : (
                                    <span className="inline-flex px-2 py-1 text-xs font-semibold rounded-full bg-green-100 text-green-800">
                                      ✅ Available
                                    </span>
                                  )}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      )}
                    </div>
                  </div>

                  {/* Booked Slots Table */}
                  <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
                    <div className="bg-gray-50 px-6 py-4 border-b border-gray-200">
                      <h3 className="text-lg font-semibold text-gray-800">📚 Booked Slots ({bookedSlots.length})</h3>
                      <p className="text-sm text-gray-600 mt-1">Time slots booked by students</p>
                    </div>
                    <div className="overflow-x-auto">
                      {bookedSlots.length === 0 ? (
                        <div className="text-center py-8">
                          <div className="w-12 h-12 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-3">
                            <svg className="w-6 h-6 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v10a2 2 0 002 2h8a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
                            </svg>
                          </div>
                          <p className="text-gray-500">No slots have been booked yet.</p>
                        </div>
                      ) : (
                        <table className="w-full">
                          <thead className="bg-gray-50">
                            <tr>
                              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Date</th>
                              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Time</th>
                              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Student Name</th>
                              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Student Email</th>
                              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Booking Status</th>
                              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</th>
                            </tr>
                          </thead>
                          <tbody className="bg-white divide-y divide-gray-200">
                            {bookedSlots.map((slot, index) => (
                              <tr key={index} className="hover:bg-gray-50">
                                <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                                  {(() => {
                                    try {
                                      const date = new Date(slot.slot_date);
                                      if (isNaN(date.getTime())) {
                                        return 'Invalid Date';
                                      }
                                      return date.toLocaleDateString('en-US', {
                                        weekday: 'short',
                                        year: 'numeric',
                                        month: 'short',
                                        day: 'numeric'
                                      });
                                    } catch (e) {
                                      return 'Invalid Date';
                                    }
                                  })()}
                                </td>
                                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                                  {slot.start_time.slice(0, 5)} - {slot.end_time.slice(0, 5)}
                                </td>
                                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                                  {slot.student_name || 'Unknown Student'}
                                </td>
                                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                                  {slot.student_email || 'N/A'}
                                </td>
                                <td className="px-6 py-4 whitespace-nowrap">
                                  <span className="inline-flex px-2 py-1 text-xs font-semibold rounded-full bg-red-100 text-red-800">
                                    📚 Booked
                                  </span>
                                </td>
                                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                                  <button 
                                    onClick={() => {
                                      // Convert slot data to booking format for the modal
                                      const bookingData = {
                                        booking_id: slot.booking_id || slot.slot_id || 'N/A',
                                        booking_date: slot.slot_date,
                                        start_time: slot.start_time,
                                        end_time: slot.end_time,
                                        status: slot.booking_status || 'confirmed',
                                        student_name: slot.student_name,
                                        student_email: slot.student_email,
                                        created_at: new Date().toISOString(), // Use current time as fallback
                                        expires_at: null,
                                        calendly_event_uri: null
                                      }
                                      console.log('Booking data for modal:', bookingData)
                                      setSelectedBooking(bookingData)
                                      setShowDetails(true)
                                    }}
                                    className="text-blue-600 hover:text-blue-900 font-medium"
                                  >
                                    View Details
                                  </button>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      )}
                    </div>
                  </div>
                </div>
              );
            }
            
            return currentBookings.length === 0 ? (
            <div className="text-center py-12">
              <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <svg className="w-8 h-8 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v10a2 2 0 002 2h8a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
                </svg>
              </div>
                <h3 className="text-lg font-semibold text-gray-800 mb-2">
                  {isUpcoming ? 'No upcoming bookings' : 'No past bookings'}
                </h3>
              <p className="text-gray-600">
                  {isUpcoming 
                    ? (role === USER_ROLES.STUDENT 
                        ? 'You don\'t have any upcoming lessons. Start by selecting a Qari and booking a lesson!' 
                        : 'No upcoming lessons with students.')
                    : (role === USER_ROLES.STUDENT 
                        ? 'You haven\'t completed any lessons yet.' 
                        : 'No past lessons with students.')}
              </p>
            </div>
          ) : (
            <div className="space-y-4">
                {currentBookings.map((booking) => (
                <div key={booking.booking_id} className={`bg-gradient-to-r from-white to-gray-50 border rounded-xl p-6 hover:shadow-md transition-all duration-200 ${
                  isUpcoming 
                    ? 'border-gray-200' 
                    : 'border-gray-300 bg-gradient-to-r from-gray-50 to-gray-100'
                }`}>
                  <div className="flex items-center justify-between">
                    <div className="flex-1">
                      <div className="flex items-center gap-4 mb-3">
                        <div className={`px-3 py-1 rounded-full text-xs font-semibold border ${getStatusColor(booking.status)}`}>
                          {getStatusIcon(booking.status)} {booking.status.toUpperCase()}
                        </div>
                        
                        {booking.status === 'hold' && booking.expires_at && (
                          <div className={`px-3 py-1 rounded-full text-xs font-semibold ${
                            isExpired(booking.expires_at) 
                              ? 'bg-red-100 text-red-800 border border-red-200' 
                              : 'bg-yellow-100 text-yellow-800 border border-yellow-200'
                          }`}>
                            ⏰ {getTimeRemaining(booking.expires_at)}
                          </div>
                        )}
                      </div>
                      
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                        <div>
                          <div className="text-sm font-semibold text-gray-600 mb-1">📅 Date & Time</div>
                          <div className="text-gray-800 font-medium">
                            {formatDateTime(booking.booking_date, booking.start_time)}
                          </div>
                        </div>
                        
                        <div>
                          <div className="text-sm font-semibold text-gray-600 mb-1">
                            {role === USER_ROLES.STUDENT ? '👨‍🏫 Qari' : '👨‍🎓 Student'}
                          </div>
                          <div className="text-gray-800 font-medium">
                            {role === USER_ROLES.STUDENT ? booking.qari_name : booking.student_name}
                          </div>
                        </div>
                        
                        <div>
                          <div className="text-sm font-semibold text-gray-600 mb-1">⏱️ Duration</div>
                          <div className="text-gray-800 font-medium">
                            {booking.start_time} - {booking.end_time}
                          </div>
                        </div>
                      </div>
                      
                      {booking.calendly_event_uri && (
                        <div className="mt-3">
                          <div className="text-sm font-semibold text-gray-600 mb-1">🔗 Calendly Event</div>
                          <div className="text-blue-600 text-sm">
                            <a href={booking.calendly_event_uri} target="_blank" rel="noopener noreferrer" className="hover:underline">
                              View in Calendly
                            </a>
                          </div>
                        </div>
                      )}
                    </div>
                    
                    <div className="flex items-center gap-2 ml-4">
                      <button
                        onClick={() => {
                          setSelectedBooking(booking)
                          setShowDetails(true)
                        }}
                        className="px-3 py-2 bg-blue-100 text-blue-700 rounded-lg hover:bg-blue-200 transition-colors duration-200 text-sm font-medium"
                      >
                        Details
                      </button>
                      
                      {/* Only show action buttons for upcoming appointments */}
                      {isUpcoming && (
                        <>
                      {booking.status === 'hold' && !isExpired(booking.expires_at) && (
                        <button
                          onClick={() => confirmBooking(booking.booking_id)}
                          className="px-3 py-2 bg-green-100 text-green-700 rounded-lg hover:bg-green-200 transition-colors duration-200 text-sm font-medium"
                        >
                          Confirm
                        </button>
                      )}
                      
                      {(booking.status === 'hold' || booking.status === 'confirmed') && (
                        <button
                          onClick={() => cancelBooking(booking.booking_id)}
                          className="px-3 py-2 bg-red-100 text-red-700 rounded-lg hover:bg-red-200 transition-colors duration-200 text-sm font-medium"
                        >
                          Cancel
                            </button>
                          )}
                        </>
                      )}
                      
                      {/* For past appointments, show completion status or feedback option */}
                      {!isUpcoming && booking.status === 'confirmed' && (
                        <button
                          className="px-3 py-2 bg-purple-100 text-purple-700 rounded-lg hover:bg-purple-200 transition-colors duration-200 text-sm font-medium"
                          disabled
                        >
                          Completed
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          );
          })()}
        </div>

        {/* Booking Details Modal */}
        {showDetails && selectedBooking && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-2xl shadow-2xl max-w-2xl w-full max-h-[90vh] overflow-hidden">
              <div className="flex items-center justify-between p-6 border-b">
                <h3 className="text-xl font-bold text-gray-800">Booking Details</h3>
                <button
                  onClick={() => setShowDetails(false)}
                  className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
                >
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>
              
              <div className="p-6 space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <div className="text-sm font-semibold text-gray-600 mb-1">Booking ID</div>
                    <div className="text-gray-800 font-medium">{selectedBooking.booking_id}</div>
                  </div>
                  <div>
                    <div className="text-sm font-semibold text-gray-600 mb-1">Status</div>
                    <div className={`inline-block px-3 py-1 rounded-full text-xs font-semibold border ${getStatusColor(selectedBooking.status)}`}>
                      {getStatusIcon(selectedBooking.status)} {selectedBooking.status.toUpperCase()}
                    </div>
                  </div>
                </div>
                
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <div className="text-sm font-semibold text-gray-600 mb-1">Date</div>
                    <div className="text-gray-800 font-medium">
                      {(() => {
                        try {
                          const date = new Date(selectedBooking.booking_date);
                          if (isNaN(date.getTime())) {
                            return selectedBooking.booking_date;
                          }
                          return date.toLocaleDateString('en-US', {
                            weekday: 'short',
                            year: 'numeric',
                            month: 'short',
                            day: 'numeric'
                          });
                        } catch (e) {
                          return selectedBooking.booking_date;
                        }
                      })()}
                    </div>
                  </div>
                  <div>
                    <div className="text-sm font-semibold text-gray-600 mb-1">Time</div>
                    <div className="text-gray-800 font-medium">{selectedBooking.start_time} - {selectedBooking.end_time}</div>
                  </div>
                </div>
                
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <div className="text-sm font-semibold text-gray-600 mb-1">
                      {role === USER_ROLES.STUDENT ? 'Qari' : 'Student'}
                    </div>
                    <div className="text-gray-800 font-medium">
                      {role === USER_ROLES.STUDENT ? selectedBooking.qari_name : selectedBooking.student_name}
                    </div>
                  </div>
                  <div>
                    <div className="text-sm font-semibold text-gray-600 mb-1">Created</div>
                    <div className="text-gray-800 font-medium">
                      {(() => {
                        try {
                          const date = new Date(selectedBooking.created_at);
                          if (isNaN(date.getTime())) {
                            return 'Invalid Date';
                          }
                          return date.toLocaleString();
                        } catch (e) {
                          return 'Invalid Date';
                        }
                      })()}
                    </div>
                  </div>
                </div>
                
                {selectedBooking.expires_at && (
                  <div>
                    <div className="text-sm font-semibold text-gray-600 mb-1">Expires At</div>
                    <div className="text-gray-800 font-medium">
                      {(() => {
                        try {
                          const date = new Date(selectedBooking.expires_at);
                          if (isNaN(date.getTime())) {
                            return 'Invalid Date';
                          }
                          return date.toLocaleString();
                        } catch (e) {
                          return 'Invalid Date';
                        }
                      })()}
                    </div>
                  </div>
                )}
                
                {selectedBooking.calendly_event_uri && (
                  <div>
                    <div className="text-sm font-semibold text-gray-600 mb-1">Calendly Event</div>
                    <div className="text-blue-600">
                      <a href={selectedBooking.calendly_event_uri} target="_blank" rel="noopener noreferrer" className="hover:underline">
                        {selectedBooking.calendly_event_uri}
                      </a>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
                  </div>
                </div>
              )
            }
