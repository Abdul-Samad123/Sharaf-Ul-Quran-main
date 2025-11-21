import { useEffect, useState } from 'react'
import AdminSidebar from './components/AdminSidebar'
import AdminPanel from './components/AdminPanel'
import AdminStudents from './components/AdminStudents'
import AdminQari from './components/AdminQari'
import AdminSettings from './components/AdminSettings'
import AdminAppointments from './components/AdminAppointments'
import AdminTransactions from './components/AdminTransactions'
import QariProfilePage from './components/QariProfilePage'
import { isAuthenticated, getUserRole, isAdmin } from './utils/roleutils'
import { getCurrentAdminPage, navigateToAdminRoute, isQariProfileRoute, getQariIdFromRoute } from './utils/routeutils'
import './App.css'

function App() {
  const [route, setRoute] = useState(window.location.hash || '#/')
  const [authState, setAuthState] = useState({ authenticated: false, user: null })

  useEffect(() => {
    const mockAdmin = {
      id: 1,
      email: 'admin@test.com',
      role: 'admin',
      name: 'Test Admin'
    }

    if (!localStorage.getItem('user')) {
      localStorage.setItem('user', JSON.stringify(mockAdmin))
      localStorage.setItem('token', 'mock-token-for-testing')
      console.log('Mock admin user created for testing')
    }

    // If redirected back from OAuth, capture token from URL
    const params = new URLSearchParams(window.location.search)
    const token = params.get('token')

    if (token) {
      localStorage.setItem('token', token)
      // Clean query string
      const cleanUrl = window.location.origin + window.location.pathname + window.location.hash
      window.history.replaceState({}, '', cleanUrl)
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

  const userAuthenticated = authState.authenticated || isAuthenticated()
  const userRole = getUserRole()
  const userIsAdmin = isAdmin()
  const adminPage = getCurrentAdminPage(route)

  const handleNavigate = (page) => {
    navigateToAdminRoute(page)
  }

  // Check if it's a qari profile page route
  if (isQariProfileRoute(route)) {
    const qariId = getQariIdFromRoute(route)
    return (
      <div className="min-h-screen bg-gray-50">
        <div className="flex relative">
          <AdminSidebar active="Qari" onNavigate={handleNavigate} />
          <main className="ml-0 lg:ml-[180px] flex-1 w-full min-w-0">
            <QariProfilePage
              qariId={qariId}
              onBack={() => navigateToAdminRoute('Qari')}
            />
          </main>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col">
      <div className="flex flex-1 relative">
        <AdminSidebar active={adminPage} onNavigate={handleNavigate} />
        <main className="ml-0 lg:ml-[180px] flex-1 w-full min-w-0 pt-16 lg:pt-0 flex flex-col">
          <div className="flex-1 h-full">
            {adminPage === 'Overview' && <AdminPanel />}
            {adminPage === 'Appointments' && <AdminAppointments />}
            {adminPage === 'Qari' && <AdminQari />}
            {adminPage === 'Students' && <AdminStudents />}
            {adminPage === 'Transactions' && <AdminTransactions />}
            {adminPage === 'Settings' && <AdminSettings />}
          </div>
        </main>
      </div>
    </div>
  )
}

export default App