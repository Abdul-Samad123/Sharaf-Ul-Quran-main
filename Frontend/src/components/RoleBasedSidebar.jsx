import { useMemo, useState, useEffect } from 'react'
import { Grid2X2, ScrollText, BookOpen, Library, Calendar, Settings, Users, UserCheck, Shield, ClipboardList, Menu, X } from 'lucide-react'
import logo from '../assets/images/Logo.png'
import { getUserRole, hasPermission, USER_ROLES } from '../utils/roleUtils'

/**
 * Role-based Sidebar component
 * - Shows different navigation items based on user role
 * - Student: Overview, Quran, Resources, Calendar, Qaris, Settings
 * - Qari: Overview, Quran, Resources, Calendar, Students, Settings
 * - Admin: Overview, Quran, Resources, Calendar, Students, Qaris, Admin Panel, Settings
 */
export default function RoleBasedSidebar({ active = 'Overview', onNavigate }) {
  const [isOpen, setIsOpen] = useState(false)
  const userRole = getUserRole()
  
  // Debug logging
  console.log('RoleBasedSidebar: userRole =', userRole)
  console.log('RoleBasedSidebar: active =', active)

  const getNavigationItems = () => {
    const baseItems = [
      { key: 'Overview', label: 'Overview', Icon: Grid2X2, roles: [USER_ROLES.STUDENT, USER_ROLES.QARI, USER_ROLES.ADMIN] },
      { key: 'Quran', label: 'Quran', Icon: BookOpen, roles: [USER_ROLES.STUDENT, USER_ROLES.QARI, USER_ROLES.ADMIN] },
      { key: 'Resources', label: 'Resources', Icon: Library, roles: [USER_ROLES.STUDENT, USER_ROLES.QARI, USER_ROLES.ADMIN] },
      { key: 'CalendlyCalendar', label: 'Calendly Calendar', Icon: Calendar, roles: [USER_ROLES.STUDENT, USER_ROLES.QARI, USER_ROLES.ADMIN] },
      { key: 'Bookings', label: 'Bookings', Icon: ClipboardList, roles: [USER_ROLES.STUDENT, USER_ROLES.QARI, USER_ROLES.ADMIN] },
    ]

    const roleSpecificItems = []

    // Add Students management for Qari and Admin
    if (hasPermission('canManageStudents')) {
      roleSpecificItems.push({
        key: 'Students',
        label: 'Students',
        Icon: Users,
        roles: [USER_ROLES.QARI, USER_ROLES.ADMIN]
      })
    }

    // Add Qaris section for Students and Admins (Qaris don't need to see other Qaris)
    roleSpecificItems.push({
      key: 'Qaris',
      label: 'Qaris',
      Icon: UserCheck,
      roles: [USER_ROLES.STUDENT, USER_ROLES.ADMIN]
    })

    // Add Admin Panel for Admin only
    if (hasPermission('canAccessAdminPanel')) {
      roleSpecificItems.push({
        key: 'AdminPanel',
        label: 'Admin Panel',
        Icon: Shield,
        roles: [USER_ROLES.ADMIN]
      })
    }

    // Add Settings for all roles
    roleSpecificItems.push({
      key: 'Settings',
      label: 'Settings',
      Icon: Settings,
      roles: [USER_ROLES.STUDENT, USER_ROLES.QARI, USER_ROLES.ADMIN]
    })

    // Filter items based on user role
    const allItems = [...baseItems, ...roleSpecificItems]
    return allItems.filter(item => item.roles.includes(userRole))
  }

  const items = useMemo(() => {
    const navItems = getNavigationItems()
    console.log('RoleBasedSidebar: navigation items =', navItems)
    return navItems
  }, [userRole])

  // Close sidebar when clicking outside on mobile
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (isOpen && !event.target.closest('aside') && !event.target.closest('button[aria-label="Toggle menu"]')) {
        setIsOpen(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [isOpen])

  return (
    <>
      {/* Mobile menu button */}
      <button 
        onClick={() => setIsOpen(!isOpen)}
        className="fixed top-4 left-4 z-50 lg:hidden bg-islamic-green text-white p-2 rounded-lg shadow-lg"
        aria-label="Toggle menu"
      >
        {isOpen ? <X size={24} /> : <Menu size={24} />}
      </button>

      {/* Mobile overlay */}
      {isOpen && (
        <div 
          className="fixed inset-0 bg-black/50 z-30 lg:hidden"
          onClick={() => setIsOpen(false)}
        />
      )}

      <aside className={[
        "fixed left-0 top-0 h-screen bg-islamic-green text-white flex flex-col justify-between py-6 transition-transform duration-300 z-40",
        "lg:translate-x-0",
        isOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0"
      ].join(" ")} style={{ width: 'min(85vw, 180px)' }}>
      {/* Top nav */}
      <nav className="px-4 space-y-2">
        {items.map(({ key, label, Icon }) => {
          const isActive = key === active
          const handleClick = () => {
            console.log('Sidebar navigation clicked:', key)
            
            // Use the onNavigate callback to update currentPage state
            if (onNavigate) {
              console.log('Calling onNavigate with:', key)
              onNavigate(key)
            }
            
            // Also update the URL hash for direct access
            const routeMap = {
              'Overview': '#/overview',
              'Quran': '#/quran',
              'Resources': '#/resources',
              'CalendlyCalendar': '#/calendly-calendar',
              'Bookings': '#/bookings',
              'Students': '#/students',
              'Qaris': '#/qaris',
              'Settings': '#/settings',
              'AdminPanel': '#/admin'
            }
            
            if (routeMap[key]) {
              console.log('Setting hash to:', routeMap[key])
              window.location.hash = routeMap[key]
            }
            
            // Close mobile menu after navigation
            setIsOpen(false)
          }
          
          return (
            <button
              key={key}
              onClick={handleClick}
              aria-current={isActive ? 'page' : undefined}
              className={[
                'w-full flex items-center gap-3 px-3 py-2 rounded-lg transition-all duration-200',
                'focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-islamic-green focus:ring-white/30',
                isActive
                  ? 'bg-islamic-gold text-islamic-green font-semibold ring-1 ring-[#B08C2E] shadow-[0_2px_8px_rgba(0,0,0,0.12)]'
                  : 'bg-white/5 text-white/90 hover:bg-white/10 border border-white/10'
              ].join(' ')}
            >
              <Icon size={18} className="text-current flex-shrink-0" />
              <span className="text-xs sm:text-sm">{label}</span>
            </button>
          )
        })}
      </nav>

      {/* Logo + copyright */}
      <div className="px-4">
        <div className="flex flex-col items-center gap-3">
          <div className="flex flex-col items-center" style={{ marginTop: '-22px' }}>
            <img src={logo} alt="Sharif Ul Quran" className="h-32 sm:h-40 w-auto" />
            <p className="text-[7px] sm:text-[8px] text-white/80 mt-1">© 2025 Sharif ul Quran</p>
          </div>
        </div>
      </div>
    </aside>
    </>
  )
}
