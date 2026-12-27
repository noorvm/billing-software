import { useEffect, useRef, useState } from 'react'
import { NavLink, Outlet } from 'react-router-dom'
import { useBilling } from '../context/useBilling'
import { FolderSettingsIcon, MenuIcon } from './Icons'
import Sidebar from './Sidebar'

function getInitials(name) {
  return (name || 'Owner')
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join('')
}

export default function Layout() {
  const { settings } = useBilling()
  const profileMenuRef = useRef(null)

  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [profileMenuOpen, setProfileMenuOpen] = useState(false)

  const ownerInitials = getInitials(settings.ownerName || 'Owner')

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
          <span className="site-topbar-title">
            {settings.companyName || 'Malabar Mart & POS'}
          </span>
        </div>

        <div className="site-topbar-right">
          <div className="sidebar-profile-wrap" ref={profileMenuRef}>
            <button
              type="button"
              className="sidebar-admin-avatar"
              title={`${settings.ownerName || 'Store Owner'} Menu`}
              aria-label="Toggle owner profile menu"
              aria-expanded={profileMenuOpen}
              onClick={() => setProfileMenuOpen((prev) => !prev)}
            >
              {settings.ownerPhotoUrl ? (
                <img src={settings.ownerPhotoUrl} alt={settings.ownerName || 'Store Owner'} />
              ) : (
                <span>{ownerInitials}</span>
              )}
              <span className="sidebar-admin-dot" />
            </button>

            {profileMenuOpen && (
              <div className="sidebar-profile-dropdown" role="menu" aria-label="Owner profile menu">
                <div className="sidebar-profile-dropdown-header">
                  <div className="sidebar-profile-name">
                    {settings.ownerName || 'Store Owner'}
                  </div>
                  <div className="sidebar-profile-role">
                    {settings.ownerRole || 'Owner / Operator'}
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
                    <span>Store Settings</span>
                  </span>
                </NavLink>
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
