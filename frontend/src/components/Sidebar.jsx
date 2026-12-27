import { NavLink } from 'react-router-dom'
import { useBilling } from '../context/useBilling'
import {
  BranchUsersIcon,
  ChevronRightIcon,
  FolderSettingsIcon,
  GridIcon,
  PackageIcon,
  ReceiptIcon,
  ReportChartIcon,
} from './Icons'

const navItems = [
  { to: '/dashboard', label: 'Dashboard', Icon: GridIcon },
  { to: '/billing', label: 'Billing', Icon: ReceiptIcon },
  { to: '/inventory', label: 'Inventory', Icon: PackageIcon, badgeKey: 'lowStock' },
  { to: '/customers', label: 'Customers', Icon: BranchUsersIcon },
  { to: '/reports', label: 'Reports', Icon: ReportChartIcon },
  { to: '/settings', label: 'Store Settings', Icon: FolderSettingsIcon },
]

export default function Sidebar({ isOpen, onClose }) {
  const { products, settings } = useBilling()
  const lowStockCount = products.filter(
    (p) => Number(p.qty) <= Number(p.lowStockThreshold || 5),
  ).length

  return (
    <aside className={`sidebar ${isOpen ? 'open' : ''}`}>
      <div className="sidebar-top">
        <div className="sidebar-brand">Single-Owner POS</div>

        <nav className="sidebar-nav" aria-label="POS navigation">
          {navItems.map(({ to, label, Icon, badgeKey }) => (
            <NavLink
              key={to}
              to={to}
              onClick={onClose}
              className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}
            >
              <span className="sidebar-link-left">
                <Icon size={16} />
                <span>{label}</span>
              </span>
              {badgeKey === 'lowStock' && lowStockCount > 0 ? (
                <span className="sidebar-log-badge">{lowStockCount} low</span>
              ) : (
                <span className="sidebar-chevron">
                  <ChevronRightIcon size={14} />
                </span>
              )}
            </NavLink>
          ))}
        </nav>
      </div>

      <div className="sidebar-bottom">
        <div style={{ padding: '4px 10px', fontSize: 12, color: 'var(--sidebar-text)' }}>
          <div style={{ fontWeight: 600, color: '#f4f7f4' }}>
            {settings.ownerName || 'Store Owner'}
          </div>
          <div style={{ opacity: 0.75, fontSize: 11.5 }}>
            {settings.ownerRole || 'Owner / Operator'}
          </div>
        </div>
      </div>
    </aside>
  )
}
