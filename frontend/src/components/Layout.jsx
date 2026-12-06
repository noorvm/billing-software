import { useEffect, useRef, useState } from 'react'
import { NavLink, Outlet, useNavigate } from 'react-router-dom'
import { useBilling } from '../context/useBilling'
import { ActivityLogIcon, FolderSettingsIcon, LogoutIcon, MenuIcon } from './Icons'
import Sidebar from './Sidebar'

function getAdminInitials(name) {
  return (name || 'Admin')
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join('')
}

export default function Layout() {
  const navigate = useNavigate()
  const { loginLogs, settings } = useBilling()
  const profileMenuRef = useRef(null)

  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [profileMenuOpen, setProfileMenuOpen] = useState(false)

  const activeLoginCount = loginLogs.filter((log) => log.status === 'Active').length
  const adminInitials = getAdminInitials(settings.adminName || 'Admin')

  useEffect(() => {
    if (!profileMenuOpen) return undefined

    const handleOutsideClick = (e) => {
      if (profileMenuRef.current && !profileMenuRef.current.contains(e.target)) {
        setProfileMenuOpen(false)
      }
    }

    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        setProfileMenuOpen(false)
      }
    }

    document.addEventListener('mousedown', handleOutsideClick)
    document.addEventListener('keydown', handleKeyDown)
    return () => {
      document.removeEventListener('mousedown', handleOutsideClick)
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [profileMenuOpen])

  const handleLogout = () => {
    setProfileMenuOpen(false)
    setSidebarOpen(false)
    navigate('/dashboard')
  }

  return (
    <div className="site-shell">
      <header className="site-topbar">
        <div className="site-topbar-left">
          <button
            type="button"
            className="mobile-menu-btn"
            onClick={() => setSidebarOpen((prev) => !prev)}
          >
            <MenuIcon size={16} />
            <span>Menu</span>
          </button>
          <span className="site-topbar-title">{settings.companyName || 'POS Billing Inc'}</span>
        </div>

        <div className="site-topbar-right">
          <div className="sidebar-profile-wrap" ref={profileMenuRef}>
            <button
              type="button"
              className="sidebar-admin-avatar"
              title={`${settings.adminName || 'Admin'} Menu`}
              aria-label="Toggle admin profile menu"
              aria-expanded={profileMenuOpen}
              onClick={() => setProfileMenuOpen((prev) => !prev)}
            >
              {settings.adminPhotoUrl ? (
                <img src={settings.adminPhotoUrl} alt={settings.adminName || 'Admin'} />
              ) : (
                <span>{adminInitials}</span>
              )}
              <span className="sidebar-admin-dot" />
            </button>

            {profileMenuOpen && (
              <div className="sidebar-profile-dropdown" role="menu" aria-label="Admin profile menu">
                <div className="sidebar-profile-dropdown-header">
                  <div style={{ fontSize: 13, fontWeight: 700, color: '#ffffff' }}>
                    {settings.adminName || 'Admin'}
                  </div>
                  <div style={{ fontSize: 11, color: '#94a3b8' }}>
                    {settings.adminRole || 'Super Admin'}
                  </div>
                </div>

                <NavLink
                  to="/settings"
                  role="menuitem"
                  onClick={() => {
                    setProfileMenuOpen(false)
                    setSidebarOpen(false)
                  }}
                  className={({ isActive }) =>
                    `sidebar-dropdown-item ${isActive ? 'active' : ''}`
                  }
                >
                  <span className="sidebar-link-left">
                    <FolderSettingsIcon size={15} />
                    <span>Company &amp; System</span>
                  </span>
                </NavLink>

                <NavLink
                  to="/logs"
                  role="menuitem"
                  onClick={() => {
                    setProfileMenuOpen(false)
                    setSidebarOpen(false)
                  }}
                  className={({ isActive }) =>
                    `sidebar-dropdown-item ${isActive ? 'active' : ''}`
                  }
                >
                  <span className="sidebar-link-left">
                    <ActivityLogIcon size={15} />
                    <span>Login Logs</span>
                  </span>
                  <span className="sidebar-log-badge">{activeLoginCount}</span>
                </NavLink>

                <div className="sidebar-dropdown-divider" />

                <button
                  type="button"
                  role="menuitem"
                  className="sidebar-dropdown-item sidebar-dropdown-item-danger"
                  onClick={handleLogout}
                >
                  <span className="sidebar-link-left">
                    <LogoutIcon size={15} />
                    <span>Log out</span>
                  </span>
                </button>
              </div>
            )}
          </div>
        </div>
      </header>

      <div className="app-shell">
        <Sidebar isOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} />

        <main className="main-content" onClick={() => sidebarOpen && setSidebarOpen(false)}>
          <Outlet />
        </main>
      </div>
    </div>
  )
}
