
import { useEffect, useState } from 'react'
import RoleBasedSidebar from './components/RoleBasedSidebar'
import QariSidebar from './components/QariSidebar'
import QarisPage from './components/QarisPage'
import Hero from './components/Hero'
import AboutUs from './components/AboutUs'
import UniqueApproach from './components/UniqueApproach'
import PopularCourses from './components/PopularCourses'
import FreeTrialCTA from './components/FreeTrialCTA'
import Testimonials from './components/Testimonials'
import FAQ from './components/FAQ'
import Header from './components/Header'
import Footer from './components/Footer'
import QuranPreview from './components/QuranPreview'
import StudentSettings from './components/studentsettings'
import QariSettingsWithGuard from './components/QariSettings'
import StudentsManagementWithGuard from './components/StudentsManagement'
import RoleBasedOverview from './components/RoleBasedOverview'
import { getUserRole, isAuthenticated, USER_ROLES } from './utils/roleUtils'
import Quran from './components/Quran'
import EnhancedCalendar from './components/EnhancedCalendar'
import CalendlyCalendar from './components/CalendlyCalendar'
import BookingManager from './components/BookingManager'
import StudentBookingPortal from './components/StudentBookingPortal'
import QariEarnings from './components/QariEarnings'
import QariAvailability from './components/QariAvailability'
import QariTopBar from './components/QariTopBar'
import Resources from './components/resources'
import QariAppointments from './components/QariAppointments'
import QariProfilePage from './components/QariProfilePage'

