import { NavLink, useNavigate } from 'react-router-dom'
import { useBilling } from '../context/useBilling'
import {
  ActivityLogIcon,
  AttendanceIcon,
  BranchUsersIcon,
  ChevronRightIcon,
  DocumentIcon,
  FolderSettingsIcon,
  GridIcon,
  InboxIcon,
  LogoutIcon,
  MessageIcon,
  ReportChartIcon,
  UserPlusIcon,
} from './Icons'

const navItems = [
  { to: '/dashboard', label: 'Dashboard', Icon: GridIcon },
  { to: '/branches', label: 'Branch management', Icon: BranchUsersIcon },
  { to: '/users', label: 'User creation', Icon: UserPlusIcon },
  { to: '/attendance', label: 'Attendance', Icon: AttendanceIcon },
  { to: '/approvals', label: 'Approval inbox', Icon: InboxIcon },
  { to: '/messages', label: 'Messages', Icon: MessageIcon },
  { to: '/salary', label: 'Salary statement', Icon: DocumentIcon },
  { to: '/reports', label: 'Reports', Icon: ReportChartIcon },
  { to: '/settings', label: 'Company & system', Icon: FolderSettingsIcon },
]

export default function Sidebar({ isOpen, onClose }) {
  const navigate = useNavigate()
  const { loginLogs } = useBilling()
  const activeLoginCount = loginLogs.filter((log) => log.status === 'Active').length

  const handleLogout = () => {
    navigate('/dashboard')
    onClose?.()
  }

  return (
    <aside className={`sidebar ${isOpen ? 'open' : ''}`}>
      <div className="sidebar-top">
        <div className="sidebar-brand">Billing Admin</div>

        <nav className="sidebar-nav" aria-label="Admin navigation">
          {navItems.map(({ to, label, Icon }) => (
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
              <span className="sidebar-chevron">
                <ChevronRightIcon size={14} />
              </span>
            </NavLink>
          ))}
        </nav>
      </div>

      <div className="sidebar-bottom">
        <div className="sidebar-log-section">
          <NavLink
            to="/logs"
            onClick={onClose}
            className={({ isActive }) =>
              `sidebar-link sidebar-log-link ${isActive ? 'active' : ''}`
            }
          >
            <span className="sidebar-link-left">
              <ActivityLogIcon size={16} />
              <span>Login Logs</span>
            </span>
            <span className="sidebar-log-badge">{activeLoginCount} active</span>
          </NavLink>
        </div>

        <button type="button" className="sidebar-logout" onClick={handleLogout}>
          <LogoutIcon size={16} />
          <span>Log out</span>
        </button>
      </div>
    </aside>
  )
}
