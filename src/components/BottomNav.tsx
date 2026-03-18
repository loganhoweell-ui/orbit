import { useLocation, useNavigate } from 'react-router-dom'
import { Home, Activity, History, Settings } from 'lucide-react'

const TABS = [
  { path: '/dashboard', icon: Home,     label: 'Home'    },
  { path: '/track',     icon: Activity, label: 'Track'   },
  { path: '/history',   icon: History,  label: 'History' },
  { path: '/settings',  icon: Settings, label: 'Settings'},
]

const NAV_PATHS = TABS.map((t) => t.path)

export default function BottomNav() {
  const location = useLocation()
  const navigate = useNavigate()

  if (!NAV_PATHS.includes(location.pathname)) return null

  return (
    <nav className="bottom-nav flex border-t border-gray-800 bg-gray-900 flex-shrink-0">
      {TABS.map(({ path, icon: Icon, label }) => {
        const active = location.pathname === path
        return (
          <button
            key={path}
            onClick={() => navigate(path)}
            className={`flex-1 flex flex-col items-center gap-1 py-3 transition-colors ${
              active ? 'text-brand-400' : 'text-gray-600 hover:text-gray-400'
            }`}
          >
            <Icon className={`w-6 h-6 ${active ? 'stroke-[2.5]' : 'stroke-2'}`} />
            <span className={`text-[10px] font-semibold tracking-wide ${active ? 'text-brand-400' : 'text-gray-600'}`}>
              {label}
            </span>
          </button>
        )
      })}
    </nav>
  )
}
