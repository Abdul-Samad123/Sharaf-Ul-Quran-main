import { useMemo } from 'react'
import { Grid2X2, ScrollText, BookOpen, Library, Calendar, Settings } from 'lucide-react'
import logo from '../assets/images/Logo.png'

/**
 * Sidebar component
 * - Visuals match provided mock: dark green background, gold active pill, icons + labels.
 * - Accepts `active` string to highlight the current item.
 * - Calls `onNavigate(key)` when an item is clicked (no routing side-effects here).
 */
export default function Sidebar({ active = 'Qaris', onNavigate }) {
  const items = useMemo(() => ([
    { key: 'Overview', label: 'Overview', Icon: Grid2X2 },
    { key: 'Qaris', label: 'Qaris', Icon: ScrollText },
    { key: 'Quran', label: 'Quran', Icon: BookOpen },
    { key: 'Resources', label: 'Resources', Icon: Library },
    { key: 'Calendar', label: 'Calendar', Icon: Calendar },
    { key: 'Settings', label: 'Settings', Icon: Settings },
  ]), [])

  return (
    <aside className="fixed left-0 top-0 h-screen w-[180px] bg-islamic-green text-white flex flex-col justify-between py-6">
      {/* Top nav */}
      <nav className="px-4 space-y-2">
        {items.map(({ key, label, Icon }) => {
          const isActive = key === active
          return (
            <button
              key={key}
              onClick={() => onNavigate && onNavigate(key)}
              aria-current={isActive ? 'page' : undefined}
              className={[
                'w-full flex items-center gap-3 px-3 py-2 rounded-lg transition-all duration-200',
                'focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-islamic-green focus:ring-white/30',
                isActive
                  ? 'bg-islamic-gold text-islamic-green font-semibold ring-1 ring-[#B08C2E] shadow-[0_2px_8px_rgba(0,0,0,0.12)]'
                  : 'bg-white/5 text-white/90 hover:bg-white/10 border border-white/10'
              ].join(' ')}
            >
              <Icon size={18} className="text-current" />
              <span className="text-sm">{label}</span>
            </button>
          )
        })}
      </nav>

      {/* Logo + copyright */}
      <div className="px-4">
        <div className="flex flex-col items-center gap-3">
          <div className="flex flex-col items-center" style={{ marginTop: '-22px' }}>
            <img src={logo} alt="Sharif Ul Quran" className="h-40 w-auto" />
            <p className="text-[8px] text-white/80 mt-1">  © {new Date().getFullYear()} Sharif ul Quran</p>
          </div>
        </div>
      </div>
    </aside>
  )
} 