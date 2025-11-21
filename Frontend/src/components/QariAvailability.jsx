import { useState } from 'react'
import QariTopBar from './QariTopBar'
import { Clock, Save, Trash2, AlertCircle, CheckCircle2, Loader2 } from 'lucide-react'

const days = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']

export default function QariAvailability() {
  const [activeDay, setActiveDay] = useState('Monday')
  const [slots, setSlots] = useState({
    Monday: ['09:00 AM', '09:30 AM', '10:00 AM', '10:30 AM', '11:00 AM'],
    Tuesday: [],
    Wednesday: [],
    Thursday: [],
    Friday: [],
    Saturday: [],
    Sunday: []
  })
  const [singleFee, setSingleFee] = useState('254')
  const [monthlyFee, setMonthlyFee] = useState('254')
  const [loading, setLoading] = useState(false)
  const [message, setMessage] = useState({ type: '', text: '' })

  const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000'

  const addSlot = () => {
    const t = prompt('Add time (e.g., 01:30 PM)')
    if (!t) return

    // Basic validation
    if (!t.match(/\d{1,2}:\d{2}\s?(AM|PM)/i)) {
      alert('Invalid format. Use HH:MM AM/PM (e.g., 01:30 PM)')
      return
    }

    setSlots(prev => ({
      ...prev,
      [activeDay]: [...(prev[activeDay] || []), t]
    }))
  }

  const clearSlots = () => setSlots(prev => ({ ...prev, [activeDay]: [] }))

  const removeSlot = (timeToRemove) => {
    setSlots(prev => ({
      ...prev,
      [activeDay]: prev[activeDay].filter(t => t !== timeToRemove)
    }))
  }

  // --- Backend Integration Logic ---

  const convertTo24Hour = (timeStr) => {
    const [time, modifier] = timeStr.split(' ')
    let [hours, minutes] = time.split(':')
    if (hours === '12') {
      hours = '00'
    }
    if (modifier.toUpperCase() === 'PM') {
      hours = parseInt(hours, 10) + 12
    }
    return `${hours}:${minutes}:00`
  }

  const generateSlotsForNextMonth = () => {
    const generatedSlots = []
    const today = new Date()
    const endDate = new Date()
    endDate.setDate(today.getDate() + 28) // Generate for next 4 weeks

    // Iterate through each day from tomorrow until endDate
    for (let d = new Date(today); d <= endDate; d.setDate(d.getDate() + 1)) {
      const dayName = days[d.getDay() === 0 ? 6 : d.getDay() - 1] // Adjust for Sunday=0
      const daySlots = slots[dayName] || []

      if (daySlots.length > 0) {
        const dateStr = d.toISOString().split('T')[0]

        daySlots.forEach(timeStr => {
          const startTime = convertTo24Hour(timeStr)
          // Calculate end time (assuming 30 min slots for now, or 1 hour)
          // Let's default to 1 hour as per backend logic
          const [h, m] = startTime.split(':').map(Number)
          const endH = (h + 1) % 24
          const endTime = `${String(endH).padStart(2, '0')}:${String(m).padStart(2, '0')}:00`

          generatedSlots.push({
            slot_date: dateStr,
            start_time: startTime,
            end_time: endTime,
            capacity: 1
          })
        })
      }
    }
    return generatedSlots
  }

  const handleSave = async () => {
    setLoading(true)
    setMessage({ type: '', text: '' })

    try {
      const token = localStorage.getItem('token')
      if (!token) throw new Error('Not authenticated')

      const slotsPayload = generateSlotsForNextMonth()

      if (slotsPayload.length === 0) {
        setMessage({ type: 'error', text: 'No slots configured to save.' })
        setLoading(false)
        return
      }

      const res = await fetch(`${API_URL}/api/calendar/availability`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ slots: slotsPayload })
      })

      const data = await res.json()

      if (res.status === 401 || res.status === 403) {
        localStorage.removeItem('token')
        localStorage.removeItem('user')
        window.location.reload()
        throw new Error('Session expired. Please login again.')
      }

      if (res.ok && data.success) {
        setMessage({ type: 'success', text: `Successfully saved ${data.createdCount} slots for the next 4 weeks!` })
      } else {
        throw new Error(data.message || 'Failed to save slots')
      }
    } catch (error) {
      console.error('Save error:', error)
      setMessage({ type: 'error', text: error.message })
    } finally {
      setLoading(false)
    }
  }

  const handleDeleteAll = async () => {
    if (!confirm('Are you sure you want to delete ALL availability slots for the next 4 weeks? This cannot be undone.')) return

    setLoading(true)
    setMessage({ type: '', text: '' })

    try {
      const token = localStorage.getItem('token')
      const today = new Date()
      const endDate = new Date()
      endDate.setDate(today.getDate() + 30)

      const res = await fetch(`${API_URL}/api/calendar/availability/bulk`, {
        method: 'DELETE',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          startDate: today.toISOString().split('T')[0],
          endDate: endDate.toISOString().split('T')[0]
        })
      })

      const data = await res.json()

      if (res.status === 401 || res.status === 403) {
        localStorage.removeItem('token')
        localStorage.removeItem('user')
        window.location.reload()
        throw new Error('Session expired. Please login again.')
      }

      if (res.ok && data.success) {
        setMessage({ type: 'success', text: `Deleted ${data.deletedCount} slots.` })
      } else {
        throw new Error(data.message || 'Failed to delete slots')
      }
    } catch (error) {
      setMessage({ type: 'error', text: error.message })
    } finally {
      setLoading(false)
    }
  }

  const times = slots[activeDay] || []

  return (
    <div className="p-6 lg:p-8">
      {/* Header row */}
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Availability</h1>
          <p className="text-sm text-gray-500 mt-1">Set your weekly schedule here.</p>
        </div>
        <QariTopBar />
      </div>

      {/* Feedback Message */}
      {message.text && (
        <div className={`mt-4 p-4 rounded-xl flex items-center gap-3 ${message.type === 'success' ? 'bg-green-50 text-green-700' : 'bg-red-50 text-red-700'
          }`}>
          {message.type === 'success' ? <CheckCircle2 size={20} /> : <AlertCircle size={20} />}
          <p className="font-medium">{message.text}</p>
        </div>
      )}

      {/* Card */}
      <div className="mt-6 bg-white rounded-xl border border-gray-200 shadow-sm">
        <div className="p-5 border-b border-gray-200 flex justify-between items-center">
          <h2 className="text-lg font-semibold text-gray-800">Weekly Schedule Pattern</h2>
          <button
            onClick={handleDeleteAll}
            className="text-red-500 text-xs hover:bg-red-50 px-3 py-1.5 rounded-lg transition-colors flex items-center gap-1"
            disabled={loading}
          >
            <Trash2 size={14} />
            Clear All Future Slots
          </button>
        </div>

        <div className="p-5">
          <p className="text-[12px] text-gray-600 mb-2">Select Day to Configure</p>
          <div className="flex flex-wrap gap-2">
            {days.map(d => (
              <button
                key={d}
                onClick={() => setActiveDay(d)}
                className={[
                  'rounded-md px-4 py-2 text-xs border transition-all',
                  activeDay === d
                    ? 'bg-islamic-gold text-islamic-green border-islamic-gold font-medium shadow-sm'
                    : 'bg-white text-gray-700 border-gray-200 hover:bg-gray-50'
                ].join(' ')}
              >{d}</button>
            ))}
          </div>

          {/* Day block */}
          <div className="mt-5 rounded-lg border border-gray-200 bg-gray-50/50">
            <div className="flex items-center justify-between px-4 py-3 border-b border-gray-200">
              <h3 className="text-sm font-bold text-gray-800">{activeDay}</h3>
              <div className="flex items-center gap-4 text-xs">
                <button onClick={addSlot} className="text-islamic-green font-medium hover:underline flex items-center gap-1">
                  + Add Slot
                </button>
                <button onClick={clearSlots} className="text-gray-400 hover:text-red-500 transition-colors">Clear Day</button>
              </div>
            </div>
            <div className="p-4 min-h-[100px]">
              {times.length === 0 ? (
                <p className="text-xs text-gray-400 italic text-center py-4">No slots configured for {activeDay}</p>
              ) : (
                <div className="flex flex-wrap gap-2">
                  {times.map((t, idx) => (
                    <div key={idx} className="group relative inline-flex items-center gap-2 rounded-md bg-white border border-gray-200 px-3 py-2 text-xs shadow-sm">
                      <Clock size={14} className="text-islamic-green" />
                      <span className="font-medium text-gray-700">{t}</span>
                      <button
                        onClick={() => removeSlot(t)}
                        className="ml-1 text-gray-300 hover:text-red-500 opacity-0 group-hover:opacity-100 transition-opacity"
                      >
                        ×
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Fees */}
          <div className="mt-6 grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <p className="text-[12px] font-medium text-gray-700 mb-1">Single Appointment Fee ($)</p>
              <input
                value={singleFee}
                onChange={e => setSingleFee(e.target.value)}
                className="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-islamic-green/20 transition-all"
              />
            </div>
            <div>
              <p className="text-[12px] font-medium text-gray-700 mb-1">Monthly Package Fee ($)</p>
              <input
                value={monthlyFee}
                onChange={e => setMonthlyFee(e.target.value)}
                className="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-islamic-green/20 transition-all"
              />
            </div>
          </div>

          <div className="mt-8 flex justify-end pt-4 border-t border-gray-100">
            <button
              onClick={handleSave}
              disabled={loading}
              className="inline-flex items-center gap-2 rounded-lg bg-islamic-green text-white px-6 py-2.5 text-sm font-medium hover:bg-islamic-green/90 transition-all shadow-lg shadow-green-100 disabled:opacity-70 disabled:cursor-not-allowed"
            >
              {loading ? <Loader2 className="animate-spin" size={18} /> : <Save size={18} />}
              {loading ? 'Saving Schedule...' : 'Save & Generate Slots'}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
