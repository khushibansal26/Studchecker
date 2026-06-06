import { useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { Brain, Smile, BookOpen, LayoutDashboard, Menu, X, Timer } from 'lucide-react'
import AISupport from './AISupport'

const NAV_ITEMS = [
  { path: '/mood', label: 'Mood Check-in', icon: Smile },
  { path: '/journal', label: 'Journal', icon: BookOpen },
  { path: '/focus', label: 'Study Timer', icon: Timer },
  { path: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
]

export default function Layout({ children, user }) {
  const location = useLocation()
  const navigate = useNavigate()
  const [sidebarOpen, setSidebarOpen] = useState(false)

  const initials = user?.name
    ? user.name.split(' ').map(w => w[0]).slice(0, 2).join('').toUpperCase()
    : '?'

  return (
    <div className="app-shell">
      {/* Desktop Sidebar */}
      <aside className={`sidebar ${sidebarOpen ? 'open' : ''}`}>
        <div className="sidebar-logo">
          <div className="logo-icon">🧠</div>
          <div>
            <div className="logo-text">MindMap</div>
            <div className="logo-sub">Wellness Tracker</div>
          </div>
        </div>

        <nav className="sidebar-nav">
          {NAV_ITEMS.map(({ path, label, icon: Icon }) => (
            <button
              key={path}
              id={`nav-${label.toLowerCase().replace(/\s+/g, '-')}`}
              className={`nav-item ${location.pathname === path ? 'active' : ''}`}
              onClick={() => { navigate(path); setSidebarOpen(false) }}
            >
              <Icon size={18} />
              {label}
            </button>
          ))}
        </nav>

        {user && (
          <div className="sidebar-footer">
            <div className="user-chip">
              <div className="user-avatar">{initials}</div>
              <div className="user-info">
                <div className="user-name">{user.name}</div>
                <div className="user-exam">{user.exam_type} Aspirant</div>
              </div>
            </div>
          </div>
        )}
      </aside>

      {/* Mobile menu overlay */}
      {sidebarOpen && (
        <div
          style={{
            position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.4)',
            zIndex: 99, backdropFilter: 'blur(2px)',
          }}
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Main content */}
      <main className="main-content">
        {/* Mobile top bar */}
        <div style={{
          display: 'flex', alignItems: 'center', gap: '12px',
          marginBottom: '24px', '@media(minWidth:901px)': { display: 'none' },
        }}>
          <button
            id="mobile-menu-btn"
            style={{
              display: 'flex', background: 'none', border: 'none',
              cursor: 'pointer', padding: '4px', color: 'var(--text)',
            }}
            onClick={() => setSidebarOpen(o => !o)}
          >
            {sidebarOpen ? <X size={24} /> : <Menu size={24} />}
          </button>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <span style={{ fontSize: '1.4rem' }}>🧠</span>
            <span style={{
              fontWeight: '800', fontSize: '1.1rem',
              background: 'linear-gradient(135deg, var(--primary), var(--secondary))',
              WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent',
            }}>MindMap</span>
          </div>
        </div>

        {children}
      </main>

      {/* Mobile bottom nav */}
      <nav className="mobile-nav">
        {NAV_ITEMS.map(({ path, label, icon: Icon }) => (
          <button
            key={path}
            id={`mobile-nav-${path.replace('/', '')}`}
            className={`mobile-nav-item ${location.pathname === path ? 'active' : ''}`}
            onClick={() => navigate(path)}
          >
            <Icon />
            {label.split(' ')[0]}
          </button>
        ))}
      </nav>

      {/* Floating AI Support Widget */}
      {user && <AISupport user={user} />}
    </div>
  )
}
