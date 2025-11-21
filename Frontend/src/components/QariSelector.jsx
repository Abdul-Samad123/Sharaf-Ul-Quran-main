import { useState, useEffect } from 'react'
import { User, Star, MapPin, Phone, Check, Search, Filter } from 'lucide-react'

export default function QariSelector({ onQariSelect, selectedQariId, showSelector = false, onClose }) {
  const [qaris, setQaris] = useState([])
  const [loading, setLoading] = useState(false)
  const [searchTerm, setSearchTerm] = useState('')
  const [selectedQari, setSelectedQari] = useState(null)

  const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000'

  useEffect(() => {
    loadQaris()
  }, [])

  useEffect(() => {
    if (selectedQariId && qaris.length > 0) {
      const qari = qaris.find(q => q.user_id === selectedQariId)
      setSelectedQari(qari)
    }
  }, [selectedQariId, qaris])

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
    } finally {
      setLoading(false)
    }
  }

  const handleQariSelect = (qari) => {
    setSelectedQari(qari)
    // Store selected Qari in localStorage
    localStorage.setItem('selectedQari', JSON.stringify(qari))
    // Call the callback function
    if (onQariSelect) {
      onQariSelect(qari)
    }
    // Close the selector if it's a modal
    if (onClose) {
      onClose()
    }
  }

  const filteredQaris = qaris.filter(qari => 
    qari.full_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    qari.email?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    qari.qari_country?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    qari.qari_city?.toLowerCase().includes(searchTerm.toLowerCase())
  )

  // If not showing selector, just return the selected Qari info
  if (!showSelector) {
    return (
      <div className="bg-white/90 backdrop-blur-sm border border-white/20 rounded-2xl p-4 shadow-lg">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-gradient-to-r from-blue-500 to-indigo-600 flex items-center justify-center">
              <User className="text-white" size={20} />
            </div>
            <div>
              <h3 className="font-semibold text-gray-800">
                {selectedQari ? selectedQari.full_name : 'No Qari Selected'}
              </h3>
              <p className="text-sm text-gray-600">
                {selectedQari ? `${selectedQari.qari_country || 'Unknown'}, ${selectedQari.qari_city || 'Unknown'}` : 'Select a Qari to view availability'}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <div className="flex items-center gap-1">
              <Star className="w-4 h-4 text-yellow-500 fill-current" />
              <span className="text-sm font-semibold text-gray-700">4.8</span>
            </div>
            <button
              onClick={() => {
                const event = new CustomEvent('openQariSelector')
                window.dispatchEvent(event)
              }}
              className="px-3 py-1 bg-blue-500 text-white text-sm rounded-lg hover:bg-blue-600 transition-colors"
            >
              Change
            </button>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
      <div className="bg-white rounded-2xl max-w-4xl w-full max-h-[90vh] overflow-hidden">
        {/* Header */}
        <div className="bg-gradient-to-r from-blue-600 via-indigo-600 to-purple-600 p-6 text-white relative overflow-hidden">
          <div className="absolute inset-0 bg-gradient-to-r from-white/10 to-transparent"></div>
          <div className="relative z-10 flex items-center justify-between">
            <div>
              <h2 className="text-2xl font-bold">🎓 Select Your Qari</h2>
              <p className="text-blue-100 mt-1">Choose your preferred teacher for Quran lessons</p>
            </div>
            <button
              onClick={onClose}
              className="p-2 hover:bg-white/20 rounded-lg transition-colors"
            >
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>
        </div>

        {/* Search */}
        <div className="p-6 border-b border-gray-200">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={20} />
            <input
              type="text"
              placeholder="Search Qaris by name, email, or location..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
          </div>
        </div>

        {/* Qaris List */}
        <div className="p-6 max-h-96 overflow-y-auto">
          {loading ? (
            <div className="flex items-center justify-center py-8">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {filteredQaris.map((qari) => (
                <div
                  key={qari.user_id}
                  onClick={() => handleQariSelect(qari)}
                  className={`p-6 border-2 rounded-2xl cursor-pointer transition-all duration-300 hover:shadow-xl hover:scale-[1.02] ${
                    selectedQariId === qari.user_id
                      ? 'border-blue-500 bg-gradient-to-br from-blue-50 to-indigo-50 shadow-lg'
                      : 'border-gray-200 hover:border-blue-300 bg-white'
                  }`}
                >
                  <div className="flex items-start justify-between mb-4">
                    <div className="flex items-center gap-4">
                      <div className="w-16 h-16 rounded-full bg-gradient-to-r from-blue-500 via-indigo-600 to-purple-600 flex items-center justify-center shadow-lg">
                        <User className="text-white" size={28} />
                      </div>
                      <div>
                        <h3 className="font-bold text-gray-800 text-lg">{qari.full_name}</h3>
                        <p className="text-sm text-gray-600">{qari.email}</p>
                        <div className="flex items-center gap-2 mt-1">
                          <div className="flex items-center gap-1">
                            <Star className="w-4 h-4 text-yellow-500 fill-current" />
                            <span className="text-sm font-semibold text-gray-700">4.8</span>
                          </div>
                          <span className="text-sm text-gray-500">(24 reviews)</span>
                        </div>
                      </div>
                    </div>
                    {selectedQariId === qari.user_id && (
                      <div className="w-8 h-8 rounded-full bg-green-500 flex items-center justify-center shadow-lg">
                        <CheckCircle className="text-white" size={20} />
                      </div>
                    )}
                  </div>

                  <div className="space-y-2">
                    {qari.qari_country && (
                      <div className="flex items-center gap-2 text-sm text-gray-600">
                        <MapPin size={16} />
                        <span>{qari.qari_country}{qari.qari_city && `, ${qari.qari_city}`}</span>
                      </div>
                    )}
                    {qari.qari_phone && (
                      <div className="flex items-center gap-2 text-sm text-gray-600">
                        <Phone size={16} />
                        <span>{qari.qari_phone}</span>
                      </div>
                    )}
                    <div className="flex items-center gap-2">
                      <div className="flex items-center gap-1">
                        <Star className="w-4 h-4 text-yellow-500 fill-current" />
                        <span className="text-sm font-semibold text-gray-700">4.8</span>
                      </div>
                      <span className="text-sm text-gray-500">(24 reviews)</span>
                    </div>
                  </div>

                  <div className="mt-3 pt-3 border-t border-gray-100">
                    <button
                      onClick={(e) => {
                        e.stopPropagation()
                        handleQariSelect(qari)
                      }}
                      className={`w-full py-2 px-4 rounded-lg font-semibold transition-colors ${
                        selectedQariId === qari.user_id
                          ? 'bg-blue-500 text-white'
                          : 'bg-gray-100 text-gray-700 hover:bg-blue-500 hover:text-white'
                      }`}
                    >
                      {selectedQariId === qari.user_id ? 'Selected' : 'Select This Qari'}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}

          {filteredQaris.length === 0 && !loading && (
            <div className="text-center py-8">
              <User className="mx-auto text-gray-400 mb-4" size={48} />
              <h3 className="text-lg font-medium text-gray-600 mb-2">No Qaris found</h3>
              <p className="text-gray-500">
                {searchTerm ? 'Try adjusting your search criteria' : 'No Qaris are available at the moment'}
              </p>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="p-6 border-t border-gray-200 bg-gray-50">
          <div className="flex items-center justify-between">
            <p className="text-sm text-gray-600">
              {selectedQari ? `Selected: ${selectedQari.full_name}` : 'No Qari selected'}
            </p>
            <div className="flex gap-3">
              <button
                onClick={onClose}
                className="px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors"
              >
                Cancel
              </button>
              {selectedQari && (
                <button
                  onClick={() => handleQariSelect(selectedQari)}
                  className="px-4 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition-colors"
                >
                  Confirm Selection
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
