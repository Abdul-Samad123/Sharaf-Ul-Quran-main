import { useMemo, useState } from 'react'
import { Home, Calendar, Users, UserCheck, CreditCard, Settings, LayoutGrid, Receipt, Menu, X } from "lucide-react";
import logo from '../assets/images/Logo.png'

/**
 * Admin Dashboard Sidebar
 * Navigation for Admin users only
 * Matches the design: Overview, Appointments, Qari, Students, Transactions, Settings
 */
export default function AdminSidebar({ active = 'Overview', onNavigate }) {
  const [isOpen, setIsOpen] = useState(false)
  const items = useMemo(() => ([
    { key: 'Overview', label: 'Overview', Icon: LayoutGrid, route: '#/admin' },
    { key: 'Appointments', label: 'Appointments', Icon: Calendar, route: '#/admin/appointments' },
    { key: 'Qari', label: 'Qari', Icon: UserCheck, route: '#/admin/qari' },
    { key: 'Students', label: 'Students', Icon: Users, route: '#/admin/students' },
    { key: 'Transactions', label: 'Transactions', Icon: Receipt, route: '#/admin/transactions' },
    { key: 'Settings', label: 'Settings', Icon: Settings, route: '#/admin/settings' },
  ]), [])

  return (
    <>
      {/* Mobile menu button */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="fixed top-4 left-4 z-50 lg:hidden bg-islamic-green text-white p-2 rounded-lg"
        aria-label="Toggle menu"
      >
        {isOpen ? <X size={24} /> : <Menu size={24} />}
      </button>

      {/* Sidebar */}
      <aside className={[
        "fixed left-0 top-0 h-screen w-[180px] bg-islamic-green text-white flex flex-col justify-between py-6 transition-transform duration-300 z-40",
        "lg:translate-x-0",
        isOpen ? "translate-x-0" : "-translate-x-full"
      ].join(" ")}>
        <nav className="px-4 space-y-2">
          {items.map(({ key, label, Icon, route }) => {
            const isActive = key === active
            const handleClick = () => {
              if (onNavigate) onNavigate(key)
              if (route) window.location.hash = route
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
                <span className="text-sm">{label}</span>
              </button>
            )
          })}
        </nav>

        <div className="px-4">
          <div className="flex flex-col items-center gap-3">
            <div className="flex flex-col items-center" style={{ marginTop: '-22px' }}>
              <img src={logo} alt="Sharaf Ul Quran" className="h-32 sm:h-40 w-auto" />
              <p className="text-[7px] sm:text-[8px] text-white/80 mt-1">© {new Date().getFullYear()} Sharaf ul Quran</p>
            </div>
          </div>
        </div>
      </aside>

      {/* Mobile overlay */}
      {isOpen && (
        <div
          className="fixed inset-0 bg-black/50 z-30 lg:hidden"
          onClick={() => setIsOpen(false)}
        />
      )}
    </>
  )
}

