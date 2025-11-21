import { useMemo, useState, useEffect } from 'react'
import { Search, Bell, User, MapPin, Phone, Star, Users, Clock } from 'lucide-react'

function StarRating({ value = 5 }) {
  return (
    <div className="flex items-center justify-center gap-0.5">
      {Array.from({ length: 5 }).map((_, i) => (
        <span key={i} className={i < value ? 'text-yellow-400' : 'text-gray-300'}>★</span>
      ))}
    </div>
  )
}

function QariCard({ qari }) {
  // Generate avatar URL based on name or use default
  const getAvatarUrl = (name) => {
    if (qari.avatar_url) return qari.avatar_url;
    // Generate a consistent avatar based on name
    const nameHash = name.split('').reduce((a, b) => {
      a = ((a << 5) - a) + b.charCodeAt(0);
      return a & a;
    }, 0);
    return `https://i.pravatar.cc/150?img=${Math.abs(nameHash) % 70 + 1}`;
  };

  // Calculate rating (mock for now, can be enhanced with real ratings)
  const rating = 4.5 + (qari.user_id % 5) * 0.1;
  const studentCount = 50 + (qari.user_id % 200);

  return (
    <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-4 flex flex-col items-center text-center hover:shadow-md transition-shadow duration-200">
      <img
        src={getAvatarUrl(qari.full_name)}
        alt={qari.full_name}
        className="h-16 w-16 rounded-full object-cover mb-3 border-2 border-gray-100"
      />
      <div className="text-sm font-semibold text-gray-800">{qari.full_name}</div>
      
      {/* Location */}
      {qari.qari_city && (
        <div className="flex items-center gap-1 text-[11px] text-gray-500 mt-1">
          <MapPin size={10} />
          <span>{qari.qari_city}{qari.qari_country && `, ${qari.qari_country}`}</span>
        </div>
      )}
      
      {/* Student count */}
      <div className="flex items-center gap-1 text-[11px] text-gray-500 mt-1">
        <Users size={10} />
        <span>{studentCount}+ Students</span>
      </div>
      
      {/* Rating */}
      <div className="mt-1 flex items-center gap-1">
        <StarRating value={Math.round(rating)} />
        <span className="text-[10px] text-gray-500 ml-1">({rating.toFixed(1)})</span>
      </div>
      
      {/* Bio */}
      <p className="mt-2 text-[11px] leading-4 text-gray-600 max-w-[220px]">
        {qari.bio || 'Experienced Quran teacher with expertise in Tajweed and memorization techniques.'}
      </p>
      
      {/* Specialization */}
      {qari.specialization && (
        <div className="mt-2 flex flex-wrap gap-1 justify-center">
          {qari.specialization.split(',').slice(0, 2).map((spec, index) => (
            <span key={index} className="text-[9px] bg-islamic-green/10 text-islamic-green px-2 py-1 rounded-full">
              {spec.trim()}
            </span>
          ))}
        </div>
      )}
      
      {/* Experience */}
      {qari.experience && (
        <div className="flex items-center gap-1 text-[10px] text-gray-500 mt-2">
          <Clock size={10} />
          <span>{qari.experience} years experience</span>
        </div>
      )}
    </div>
  )
}

export default function QarisPage() {
  const [query, setQuery] = useState('')
  const [qaris, setQaris] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  // Fetch Qaris from API
  useEffect(() => {
    const fetchQaris = async () => {
      try {
        setLoading(true)
        setError(null)
        
        const token = localStorage.getItem('token')
        if (!token) {
          throw new Error('No authentication token found')
        }

        const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000'
        const response = await fetch(`${API_URL}/api/auth/users/Qari`, {
          method: 'GET',
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json'
          }
        })

        if (!response.ok) {
          throw new Error(`Failed to fetch Qaris: ${response.statusText}`)
        }

        const data = await response.json()
        if (data.success) {
          setQaris(data.data.users)
        } else {
          throw new Error(data.message || 'Failed to fetch Qaris')
        }
      } catch (err) {
        console.error('Error fetching Qaris:', err)
        setError(err.message)
      } finally {
        setLoading(false)
      }
    }

    fetchQaris()
  }, [])

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return qaris
    return qaris.filter(qari => 
      qari.full_name.toLowerCase().includes(q) ||
      (qari.qari_city && qari.qari_city.toLowerCase().includes(q)) ||
      (qari.specialization && qari.specialization.toLowerCase().includes(q))
    )
  }, [qaris, query])

  // Loading state
  if (loading) {
    return (
      
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-islamic-green mx-auto mb-4"></div>
          <p className="text-gray-600">Loading Qaris...</p>
        </div>

    )
  }

  // Error state
  if (error) {
    return (
      
        <div className="text-center">
          <div className="text-red-500 mb-4">
            <User size={48} className="mx-auto mb-2" />
            <p className="text-lg font-semibold">Error Loading Qaris</p>
            <p className="text-sm text-gray-600">{error}</p>
  
          <button 
            onClick={() => window.location.reload()}
            className="px-4 py-2 bg-islamic-green text-white rounded-lg hover:bg-green-700 transition-colors"
          >
            Try Again
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="pl-[40px] min-h-screen bg-gray-50">
      {/* Top bar */}
      <div className="flex items-center justify-between px-6 pt-4">
        <div>
          <h1 className="text-lg font-semibold text-gray-900">Qaris</h1>
          <p className="text-[12px] text-gray-500">
            {qaris.length} Qaris available • Find your perfect teacher
          </p>
        </div>
        <div className="flex items-center gap-3">
          <div className="relative">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
            <input
              value={query}
              onChange={e => setQuery(e.target.value)}
              placeholder="Search by name, location, or specialization..."
              className="pl-9 pr-3 py-2 w-[320px] md:w-[380px] lg:w-[560px] text-sm bg-white border border-gray-200 rounded-md outline-none focus:ring-2 focus:ring-islamic-gold/40"
            />
          </div>
          <button className="h-9 w-9 rounded-full bg-white border border-gray-200 flex items-center justify-center hover:bg-gray-50 transition-colors">
            <Bell size={16} className="text-gray-600" />
          </button>
          <button className="h-9 w-9 rounded-full bg-white border border-gray-200 flex items-center justify-center hover:bg-gray-50 transition-colors">
            <User size={16} className="text-gray-600" />
          </button>
        </div>
      </div>

      {/* Stats */}
      <div className="px-6 py-4">
        <div className="bg-white rounded-lg p-4 border border-gray-200">
          <div className="flex items-center justify-between">
            <div className="text-sm text-gray-600">
              Showing {filtered.length} of {qaris.length} Qaris
            </div>
            <div className="flex gap-4 text-sm text-gray-600">
              <span>Available: {qaris.length}</span>
              <span>Online: {Math.floor(qaris.length * 0.7)}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Grid */}
      <div className="px-6 pb-8">
        {filtered.length === 0 ? (
          <div className="text-center py-12">
            <User size={48} className="mx-auto text-gray-400 mb-4" />
            <h3 className="text-lg font-semibold text-gray-900 mb-2">No Qaris Found</h3>
            <p className="text-gray-600">
              {query ? 'Try adjusting your search criteria' : 'No Qaris are currently available'}
            </p>
          </div>
        ) : (
          <div className="grid gap-5" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))' }}>
            {filtered.map(qari => (
              <QariCard key={qari.user_id} qari={qari} />
            ))}
          </div>
        )}
      </div>
    </div>
  )
} 