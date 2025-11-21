import { useState, useRef, useEffect } from 'react'
import { ChevronDown, Bell, LogOut } from 'lucide-react'
import { getUserRole } from '../utils/roleUtils'

export default function QariTopBar() {
  const [isOpen, setIsOpen] = useState(false)
  const [avatarSrc, setAvatarSrc] = useState('')
  const [userId, setUserId] = useState(null)
  const dropdownRef = useRef(null)
  
  const user = (() => {
    try { return JSON.parse(localStorage.getItem('user') || '{}') } catch { return {} }
  })()
  const name = user?.name || user?.email?.split('@')[0] || 'User'
  const role = getUserRole() || user?.role || 'User'
  const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000'

  // Fetch profile image from backend
  useEffect(() => {
    const fetchProfileImage = async () => {
      try {
        const token = localStorage.getItem('token')
        if (!token) {
          // Fallback to localStorage avatar
          setAvatarSrc(user?.avatarUrl || user?.avatar || user?.photo || user?.photoUrl || '')
          return
        }

        const res = await fetch(`${API_URL}/api/auth/profile`, {
          headers: { 'Authorization': `Bearer ${token}` }
        })
        const data = await res.json().catch(() => ({}))
        
        if (res.ok && data?.success && data?.data?.user) {
          const u = data.data.user
          setUserId(u.id)
          
          // Set avatar from API response
          if (u.profileImageUrl) {
            setAvatarSrc(`${API_URL}${u.profileImageUrl}`)
            // Update localStorage
            const current = JSON.parse(localStorage.getItem('user') || '{}')
            const updated = { 
              ...current, 
              avatarUrl: u.profileImageUrl,
              avatar: `${API_URL}${u.profileImageUrl}`
            }
            localStorage.setItem('user', JSON.stringify(updated))
          } else if (u.profileImagePath && u.id) {
            const imageUrl = `${API_URL}/api/auth/profile-image/${u.id}`
            setAvatarSrc(imageUrl)
            // Update localStorage
            const current = JSON.parse(localStorage.getItem('user') || '{}')
            const updated = { 
              ...current, 
              avatarUrl: `/api/auth/profile-image/${u.id}`,
              avatar: imageUrl
            }
            localStorage.setItem('user', JSON.stringify(updated))
          } else {
            // Fallback to localStorage
            setAvatarSrc(user?.avatarUrl || user?.avatar || user?.photo || user?.photoUrl || '')
          }
        } else {
          // Fallback to localStorage
          setAvatarSrc(user?.avatarUrl || user?.avatar || user?.photo || user?.photoUrl || '')
        }
      } catch (err) {
        // Fallback to localStorage on error
        setAvatarSrc(user?.avatarUrl || user?.avatar || user?.photo || user?.photoUrl || '')
      }
    }

    fetchProfileImage()

    // Listen for profile image updates
    const handleProfileImageUpdate = () => {
      fetchProfileImage()
    }

    window.addEventListener('profileImageUpdated', handleProfileImageUpdate)
    
    return () => {
      window.removeEventListener('profileImageUpdated', handleProfileImageUpdate)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setIsOpen(false)
      }
    }

    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  const handleLogout = () => {
    localStorage.removeItem('token')
    localStorage.removeItem('user')
    window.location.hash = '#/'
    window.location.reload()
  }

  return (
    <div className="flex items-center gap-2 sm:gap-3">
   <button className="relative text-[#073229] hover:bg-transparent rounded-xl bg-white text-[#073229] grid place-items-center border border-gray-200 shadow-sm p-2">
  <span className="absolute -top-0.5 -right-0.5 h-2 w-2 sm:h-2.5 sm:w-2.5 rounded-full bg-red-500"></span>
  <Bell className="w-6 h-6" />
</button>
      
      <div className="relative" ref={dropdownRef}>
        <button 
          onClick={() => setIsOpen(!isOpen)}
          className="flex items-center gap-2 sm:gap-3 bg-white rounded-xl border border-gray-200 shadow-sm pl-2 pr-3 sm:pl-3 sm:pr-4 py-1.5 sm:py-2 hover:bg-gray-50 transition-colors"
        >
          {avatarSrc ? (
            <img 
              src={avatarSrc} 
              alt={name} 
              className="h-8 w-8 sm:h-9 sm:w-9 rounded-md object-cover"
              onError={(e) => {
                // If image fails to load, show initial instead
                e.target.style.display = 'none'
                const fallback = e.target.nextElementSibling
                if (fallback) fallback.style.display = 'grid'
              }}
            />
          ) : null}
          {!avatarSrc && (
            <div className="h-8 w-8 sm:h-9 sm:w-9 rounded-md bg-[#073229] text-white grid place-items-center text-xs sm:text-sm font-semibold">
              {name.charAt(0).toUpperCase()}
            </div>
          )}
          <div className="leading-tight hidden sm:block">
            <div className="flex items-center gap-2">
              <span className="text-[13px] font-medium text-gray-800">{name}</span>
              <ChevronDown className="w-4 h-4 text-gray-500" />
            </div>
            <div className="text-[11px] text-gray-500 capitalize">{role}</div>
          </div>
        </button>

        {/* Dropdown Menu */}
        {isOpen && (
          <div className="absolute right-0 mt-2 w-48 bg-white rounded-lg border border-gray-200 shadow-lg z-50">
            <button
              onClick={handleLogout}
              className="w-full flex items-center gap-3 px-4 py-3 text-sm text-gray-700 hover:bg-red-50 hover:text-red-600 transition-colors rounded-lg"
            >
              <LogOut className="w-4 h-4" />
              <span>Logout</span>
            </button>
          </div>
        )}
      </div>
    </div>
  )
}


