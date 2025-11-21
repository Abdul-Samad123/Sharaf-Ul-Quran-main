import { useMemo, useState } from 'react'
import { Grid2X2, Calendar, Library, Settings, DollarSign, ClipboardList, BookOpen, Menu, X } from 'lucide-react'
import logo from '../assets/images/Logo.png'

/**
 * Qari Dashboard Sidebar
 * Static nav for Qari with custom sections
 */
export default function QariSidebar({ active = 'Overview', onNavigate }) {
  const [isOpen, setIsOpen] = useState(false)
  const items = useMemo(() => ([
    { key: 'Overview', label: 'Overview', Icon: Grid2X2, route: '#/qari/overview' },
    { key: 'Appointment', label: 'Appointment', Icon: ClipboardList, route: '#/qari/appointment' },
    { key: 'Availability', label: 'Availability', Icon: Calendar, route: '#/qari/availability' },
    { key: 'Quran', label: 'Quran', Icon: BookOpen, route: '#/qari/quran' },
    { key: 'Resources', label: 'Resources', Icon: Library, route: '#/qari/resources' },
    { key: 'Settings', label: 'Settings', Icon: Settings, route: '#/qari/settings' },
    { key: 'Earnings', label: 'Earnings', Icon: DollarSign, route: '#/qari/earnings' },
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
        "fixed left-0 top-0 h-screen bg-islamic-green text-white flex flex-col justify-between py-6 transition-transform duration-300 z-40",
        "lg:translate-x-0",
        isOpen ? "translate-x-0" : "-translate-x-full"
      ].join(" ")} style={{ width: 'min(85vw, 180px)' }}>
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
                  'w-full flex items-center gap-2 sm:gap-3 px-2 sm:px-3 py-2 rounded-lg transition-all duration-200',
                  'focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-islamic-green focus:ring-white/30',
                  isActive
                    ? 'bg-islamic-gold text-islamic-green font-semibold ring-1 ring-[#B08C2E] shadow-[0_2px_8px_rgba(0,0,0,0.12)]'
                    : 'bg-white/5 text-white/90 hover:bg-white/10 border border-white/10'
                ].join(' ')}
              >
                <Icon size={16} className="text-current flex-shrink-0" />
                <span className="text-xs sm:text-sm text-left leading-tight">{label}</span>
              </button>
            )
          })}
        </nav>

        <div className="px-4">
          <div className="flex flex-col items-center gap-3">
            <div className="flex flex-col items-center" style={{ marginTop: '-22px' }}>
              <img src={logo} alt="Sharif Ul Quran" className="h-32 sm:h-40 w-auto" />
              <p className="text-[7px] sm:text-[8px] text-white/80 mt-1">© {new Date().getFullYear()} Sharif ul Quran</p>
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


