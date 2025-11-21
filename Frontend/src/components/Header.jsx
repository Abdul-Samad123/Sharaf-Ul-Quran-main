import { useState, useEffect } from "react"
import { ChevronDown, Menu, X, LogOut, User } from "lucide-react"
import LogoImage from '../assets/images/Logo.png'
import LoginModal from './LoginModal'
import RegisterModal from './RegisterModal'
import BriefDetailModal from './BriefDetailModal'
import { isAuthenticated, getUserData, getUserRole } from '../utils/roleUtils'

const Header = () => {
  const [isMenuOpen, setIsMenuOpen] = useState(false)
  const [isLoginOpen, setIsLoginOpen] = useState(false)
  const [isRegisterOpen, setIsRegisterOpen] = useState(false)
  const [isBriefDetailOpen, setIsBriefDetailOpen] = useState(false)
  const [userEmail, setUserEmail] = useState('')
  const [userAuthenticated, setUserAuthenticated] = useState(false)
  const [userData, setUserData] = useState(null)

  const navigation = [
    { name: "Home", href: "#/" },
    { name: "About Us", href: "#/about" },
    { name: "Courses", href: "#/courses", hasDropdown: true },
    { name: "Fee & Packages", href: "#/packages" },
    { name: "Contact Us", href: "#/contact" },
  ]

  // Check authentication status on component mount and when localStorage changes
  useEffect(() => {
    const checkAuthStatus = async () => {
      const authenticated = isAuthenticated()
      let user = getUserData()
      
      // If we have a token but no user data, try to fetch user profile
      if (authenticated && !user) {
        try {
          const token = localStorage.getItem('token')
          const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000'
          
          console.log('Header: Attempting to fetch profile with token:', token ? 'present' : 'missing')
          
          // Add timeout to prevent hanging
          const controller = new AbortController()
          const timeoutId = setTimeout(() => controller.abort(), 5000) // 5 second timeout
          
          const response = await fetch(`${API_URL}/api/auth/profile`, {
            headers: {
              'Authorization': `Bearer ${token}`,
              'Content-Type': 'application/json'
            },
            signal: controller.signal
          })
          
          clearTimeout(timeoutId)
          console.log('Header: Profile API response status:', response.status)
          
          if (response.ok) {
            const data = await response.json()
            console.log('Header: Profile API response:', data)
            if (data.success && data.data?.user) {
              user = data.data.user
              localStorage.setItem('user', JSON.stringify(user))
              console.log('Header: Fetched user profile:', user)
              console.log('Header: User role from API:', user.role)
            } else {
              console.log('Header: Profile API failed:', data)
            }
          } else {
            const errorText = await response.text()
            console.log('Header: Profile API error:', response.status, response.statusText, errorText)
          }
        } catch (error) {
          if (error.name === 'AbortError') {
            console.log('Header: Profile API timeout - using fallback')
          } else {
            console.error('Header: Error fetching user profile:', error)
          }
        }
      }
      
      setUserAuthenticated(authenticated)
      setUserData(user)
    }

    checkAuthStatus()

    // Check for OAuth data and open register modal
    const oauthData = localStorage.getItem('oauthData')
    
    if (oauthData && !isAuthenticated()) {
      try {
        const { email, name, source } = JSON.parse(oauthData)
        
        // Open register modal
        setIsRegisterOpen(true)
      } catch (error) {
        console.error('Error parsing OAuth data:', error)
        localStorage.removeItem('oauthData')
      }
    }

    // Listen for storage changes (when user logs in/out in another tab)
    const handleStorageChange = () => {
      checkAuthStatus()
    }

    // Listen for custom auth state change events
    const handleAuthStateChange = (event) => {
      checkAuthStatus()
    }

    window.addEventListener('storage', handleStorageChange)
    window.addEventListener('authStateChanged', handleAuthStateChange)
    
    // Also check periodically in case of same-tab changes
    const interval = setInterval(checkAuthStatus, 1000)

    return () => {
      window.removeEventListener('storage', handleStorageChange)
      window.removeEventListener('authStateChanged', handleAuthStateChange)
      clearInterval(interval)
    }
  }, [])

  // Logout function
  const handleLogout = () => {
    // Clear user data from localStorage
    localStorage.removeItem('token')
    localStorage.removeItem('user')
    
    // Update state
    setUserAuthenticated(false)
    setUserData(null)
    
    // Redirect to home page
    window.location.hash = '#/'
    
    // Close mobile menu if open
    setIsMenuOpen(false)
  }

  // Handle portal navigation
  const handlePortalClick = () => {
    window.location.hash = '#/overview'
    setIsMenuOpen(false)
  }

  return (
    <>
    <header className="bg-[#073229] text-white fixed top-0 left-0 right-0 z-50">
      <div className="w-full px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-24">
          {/* Logo */}
          <a href="#/" className="flex items-center relative">
            <img
              src={LogoImage}
              alt="Sharaf ul Quran Logo"
              className="h-24 w-auto object-contain"
            />
          </a>

          {/* Desktop Navigation */}
          <nav className="hidden lg:flex items-center space-x-8">
            {/* Admin Button */}
            <button 
  onClick={() => {
    window.open('http://localhost:5174', '_blank')
  }}
  className="bg-purple-600 hover:bg-purple-700 text-white font-semibold py-2 px-4 rounded-full shadow hover:opacity-90 transition-all duration-300"
>
  Admin
</button>
            {navigation.map((item) => (
              <div key={item.name} className="relative group">
                <a
                  href={item.href}
                  className="flex items-center space-x-1 text-white hover:text-[#CDA434] transition-colors duration-200 font-medium"
                >
                  <span>{item.name}</span>
                  {item.hasDropdown && <ChevronDown className="w-4 h-4" />}
                </a>

                {/* Dropdown for Courses */}
                {item.hasDropdown && (
                  <div className="absolute top-full left-0 mt-2 w-48 bg-white rounded-lg shadow-lg opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all duration-200 z-50">
                    <div className="py-2">
                      <a
                        href="#/courses/noorani-qaida"
                        className="block px-4 py-2 text-gray-800 hover:bg-gray-100"
                      >
                        Noorani Qaida
                      </a>
                      <a
                        href="#/courses/quran-recitation"
                        className="block px-4 py-2 text-gray-800 hover:bg-gray-100"
                      >
                        Quran Recitation
                      </a>
                      <a
                        href="#/courses/tajweed"
                        className="block px-4 py-2 text-gray-800 hover:bg-gray-100"
                      >
                        Tajweed & Tarteel
                      </a>
                      <a
                        href="#/courses/memorization"
                        className="block px-4 py-2 text-gray-800 hover:bg-gray-100"
                      >
                        Quran Memorization
                      </a>
                    </div>
                  </div>
                )}
              </div>
            ))}
          </nav>

          {/* Authentication Buttons */}
          <div className="hidden lg:flex items-center gap-3">
            {userAuthenticated ? (
              <>
                {/* User Info */}
                <div className="flex items-center gap-2 text-sm">
                  <User className="w-4 h-4" />
                  <span className="text-white/90">Welcome, {userData?.name || userData?.email?.split('@')[0] || 'User'}</span>
                </div>
                {/* Portal Button */}
                <button 
                  onClick={handlePortalClick}
                  className="bg-white/10 text-white font-semibold py-2 px-4 rounded-full border border-white/20 hover:bg-white/20 transition-all duration-300"
                >
                  Portal
                </button>
                {/* Logout Button */}
                <button 
                  onClick={handleLogout}
                  className="bg-red-600 hover:bg-red-700 text-white font-semibold py-2 px-4 rounded-full shadow hover:opacity-90 transition-all duration-300 flex items-center gap-2"
                >
                  <LogOut className="w-4 h-4" />
                  Logout
                </button>
              </>
            ) : (
              <button 
                onClick={() => setIsLoginOpen(true)} 
                className="bg-[#CDA434] text-white font-semibold py-2 px-6 rounded-full shadow hover:opacity-90 transition-all duration-300"
              >
                Enroll Now
              </button>
            )}
          </div>

          {/* Mobile menu button */}
          <button
            onClick={() => setIsMenuOpen(!isMenuOpen)}
            className="lg:hidden p-2 rounded-md text-white hover:bg-white/10 transition-colors"
          >
            {isMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
          </button>
        </div>
      </div>

      {/* Mobile Navigation */}
      {isMenuOpen && (
        <div className="lg:hidden bg-[#073229] border-t border-white/20">
          <div className="px-4 py-6 space-y-4">
            {/* Admin Button for Mobile */}
            <button 
  onClick={() => {
    window.open('http://localhost:5174', '_blank')
    setIsMenuOpen(false)
  }}
  className="w-full bg-purple-600 hover:bg-purple-700 text-white font-semibold py-3 px-6 rounded-lg transition-all duration-300 mb-4"
>
  Admin
</button>
            {navigation.map((item) => (
              <a
                key={item.name}
                href={item.href}
                className="block text-white hover:text-[#CDA434] transition-colors duration-200 font-medium py-2"
                onClick={() => setIsMenuOpen(false)}
              >
                {item.name}
              </a>
            ))}
            
            {userAuthenticated ? (
              <>
                {/* User Info */}
                <div className="flex items-center gap-2 text-sm py-2 border-t border-white/20 pt-4">
                  <User className="w-4 h-4" />
                  <span className="text-white/90">Welcome, {userData?.name || userData?.email?.split('@')[0] || 'User'}</span>
                </div>
                {/* Portal Button */}
                <button 
                  onClick={handlePortalClick}
                  className="w-full bg-white/10 text-white font-semibold py-3 px-6 rounded-lg border border-white/20 hover:bg-white/20 transition-all duration-300"
                >
                  Portal
                </button>
                {/* Logout Button */}
                <button 
                  onClick={handleLogout}
                  className="w-full bg-red-600 hover:bg-red-700 text-white font-semibold py-3 px-6 rounded-lg transition-all duration-300 flex items-center justify-center gap-2"
                >
                  <LogOut className="w-4 h-4" />
                  Logout
                </button>
              </>
            ) : (
              <button 
                onClick={() => { setIsLoginOpen(true); setIsMenuOpen(false) }} 
                className="w-full bg-white text-[#073229] font-semibold py-3 px-6 rounded-lg border border-white/20"
              >
                Enroll Now
              </button>
            )}
          </div>
        </div>
      )}
    </header>
    <LoginModal 
      isOpen={isLoginOpen} 
      onClose={() => setIsLoginOpen(false)} 
      onOpenRegister={() => setIsRegisterOpen(true)}
    />
    <RegisterModal 
      isOpen={isRegisterOpen} 
      onClose={() => setIsRegisterOpen(false)} 
      onOpenLogin={() => setIsLoginOpen(true)}
      onOpenBriefDetail={(email) => {
        setUserEmail(email)
        setIsBriefDetailOpen(true)
      }}
    />
    <BriefDetailModal 
      isOpen={isBriefDetailOpen} 
      onClose={() => setIsBriefDetailOpen(false)} 
      userEmail={userEmail}
    />
    </>
  )
}

export default Header
