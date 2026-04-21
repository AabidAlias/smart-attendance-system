import { useState } from 'react'
import { Outlet, NavLink, useNavigate } from 'react-router-dom'
import { useAuth } from '../hooks/useAuth'
import {
  LayoutDashboard, Users, ScanFace, ClipboardList,
  BarChart3, LogOut, Menu, X, Cpu, ChevronRight
} from 'lucide-react'

const RIcon = () => (
  <svg width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.8" viewBox="0 0 24 24">
    <polyline points="22 12 18 12 15 21 9 3 6 12 2 12" />
  </svg>
)

const navItems = [
  { to: '/dashboard',   icon: LayoutDashboard, label: 'Dashboard' },
  { to: '/students',    icon: Users,            label: 'Students' },
  { to: '/attendance',  icon: ScanFace,         label: 'Live Attendance' },
  { to: '/logs',        icon: ClipboardList,    label: 'Attendance Logs' },
  { to: '/reports',     icon: BarChart3,        label: 'Reports' },
  { to: '/r-analytics', icon: RIcon,            label: 'R Analytics' },
]

export default function Layout() {
  const { admin, logout } = useAuth()
  const navigate = useNavigate()
  const [sidebarOpen, setSidebarOpen] = useState(false)

  const handleLogout = () => {
    logout()
    navigate('/login')
  }

  return (
    <div className="flex min-h-screen" style={{ background: 'var(--color-bg)' }}>
      {/* ── Sidebar ─────────────────────────────────────────────────────── */}
      <aside className={`
        fixed inset-y-0 left-0 z-50 w-64 flex flex-col transition-transform duration-300
        lg:translate-x-0 lg:static lg:z-auto
        ${sidebarOpen ? 'translate-x-0' : '-translate-x-full'}
      `} style={{ background: 'var(--color-surface)', borderRight: '1px solid var(--color-border)' }}>

        {/* Logo */}
        <div className="flex items-center gap-3 px-6 py-5 border-b" style={{ borderColor: 'var(--color-border)' }}>
          <div className="w-9 h-9 rounded-xl flex items-center justify-center ring-pulse"
            style={{ background: 'rgba(37,162,107,0.15)', border: '1px solid rgba(37,162,107,0.3)' }}>
            <Cpu size={18} className="text-primary-400" />
          </div>
          <div>
            <p className="text-sm font-bold text-primary-300 tracking-wide">SmartAttend</p>
            <p className="text-xs" style={{ color: 'var(--color-muted)' }}>AI Powered</p>
          </div>
          <button onClick={() => setSidebarOpen(false)} className="ml-auto lg:hidden" style={{ color: 'var(--color-muted)' }}>
            <X size={18} />
          </button>
        </div>

        {/* Nav */}
        <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
          {navItems.map(({ to, icon: Icon, label }) => (
            <NavLink key={to} to={to} onClick={() => setSidebarOpen(false)}
              className={({ isActive }) => `
                flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all duration-200 group
                ${isActive
                  ? 'text-white'
                  : 'hover:text-white'
                }
              `}
              style={({ isActive }) => isActive
                ? { background: 'rgba(37,162,107,0.2)', color: '#7dd8ac', border: '1px solid rgba(37,162,107,0.25)' }
                : { color: 'var(--color-muted)', border: '1px solid transparent' }
              }
            >
              <Icon size={16} />
              {label}
              <ChevronRight size={12} className="ml-auto opacity-0 group-hover:opacity-50 transition-opacity" />
            </NavLink>
          ))}
        </nav>

        {/* Admin info + logout */}
        <div className="px-4 py-4 border-t" style={{ borderColor: 'var(--color-border)' }}>
          <div className="flex items-center gap-3 mb-3 px-2">
            <div className="w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold"
              style={{ background: 'rgba(37,162,107,0.2)', color: '#48be87' }}>
              {admin?.name?.[0]?.toUpperCase() || 'A'}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-xs font-semibold truncate" style={{ color: 'var(--color-text)' }}>{admin?.name || 'Admin'}</p>
              <p className="text-xs truncate" style={{ color: 'var(--color-muted)' }}>{admin?.email}</p>
            </div>
          </div>
          <button onClick={handleLogout}
            className="w-full flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-medium transition-all duration-200"
            style={{ color: '#f87171', background: 'rgba(239,68,68,0.08)', border: '1px solid rgba(239,68,68,0.15)' }}
            onMouseEnter={e => e.currentTarget.style.background = 'rgba(239,68,68,0.16)'}
            onMouseLeave={e => e.currentTarget.style.background = 'rgba(239,68,68,0.08)'}
          >
            <LogOut size={13} />
            Sign Out
          </button>
        </div>
      </aside>

      {/* Mobile overlay */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-40 bg-black/60 lg:hidden" onClick={() => setSidebarOpen(false)} />
      )}

      {/* ── Main content ────────────────────────────────────────────────── */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Topbar */}
        <header className="flex items-center gap-4 px-6 py-4 border-b lg:hidden"
          style={{ borderColor: 'var(--color-border)', background: 'var(--color-surface)' }}>
          <button onClick={() => setSidebarOpen(true)} style={{ color: 'var(--color-muted)' }}>
            <Menu size={20} />
          </button>
          <span className="text-sm font-semibold text-primary-300">SmartAttend</span>
        </header>

        <main className="flex-1 overflow-auto p-6 animate-fade-in">
          <Outlet />
        </main>
      </div>
    </div>
  )
}