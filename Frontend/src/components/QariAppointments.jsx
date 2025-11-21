import { useMemo, useState } from 'react'
import { CalendarDays, Filter, MoreHorizontal, Search } from 'lucide-react'
import QariTopBar from './QariTopBar'

function StatPill({ active, label, count, onClick }) {
  return (
    <button
      onClick={onClick}
      className={[
        'inline-flex items-center gap-2 rounded-md px-3 py-1.5 text-xs border transition-colors',
        active
          ? 'bg-islamic-green text-white border-islamic-green'
          : 'bg-white text-gray-700 border-gray-200 hover:bg-gray-50'
      ].join(' ')}
    >
      <span>{label}</span>
      {typeof count === 'number' && (
        <span className={[
          'inline-flex items-center justify-center rounded-full px-1.5 h-4 text-[10px]',
          active ? 'bg-white/20 text-white' : 'bg-gray-100 text-gray-600'
        ].join(' ')}>
          {count}
        </span>
      )}
    </button>
  )
}

function AppointmentCard({ avatar, code, name, time, recurrence }) {
  return (
    <div className="rounded-xl border border-gray-200 bg-white p-4">
      <div className="flex items-start gap-3">
        <img src={avatar} alt={name} className="h-10 w-10 rounded-md object-cover bg-gray-100" />
        <div className="flex-1 min-w-0">
          <div className="flex items-center justify-between">
            <a href="#" className="text-[11px] text-islamic-green hover:underline">#{code}</a>
            <button className="text-gray-400 hover:text-gray-600">
              <MoreHorizontal size={16} />
            </button>
          </div>
          <div className="mt-0.5 text-sm font-semibold text-gray-800 truncate">{name}</div>
        </div>
      </div>
      <div className="mt-3 rounded-lg bg-blue-50 text-blue-800 px-3 py-2 text-[11px]">
        <div className="flex items-center gap-2">
          <span className="inline-block h-2 w-2 rounded-full bg-blue-700"></span>
          <span>{time}</span>
        </div>
        <div className="mt-1 text-[11px] text-blue-700">{recurrence}</div>
      </div>
    </div>
  )
}

export default function QariAppointments() {
  const [activeTab, setActiveTab] = useState('upcoming')
  const makeMock = (type, startIndex, count = 9) => (
    Array.from({ length: count }).map((_, idx) => {
      const i = startIndex + idx
      const base = {
        code: 'Apt0001',
        name: 'Muhammad Aqib',
        avatar: `https://i.pravatar.cc/64?img=${(i % 70) + 1}`
      }
      if (type === 'completed') {
        return {
          ...base,
          time: '11 Oct 2025 10:45 AM',
          recurrence: 'Completed'
        }
      }
      return {
        ...base,
        time: '11 Nov 2025 10:45 AM',
        recurrence: 'Monthly'
      }
    })
  )
  const [items, setItems] = useState(makeMock('upcoming', 0, 9))
  const [loadingMore, setLoadingMore] = useState(false)

  // Switch lists when tabs change
  const handleTab = (tab) => {
    if (activeTab === tab) return
    setActiveTab(tab)
    setItems(makeMock(tab, 0, 9))
  }

  return (
    <div className="p-6 lg:p-8">
      {/* Header */}
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Appointments</h1>
          <p className="text-sm text-gray-500 mt-1">Let's learn something new today!</p>
        </div>
        <QariTopBar />
      </div>

      {/* Controls */}
      <div className="mt-6 flex flex-wrap items-center gap-3">
        <StatPill active={activeTab==='upcoming'} label="Upcoming" count={21} onClick={() => handleTab('upcoming')} />
        <StatPill active={activeTab==='completed'} label="Completed" count={24} onClick={() => handleTab('completed')} />

        <div className="ml-auto flex items-center gap-2">
          <button className="inline-flex items-center gap-2 rounded-md border border-gray-200 bg-white px-3 py-2 text-xs text-gray-700">
            <CalendarDays size={14} />
            09/10/2025 - 09/16/2025
          </button>
          <button className="inline-flex items-center gap-2 rounded-md border border-gray-200 bg-white px-3 py-2 text-xs text-gray-700">
            <Filter size={14} />
            Filter By
          </button>
          <button className="inline-flex items-center gap-2 rounded-md border border-gray-200 bg-white p-2 text-gray-700" aria-label="Grid">
            <svg className="h-4 w-4" viewBox="0 0 20 20" fill="currentColor"><path d="M3 3h6v6H3V3zm8 0h6v6h-6V3zM3 11h6v6H3v-6zm8 0h6v6h-6v-6z"/></svg>
          </button>
        </div>
      </div>

      {/* Cards grid */}
      <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {items.map((a, i) => (
          <AppointmentCard key={i} {...a} />
        ))}
      </div>

      <div className="mt-6 flex justify-center">
        <button
          onClick={() => {
            if (loadingMore) return
            setLoadingMore(true)
            setTimeout(() => {
              setItems(prev => [...prev, ...makeMock(activeTab, prev.length, 9)])
              setLoadingMore(false)
            }, 600)
          }}
          disabled={loadingMore}
          className="rounded-md border border-gray-200 bg-white px-4 py-2 text-sm text-gray-700 hover:bg-gray-50 disabled:opacity-60 disabled:cursor-not-allowed"
        >
          {loadingMore ? 'Loading…' : 'Load More'}
        </button>
      </div>
    </div>
  )
}


