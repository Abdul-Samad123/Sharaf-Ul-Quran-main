import { useState, useEffect } from 'react'
import { ArrowLeft, Trash2 } from 'lucide-react'

export default function QariProfilePage({ qariId, onBack }) {
  const [qari, setQari] = useState(null)
  const [loading, setLoading] = useState(true)
  const [activeTab, setActiveTab] = useState('About')
  const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000'

  useEffect(() => {
    const fetchQari = async () => {
      try {
        const token = localStorage.getItem('token')
        if (!token) {
          console.error('QariProfilePage: No token found')
          setLoading(false)
          return
        }

        if (!qariId) {
          console.error('QariProfilePage: No qariId provided')
          setLoading(false)
          return
        }

        console.log('QariProfilePage: Fetching qari with ID:', qariId)

        // Fetch all qaris and find the one matching the ID
        const response = await fetch(`${API_URL}/api/auth/users/Qari`, {
          headers: { 'Authorization': `Bearer ${token}` }
        })

        if (response.ok) {
          const data = await response.json()
          const qaris = data.data?.users || []
          
          if (qaris.length === 0) {
            console.error('QariProfilePage: No qaris found in API response')
            setLoading(false)
            return
          }
          
          // Try multiple ID matching strategies
          const qariIdNum = parseInt(qariId)
          const foundQari = qaris.find(q => {
            const qUserId = q.user_id || q.id
            if (!qUserId) return false
            const qUserIdNum = parseInt(qUserId)
            // Match by numeric comparison or string comparison
            const match = qUserIdNum === qariIdNum || 
                         String(qUserId) === String(qariId) ||
                         qUserId === qariId
            return match
          })
          
          if (!foundQari) {
            console.error('QariProfilePage: Qari not found. Looking for ID:', qariId, 'type:', typeof qariId)
            console.error('QariProfilePage: Available qari IDs:', qaris.map(q => ({ 
              user_id: q.user_id, 
              id: q.id, 
              name: q.full_name 
            })))
            setLoading(false)
            setQari(null) // This will trigger the "not found" UI
            return
          }
          
          if (foundQari) {
            // Format date of birth
            const formatDate = (dateString) => {
              if (!dateString) return '24 Jul 1983'
              const date = new Date(dateString)
              const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
              const day = date.getDate()
              const month = months[date.getMonth()]
              const year = date.getFullYear()
              return `${day} ${month} ${year}`
            }
            
            // Format qari data
            setQari({
              id: foundQari.user_id || foundQari.id,
              name: foundQari.full_name || 'Hafiz Suleman',
              email: foundQari.email || '',
              avatar: foundQari.profile_image_path 
                ? `${API_URL}/api/auth/profile-image/${foundQari.user_id || foundQari.id}`
                : `https://ui-avatars.com/api/?name=${encodeURIComponent(foundQari.full_name || '')}&background=073229&color=fff&size=128`,
              speciality: foundQari.qari_specialization || foundQari.speciality || 'Hafiz',
              dateOfBirth: formatDate(foundQari.qari_dob),
              phone: foundQari.qari_phone || foundQari.phone_no || '305-310-5857',
              address: foundQari.qari_address || (foundQari.qari_city && foundQari.qari_country 
                ? `${foundQari.qari_city}, ${foundQari.qari_country}`
                : foundQari.qari_city || foundQari.qari_country || '4663 Agriculture Lane, Miami, Florida - 33165, United States'),
              bio: foundQari.qari_bio || 'Experienced online tutor who helps students learn with clarity and confidence. With a strong focus on interactive teaching, he creates engaging learning experiences that make complex topics accessible and enjoyable.',
              certificatePath: foundQari.certificate_path || null,
              totalHours: '474,514',
              totalStudents: '69,647',
              totalEarned: '69,647'
            })
          }
        }
      } catch (error) {
        console.error('Error fetching qari:', error)
      } finally {
        setLoading(false)
      }
    }

    if (qariId) {
      fetchQari()
    }
  }, [qariId, API_URL])

  const handleBack = () => {
    if (onBack) {
      onBack()
    } else {
      window.location.hash = '#/admin/qari'
    }
  }

  const handleDelete = () => {
    if (window.confirm(`Are you sure you want to delete ${qari?.name}?`)) {
      // TODO: Implement delete functionality
      console.log('Delete qari:', qari)
      handleBack()
    }
  }

  if (loading) {
    return (
      <div className="ml-[180px] min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-islamic-green"></div>
      </div>
    )
  }

  if (!qari) {
    return (
      <div className="ml-[180px] min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <p className="text-gray-600 mb-4">Qari not found</p>
          <button
            onClick={handleBack}
            className="px-4 py-2 bg-islamic-green text-white rounded-lg hover:bg-islamic-green/90"
          >
            Go Back
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="ml-[180px] min-h-screen bg-gray-50">
      {/* Top bar with back button */}
      <div className="flex items-center justify-between px-6 pt-4 pb-2">
        <button
          onClick={handleBack}
          className="flex items-center gap-2 text-gray-600 hover:text-gray-800 transition-colors"
        >
          <ArrowLeft size={16} />
          <span className="text-sm">&lt; Back</span>
        </button>
      </div>

      {/* Main content */}
      <div className="px-6 pb-8">
        {/* Page Header */}
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-gray-800 mb-2">Qari</h1>
          <p className="text-gray-600">Let's learn something new today!</p>
        </div>

        {/* Qari Profile Summary */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6 mb-6">
          <div className="flex items-start justify-between">
            <div className="flex items-center gap-6">
              <img
                src={qari.avatar}
                alt={qari.name}
                className="h-24 w-24 rounded-full object-cover border-2 border-gray-200"
                onError={(e) => {
                  e.target.src = `https://ui-avatars.com/api/?name=${encodeURIComponent(qari.name)}&background=073229&color=fff&size=128`
                }}
              />
              <div>
                <h2 className="text-2xl font-bold text-gray-800 mb-4">{qari.name}</h2>
                <div className="grid grid-cols-3 gap-6">
                  <div>
                    <div className="text-lg font-semibold text-gray-800">{qari.totalHours}</div>
                    <div className="text-sm text-gray-500">Total Hours</div>
                  </div>
                  <div>
                    <div className="text-lg font-semibold text-gray-800">{qari.totalStudents}</div>
                    <div className="text-sm text-gray-500">Total Student</div>
                  </div>
                  <div>
                    <div className="text-lg font-semibold text-gray-800">{qari.totalEarned} Pkr</div>
                    <div className="text-sm text-gray-500">Total Earn</div>
                  </div>
                </div>
              </div>
            </div>
            <button
              onClick={handleDelete}
              className="p-2 text-red-600 hover:bg-red-50 rounded-lg transition-colors"
              title="Delete Qari"
            >
              <Trash2 size={20} />
            </button>
          </div>

          {/* Tabs */}
          <div className="flex gap-4 mt-6 border-b border-gray-200">
            <button
              onClick={() => setActiveTab('About')}
              className={`px-4 py-2 font-medium transition-colors ${
                activeTab === 'About'
                  ? 'text-islamic-green border-b-2 border-islamic-green'
                  : 'text-gray-600 hover:text-gray-800'
              }`}
            >
              About
            </button>
            <button
              onClick={() => setActiveTab('Appointments')}
              className={`px-4 py-2 font-medium transition-colors ${
                activeTab === 'Appointments'
                  ? 'text-islamic-green border-b-2 border-islamic-green'
                  : 'text-gray-600 hover:text-gray-800'
              }`}
            >
              Appointments
            </button>
          </div>
        </div>

        {/* Tab Content */}
        {activeTab === 'About' && (
          <div className="space-y-6">
            {/* Personal Details */}
            <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
              <h3 className="text-lg font-semibold text-gray-800 mb-4">Personal Details</h3>
              <div className="space-y-3">
                <div className="flex">
                  <span className="w-32 text-gray-600 font-medium">Name:</span>
                  <span className="text-gray-800">{qari.name}</span>
                </div>
                <div className="flex">
                  <span className="w-32 text-gray-600 font-medium">Date of Birth:</span>
                  <span className="text-gray-800">{qari.dateOfBirth}</span>
                </div>
                <div className="flex">
                  <span className="w-32 text-gray-600 font-medium">Email ID:</span>
                  <span className="text-gray-800">{qari.email || 'johndoe@example.com'}</span>
                </div>
                <div className="flex">
                  <span className="w-32 text-gray-600 font-medium">Mobile:</span>
                  <span className="text-gray-800">{qari.phone}</span>
                </div>
                <div className="flex">
                  <span className="w-32 text-gray-600 font-medium">Speciality:</span>
                  <span className="text-gray-800">{qari.speciality || qari.address}</span>
                </div>
                <div className="flex">
                  <span className="w-32 text-gray-600 font-medium">Address:</span>
                  <span className="text-gray-800">{qari.address}</span>
                </div>
              </div>
            </div>

            {/* About Section */}
            <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
              <h3 className="text-lg font-semibold text-gray-800 mb-4">About</h3>
              <div className="text-gray-600 leading-relaxed space-y-3">
                <p>{qari.bio}</p>
                <p>
                  His teaching methodology combines traditional Islamic education with modern pedagogical 
                  approaches, ensuring that students not only memorize but truly understand the Quranic 
                  teachings. He has helped thousands of students achieve their learning goals through 
                  personalized instruction and continuous support.
                </p>
              </div>
            </div>

            {/* Certificates Section */}
            <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
              <h3 className="text-lg font-semibold text-gray-800 mb-4">Certificates</h3>
              <div className="grid grid-cols-2 gap-4">
                {qari.certificatePath ? (
                  <div className="border border-gray-200 rounded-lg p-2">
                    <div className="w-full h-32 bg-gradient-to-b from-green-50 to-white rounded border border-gray-100 flex flex-col items-center justify-center text-center p-2">
                      <div className="w-full h-1 bg-islamic-green mb-2"></div>
                      <div className="text-xs font-semibold text-gray-700 mb-1">CERTIFICATE OF COMPLETION</div>
                      <div className="text-sm font-bold text-gray-800">{qari.name}</div>
                      <div className="text-[10px] text-gray-500 mt-1">Certificate</div>
                    </div>
                  </div>
                ) : (
                  <>
                    <div className="border border-gray-200 rounded-lg p-2">
                      <div className="w-full h-32 bg-gradient-to-b from-green-50 to-white rounded border border-gray-100 flex flex-col items-center justify-center text-center p-2">
                        <div className="w-full h-1 bg-islamic-green mb-2"></div>
                        <div className="text-xs font-semibold text-gray-700 mb-1">CERTIFICATE</div>
                        <div className="text-sm font-bold text-gray-800">Fatima Mabla</div>
                        <div className="text-[10px] text-gray-500 mt-1">Certificate Preview</div>
                      </div>
                    </div>
                    <div className="border border-gray-200 rounded-lg p-2">
                      <div className="w-full h-32 bg-gradient-to-b from-green-50 to-white rounded border border-gray-100 flex flex-col items-center justify-center text-center p-2">
                        <div className="w-full h-1 bg-islamic-green mb-2"></div>
                        <div className="text-xs font-semibold text-gray-700 mb-1">CERTIFICATE</div>
                        <div className="text-sm font-bold text-gray-800">Fatima Mabla</div>
                        <div className="text-[10px] text-gray-500 mt-1">Certificate Preview</div>
                      </div>
                    </div>
                  </>
                )}
              </div>
            </div>
          </div>
        )}

        {activeTab === 'Appointments' && (
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
            <h3 className="text-lg font-semibold text-gray-800 mb-4">Appointments</h3>
            <p className="text-gray-600">Appointments will be displayed here.</p>
          </div>
        )}
      </div>
    </div>
  )
}