export default function App() {
  const [route, setRoute] = useState(window.location.hash || '#/')
  const [currentPage, setCurrentPage] = useState('Overview')
  const [authState, setAuthState] = useState({ authenticated: false, user: null })
  const [loadingTimeout, setLoadingTimeout] = useState(false)

  useEffect(() => {
    // If redirected back from OAuth, capture token from URL like: http://host/?token=...#/portal
    const params = new URLSearchParams(window.location.search)
    const token = params.get('token')
    const oauth = params.get('oauth')
    
    if (token) {
      localStorage.setItem('token', token)
      // Optional: clean query string
      const cleanUrl = window.location.origin + window.location.pathname + window.location.hash
      window.history.replaceState({}, '', cleanUrl)
    }
    
    // If OAuth signup, store OAuth data and clean URL
    if (oauth === 'true') {
      const email = params.get('email')
      const name = params.get('name')
      const source = params.get('source')
      
      if (email && name) {
        const oauthData = { email, name, source }
        localStorage.setItem('oauthData', JSON.stringify(oauthData))
        
        // Clean query string
        const cleanUrl = window.location.origin + window.location.pathname + window.location.hash
        window.history.replaceState({}, '', cleanUrl)
      }
    }

    const onHashChange = () => setRoute(window.location.hash || '#/')
    window.addEventListener('hashchange', onHashChange)
    
    // Listen for auth state changes
    const handleAuthStateChange = (event) => {
      setAuthState(event.detail)
    }
    window.addEventListener('authStateChanged', handleAuthStateChange)
    
    return () => {
      window.removeEventListener('hashchange', onHashChange)
      window.removeEventListener('authStateChanged', handleAuthStateChange)
    }
  }, [])

  // Sync currentPage with route changes
  useEffect(() => {
    const routeToPageMap = {
      '#/overview': 'Overview',
      '#/quran': 'Quran',
      '#/resources': 'Resources',
      '#/calendly-calendar': 'CalendlyCalendar',
      '#/bookings': 'Bookings',
      '#/students': 'Students',
      '#/qaris': 'Qaris',
      '#/settings': 'Settings',
      // Qari dashboard routes
      '#/qari/overview': 'Overview',
      '#/qari/appointment': 'Appointment',
      '#/qari/availability': 'Availability',
      '#/qari/quran': 'Quran',
      '#/qari/resources': 'Resources',
      '#/qari/settings': 'Settings',
      '#/qari/earnings': 'Earnings'
    }
    
    const page = routeToPageMap[route]
    if (page && page !== currentPage) {
      setCurrentPage(page)
    }
  }, [route, currentPage])

  // Backward compatibility: redirect old "#\/wari" routes to new "#\/qari" routes
  useEffect(() => {
    if (route.startsWith('#/wari')) {
      const target = route.replace('#/wari', '#/qari')
      window.location.hash = target
    }
  }, [route])

  // Backward compatibility: redirect deprecated qari path to resources
  useEffect(() => {
    if (route === '#/qari/quran-resources') {
      window.location.hash = '#/qari/resources'
    }
  }, [route])

  const isDashboard = route === '#/dashboard'
  const isQuranPreview = route === '#/quranpreview'
  const isPortal = route === '#/portal'
  const isQariDashboard = route.startsWith('#/qari')
  const isEnhancedCalendar = route === '#/enhanced-calendar'
  const isCalendlyCalendar = route === '#/calendly-calendar'
  const isBookingManager = route === '#/bookings'
  const isOverview = route === '#/overview'
  const isQuran = route === '#/quran'
  const isResources = route === '#/resources'
  const isStudents = route === '#/students'
  const isQaris = route === '#/qaris'
  const isSettings = route === '#/settings'
  const userAuthenticated = authState.authenticated || isAuthenticated()
  const showHeader = !userAuthenticated
  const userRole = getUserRole()

  // Add timeout for loading state
  useEffect(() => {
    if (userAuthenticated && isPortal && !userRole) {
      const timeout = setTimeout(() => {
        setLoadingTimeout(true)
        console.log('App: Loading timeout reached, trying to force refresh user data')
        
        // Try to force refresh user data from token
        const token = localStorage.getItem('token')
        if (token) {
          try {
            const payload = JSON.parse(atob(token.split('.')[1]))
            const userFromToken = {
              id: payload.userId,
              email: payload.email,
              role: payload.role,
              name: payload.name || payload.email?.split('@')[0] || 'User'
            }
            localStorage.setItem('user', JSON.stringify(userFromToken))
            console.log('App: Force refreshed user data from token:', userFromToken)
            window.location.reload()
            return
          } catch (error) {
            console.error('App: Error force refreshing user data:', error)
          }
        }
        
        // If token refresh fails, redirect to home
        window.location.hash = '#/'
      }, 5000) // 5 second timeout

      return () => clearTimeout(timeout)
    }
  }, [userAuthenticated, isPortal, userRole])
  
  // Debug logging
  console.log('App: userAuthenticated =', userAuthenticated)
  console.log('App: userRole =', userRole)
  console.log('App: route =', route)
  console.log('App: isPortal =', route === '#/portal')

  // Ensure Qari users use the Qari dashboard routes
  useEffect(() => {
    if (!userAuthenticated) return
    if (userRole !== USER_ROLES.QARI) return
    const legacyPortalRoutes = new Set([
      '#/portal',
      '#/overview',
      '#/quran',
      '#/resources',
      '#/calendly-calendar',
      '#/bookings',
      '#/students',
      '#/qaris',
      '#/settings',
      '#/dashboard',
      '#/'
    ])
    if (legacyPortalRoutes.has(route)) {
      window.location.hash = '#/qari/overview'
    }
  }, [userAuthenticated, userRole, route])

  // Render appropriate component based on current page and user role
  const renderPortalContent = () => {
    switch (currentPage) {
      case 'Overview':
        return <RoleBasedOverview />
      case 'Quran':
        return <Quran />
      case 'Resources':
        return <Resources />
      case 'CalendlyCalendar':
        return <EnhancedCalendar />
      case 'Bookings':
        return userRole === USER_ROLES.STUDENT ? <StudentBookingPortal /> : <BookingManager />
      case 'Students':
        return <StudentsManagementWithGuard />
      case 'Qaris':
        return <QarisPage />
      case 'Settings':
        return userRole === USER_ROLES.STUDENT ? <StudentSettings /> : <QariSettingsWithGuard />
      default:
        return <div className="p-8"><h1 className="text-2xl font-bold">Overview</h1><p>Welcome to your dashboard!</p></div>
    }
  }

  // Render Qari dashboard content (simple placeholders)
  const renderQariContent = () => {
    switch (currentPage) {
      case 'Overview':
        return <RoleBasedOverview />
      case 'Appointment':
        return <QariAppointments />
      case 'Availability':
        return <QariAvailability />
      case 'Quran':
        return <Quran />
      case 'Resources':
        return <Resources />
      case 'Settings':
        return <QariSettingsWithGuard />
      case 'Earnings':
        return <QariEarnings />
      default:
        return <div className="p-8"><h1 className="text-2xl font-bold">Qari</h1></div>
    }
  }

  // Only show portal when routed to "#/portal" and user is authenticated
  if (userAuthenticated && isPortal) {
    // IMPORTANT: Redirect Qari users to their dedicated dashboard BEFORE rendering
    if (userRole === USER_ROLES.QARI) {
      window.location.hash = '#/qari/overview'
      return null
    }
    
    const handleNavigate = (key) => {
      setCurrentPage(key)
    }
    
    // If user role is not detected, show a loading state with timeout
    if (!userRole) {
      // Check if we have a token but no user role - this might be a timing issue
      const token = localStorage.getItem('token')
      const userData = localStorage.getItem('user')
      
      console.log('App: No user role detected. Token:', !!token, 'User data:', !!userData)
      
      // If we have a token but no user data, try to fetch user profile
      if (token && !userData) {
        // This will be handled by the Header component's auth check
        return (
          <div className="min-h-screen bg-gray-50 pt-24 flex items-center justify-center">
            <div className="text-center">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-islamic-green mx-auto mb-4"></div>
              <p className="text-gray-600">Loading your dashboard...</p>
              <p className="text-sm text-gray-500 mt-2">Fetching user profile...</p>
              <div className="flex gap-2 mt-4">
                <button 
                  onClick={() => {
                    // Try to force refresh user data from token
                    const token = localStorage.getItem('token')
                    if (token) {
                      try {
                        const payload = JSON.parse(atob(token.split('.')[1]))
                        const userFromToken = {
                          id: payload.userId,
                          email: payload.email,
                          role: payload.role,
                          name: payload.name || payload.email?.split('@')[0] || 'User'
                        }
                        localStorage.setItem('user', JSON.stringify(userFromToken))
                        console.log('Manual refresh: User data from token:', userFromToken)
                        window.location.reload()
                      } catch (error) {
                        console.error('Manual refresh error:', error)
                        alert('Failed to refresh user data')
                      }
                    }
                  }} 
                  className="px-4 py-2 bg-islamic-green text-white rounded-lg hover:bg-islamic-green/90 transition-colors"
                >
                  Refresh User Data
                </button>
                <button 
                  onClick={() => {
                    // Clear localStorage and redirect to home
                    localStorage.removeItem('token')
                    localStorage.removeItem('user')
                    window.location.hash = '#/'
                    window.location.reload()
                  }} 
                  className="px-4 py-2 bg-red-500 text-white rounded-lg hover:bg-red-600 transition-colors"
                >
                  Reset & Go Home
                </button>
              </div>
            </div>
          </div>
        )
      }
      
      // If no token at all, redirect to home
      if (!token) {
        window.location.hash = '#/'
        return null
      }
      
      return (
        <div className="min-h-screen bg-gray-50 pt-24 flex items-center justify-center">
          <div className="text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-islamic-green mx-auto mb-4"></div>
            <p className="text-gray-600">Loading your dashboard...</p>
            <p className="text-sm text-gray-500 mt-2">Setting up your account...</p>
            <button 
              onClick={() => window.location.reload()} 
              className="mt-4 px-4 py-2 bg-islamic-green text-white rounded-lg hover:bg-islamic-green/90 transition-colors"
            >
              Refresh Page
            </button>
          </div>
        </div>
      )
    }
    
    return (
      <div className={`min-h-screen bg-gray-50 ${showHeader ? 'pt-24' : ''}`}>
        {showHeader && <Header />}
        <div className="flex">
          <RoleBasedSidebar active={currentPage} onNavigate={handleNavigate} />
          <div className="ml-0 lg:ml-[180px] flex-1 w-full">
            {currentPage !== 'Resources' && (
              <div className="p-2 sm:p-4 border-b border-gray-200 bg-white flex justify-end">
                <QariTopBar />
              </div>
            )}
            {renderPortalContent()}
          </div>
        </div>
      </div>
    )
  }

  // Qari dashboard: only accessible to Qari users
  if (isQariDashboard) {
    // Redirect non-Qari users to their appropriate dashboard
    if (userAuthenticated && userRole && userRole !== USER_ROLES.QARI) {
      if (userRole === USER_ROLES.STUDENT) {
        window.location.hash = '#/portal'
      } else {
        window.location.hash = '#/overview'
      }
      return null
    }
    
    const handleNavigate = (key) => {
      setCurrentPage(key)
    }

    // If navigated to base "#/qari" route, redirect to overview
    if (route === '#/qari') {
      window.location.hash = '#/qari/overview'
    }

    return (
      <div className={`min-h-screen bg-gray-50 ${showHeader ? 'pt-24' : ''}`}>
        {showHeader && <Header />}
        <div className="flex">
          <QariSidebar active={currentPage} onNavigate={handleNavigate} />
          <div className="ml-0 lg:ml-[180px] flex-1 w-full">
            <div className="p-4 border-b border-gray-200 bg-white flex justify-end">
            
            </div>
            {renderQariContent()}
          </div>
        </div>
      </div>
    )
  }

  if (isDashboard) {
    const handleNavigate = (key) => {
      console.log('navigate ->', key)
    }
    return (
      <div className={`min-h-screen bg-gray-50 ${showHeader ? 'pt-24' : ''}`}>
        {showHeader && <Header />}
        <div className="flex">
          <RoleBasedSidebar active="Qaris" onNavigate={handleNavigate} />
          <div className="ml-[180px] flex-1">
            <QarisPage />
          </div>
        </div>
      </div>
    )
  }

  if (isQuranPreview) {
    return (
      <div className="min-h-screen">
        <QuranPreview />
      </div>
    )
  }

  // Direct routes for all main pages
  if (userAuthenticated) {
    // Overview route - redirect Qari users to their dashboard
    if (isOverview) {
      if (userRole === USER_ROLES.QARI) {
        window.location.hash = '#/qari/overview'
        return null
      }
      
      return (
        <div className={`min-h-screen bg-gray-50 ${showHeader ? 'pt-24' : ''}`}>
        {showHeader && <Header />}
          <div className="flex">
            <RoleBasedSidebar active="Overview" onNavigate={() => {}} />
            <div className="ml-0 lg:ml-[180px] flex-1 w-full">
              <div className="p-2 sm:p-4 border-b border-gray-200 bg-white flex justify-end">
                <QariTopBar />
              </div>
              <RoleBasedOverview />
            </div>
          </div>
        </div>
      )
    }

    // Quran route
    if (isQuran) {
      return (
        <div className={`min-h-screen bg-gray-50 ${showHeader ? 'pt-24' : ''}`}>
        {showHeader && <Header />}
          <div className="flex">
            <RoleBasedSidebar active="Quran" onNavigate={() => {}} />
            <div className="ml-[180px] flex-1">
              <div className="p-4 border-b border-gray-200 bg-white flex justify-end">
                <QariTopBar />
              </div>
              <Quran />
            </div>
          </div>
        </div>
      )
    }

    // Resources route
    if (isResources) {
      return (
        <div className={`min-h-screen bg-gray-50 ${showHeader ? 'pt-24' : ''}`}>
        {showHeader && <Header />}
          <div className="flex">
            <RoleBasedSidebar active="Resources" onNavigate={() => {}} />
            <div className="ml-0 lg:ml-[180px] flex-1 w-full">
              <Resources />
            </div>
          </div>
        </div>
      )
    }

    // Enhanced Calendar route
    if (isEnhancedCalendar) {
      const handleNavigate = (key) => {
        setCurrentPage(key)
      }
      
      return (
        <div className={`min-h-screen bg-gray-50 ${showHeader ? 'pt-24' : ''}`}>
        {showHeader && <Header />}
          <div className="flex">
            <RoleBasedSidebar active="CalendlyCalendar" onNavigate={handleNavigate} />
            <div className="ml-[180px] flex-1">
              <div className="p-4 border-b border-gray-200 bg-white flex justify-end">
                <QariTopBar />
              </div>
              <EnhancedCalendar />
            </div>
          </div>
        </div>
      )
    }

    // Calendly Calendar route
    if (isCalendlyCalendar) {
      const handleNavigate = (key) => {
        setCurrentPage(key)
      }
      
      return (
        <div className={`min-h-screen bg-gray-50 ${showHeader ? 'pt-24' : ''}`}>
        {showHeader && <Header />}
          <div className="flex">
            <RoleBasedSidebar active="CalendlyCalendar" onNavigate={handleNavigate} />
            <div className="ml-[180px] flex-1">
              <div className="p-4 border-b border-gray-200 bg-white flex justify-end">
                <QariTopBar />
              </div>
              <EnhancedCalendar />
            </div>
          </div>
        </div>
      )
    }

    // Booking Manager route
    if (isBookingManager) {
      const handleNavigate = (key) => {
        setCurrentPage(key)
      }
      
      return (
        <div className={`min-h-screen bg-gray-50 ${showHeader ? 'pt-24' : ''}`}>
        {showHeader && <Header />}
          <div className="flex">
            <RoleBasedSidebar active="Bookings" onNavigate={handleNavigate} />
            <div className="ml-[180px] flex-1">
              <div className="p-4 border-b border-gray-200 bg-white flex justify-end">
                <QariTopBar />
              </div>
              <BookingManager />
            </div>
          </div>
        </div>
      )
    }

    // Students route
    if (isStudents) {
      const handleNavigate = (key) => {
        setCurrentPage(key)
      }
      
      return (
        <div className={`min-h-screen bg-gray-50 ${showHeader ? 'pt-24' : ''}`}>
        {showHeader && <Header />}
          <div className="flex">
            <RoleBasedSidebar active="Students" onNavigate={handleNavigate} />
            <div className="ml-[180px] flex-1">
              <div className="p-4 border-b border-gray-200 bg-white flex justify-end">
                <QariTopBar />
              </div>
              <StudentsManagementWithGuard />
            </div>
          </div>
        </div>
      )
    }

    // Qaris route
    if (isQaris) {
      const handleNavigate = (key) => {
        setCurrentPage(key)
      }
      
      return (
        <div className={`min-h-screen bg-gray-50 ${showHeader ? 'pt-24' : ''}`}>
          {showHeader && <Header />}
          <div className="flex">
            <RoleBasedSidebar active="Qaris" onNavigate={handleNavigate} />
            <div className="ml-[180px] flex-1">
              <div className="p-4 border-b border-gray-200 bg-white flex justify-end">
                <QariTopBar />
              </div>
              <QarisPage />
            </div>
          </div>
        </div>
      )
    }

    // Settings route
    if (isSettings) {
      const handleNavigate = (key) => {
        setCurrentPage(key)
      }
      
      return (
        <div className={`min-h-screen bg-gray-50 ${showHeader ? 'pt-24' : ''}`}>
          {showHeader && <Header />}
          <div className="flex">
            <RoleBasedSidebar active="Settings" onNavigate={handleNavigate} />
            <div className="ml-[180px] flex-1">
              <div className="p-4 border-b border-gray-200 bg-white flex justify-end">
                <QariTopBar />
              </div>
              {userRole === USER_ROLES.STUDENT ? <StudentSettings /> : <QariSettingsWithGuard />}
            </div>
          </div>
        </div>
      )
    }

  }

  return (
    <div className="min-h-screen pt-24">
      <Header />
      <Hero />
      <AboutUs />
      <UniqueApproach />
      <PopularCourses />
      <FreeTrialCTA />
      <Testimonials />
      <FAQ />
      <Footer />

      {/* Global Islamic Pattern Background */}
      <div className="fixed inset-0 pointer-events-none z-0">
        <div className="islamic-pattern w-full h-full opacity-20 lg:opacity-30"></div>
      </div>
    </div>
  )
}