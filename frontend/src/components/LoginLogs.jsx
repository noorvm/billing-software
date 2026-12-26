import { useMemo, useState } from 'react'
import { useBilling } from '../context/useBilling'
import { SearchIcon } from './Icons'

function getInitials(name) {
  return name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join('')
}

function getRoleBadgeClass(role) {
  if (role === 'Admin') return 'badge-green'
  if (role === 'Accountant') return 'badge-amber'
  return 'badge-blue'
}

export default function LoginLogs() {
  const { loginLogs, branches, signOutSession } = useBilling()

  const [search, setSearch] = useState('')
  const [selectedBranch, setSelectedBranch] = useState('all')
  const [selectedRole, setSelectedRole] = useState('all')
  const [selectedStatus, setSelectedStatus] = useState('all')
  const [notice, setNotice] = useState('')

  const q = search.trim().toLowerCase()

  const filteredLogs = useMemo(() => {
    return loginLogs.filter((log) => {
      const branchMatch = selectedBranch === 'all' || log.branch === selectedBranch
      const roleMatch = selectedRole === 'all' || log.role === selectedRole
      const statusMatch = selectedStatus === 'all' || log.status === selectedStatus
      const queryMatch =
        !q ||
        log.userName.toLowerCase().includes(q) ||
        log.email.toLowerCase().includes(q) ||
        log.branch.toLowerCase().includes(q) ||
        log.ipAddress.toLowerCase().includes(q) ||
        log.device.toLowerCase().includes(q)
      return branchMatch && roleMatch && statusMatch && queryMatch
    })
  }, [loginLogs, selectedBranch, selectedRole, selectedStatus, q])

  const kpis = useMemo(() => {
    const total = filteredLogs.length
    const active = filteredLogs.filter((l) => l.status === 'Active').length
    const signedOut = filteredLogs.filter((l) => l.status === 'Signed Out').length
    const todayCount = filteredLogs.filter((l) => l.loginDate === '2026-12-03').length
    return { total, active, signedOut, todayCount }
  }, [filteredLogs])

  const handleSignOut = (log) => {
    signOutSession(log.id)
    setNotice(`Ended active session for ${log.userName} (${log.branch}).`)
  }

  const handleExportCsv = () => {
    if (filteredLogs.length === 0) return
    const headers = [
      'userName',
      'email',
      'role',
      'branch',
      'loginDate',
      'loginTime',
      'logoutTime',
      'ipAddress',
      'device',
      'status',
    ]
    const csvLines = [
      headers.join(','),
      ...filteredLogs.map((row) =>
        headers.map((key) => `"${String(row[key] ?? '').replace(/"/g, '""')}"`).join(','),
      ),
    ]

    const blob = new Blob([csvLines.join('\n')], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = 'login-logs.csv'
    link.click()
    URL.revokeObjectURL(url)
  }

  return (
    <section>
      <div className="page-header">
        <div>
          <div className="page-kicker">ADMIN /</div>
          <h1 className="page-title">Login Logs</h1>
        </div>

        <div className="header-actions">
          <div className="search-wrap">
            <span className="search-icon">
              <SearchIcon size={15} />
            </span>
            <input
              type="text"
              className="search-box"
              placeholder="Search user, IP, device..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          <select
            aria-label="Filter login logs by branch"
            className="select-pill"
            value={selectedBranch}
            onChange={(e) => setSelectedBranch(e.target.value)}
          >
            <option value="all">All Branches</option>
            <option value="Head Office">Head Office</option>
            {branches.map((branch) => (
              <option key={branch.id} value={branch.name}>
                {branch.name}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter login logs by role"
            className="select-pill"
            value={selectedRole}
            onChange={(e) => setSelectedRole(e.target.value)}
          >
            <option value="all">All Roles</option>
            <option value="Admin">Admin</option>
            <option value="Accountant">Accountant</option>
            <option value="Staff">Staff</option>
          </select>

          <select
            aria-label="Filter login logs by session status"
            className="select-pill"
            value={selectedStatus}
            onChange={(e) => setSelectedStatus(e.target.value)}
          >
            <option value="all">All Sessions</option>
            <option value="Active">Active</option>
            <option value="Signed Out">Signed Out</option>
          </select>

          <button type="button" className="btn btn-primary" onClick={handleExportCsv}>
            Export CSV
          </button>
        </div>
      </div>

      {notice && (
        <div className="notice-banner">
          <span>{notice}</span>
          <button
            type="button"
            className="btn btn-outline"
            style={{ padding: '2px 8px', fontSize: 12 }}
            onClick={() => setNotice('')}
          >
            Dismiss
          </button>
        </div>
      )}

      {/* KPI Row */}
      <div className="kpi-grid-4">
        <div className="card">
          <div className="kpi-card-label">TOTAL LOGINS</div>
          <div className="kpi-card-value tabular-nums">{kpis.total}</div>
          <div className="kpi-card-meta">
            <span>Matching login records</span>
          </div>
        </div>

        <div className="card">
          <div className="kpi-card-label">CURRENTLY LOGGED IN</div>
          <div className="kpi-card-value tabular-nums">{kpis.active}</div>
          <div className="kpi-card-meta">
            <span className="kpi-delta-positive">Active sessions</span>
          </div>
        </div>

        <div className="card">
          <div className="kpi-card-label">SIGNED OUT</div>
          <div className="kpi-card-value tabular-nums">{kpis.signedOut}</div>
          <div className="kpi-card-meta">
            <span>Completed shifts/sessions</span>
          </div>
        </div>

        <div className="card">
          <div className="kpi-card-label">TODAY&apos;S LOGINS</div>
          <div className="kpi-card-value tabular-nums">{kpis.todayCount}</div>
          <div className="kpi-card-meta">
            <span>Recorded on 2026-12-03</span>
          </div>
        </div>
      </div>

      {/* Login History Table */}
      <div className="card">
        <h2 className="card-title">Application Login Activity</h2>
        <div className="data-table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>User</th>
                <th>Role</th>
                <th>Branch</th>
                <th>Login Date &amp; Time</th>
                <th>Logout Time</th>
                <th>Device &amp; IP</th>
                <th>Status</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {filteredLogs.map((log) => (
                <tr key={log.id}>
                  <td>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                      <div className="avatar" style={{ backgroundColor: log.avatarColor }}>
                        {getInitials(log.userName)}
                      </div>
                      <div>
                        <div style={{ fontWeight: 700, fontSize: 13.5 }}>{log.userName}</div>
                        <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>{log.email}</div>
                      </div>
                    </div>
                  </td>
                  <td>
                    <span className={`badge ${getRoleBadgeClass(log.role)}`}>{log.role}</span>
                  </td>
                  <td>{log.branch}</td>
                  <td className="tabular-nums" style={{ whiteSpace: 'nowrap' }}>
                    <div style={{ fontWeight: 600 }}>{log.loginDate}</div>
                    <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>{log.loginTime}</div>
                  </td>
                  <td className="tabular-nums" style={{ whiteSpace: 'nowrap' }}>
                    {log.logoutTime}
                  </td>
                  <td>
                    <div style={{ fontSize: 13 }}>{log.device}</div>
                    <div className="tabular-nums" style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                      {log.ipAddress}
                    </div>
                  </td>
                  <td>
                    <span
                      className={`badge ${
                        log.status === 'Active' ? 'badge-green' : 'badge-amber'
                      }`}
                    >
                      {log.status}
                    </span>
                  </td>
                  <td>
                    {log.status === 'Active' ? (
                      <button
                        type="button"
                        className="btn btn-outline"
                        style={{ padding: '4px 10px', fontSize: 12 }}
                        onClick={() => handleSignOut(log)}
                      >
                        Sign Out
                      </button>
                    ) : (
                      <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>Closed</span>
                    )}
                  </td>
                </tr>
              ))}

              {filteredLogs.length === 0 && (
                <tr>
                  <td colSpan={8} style={{ textAlign: 'center', color: 'var(--text-muted)', padding: 24 }}>
                    No login logs match the selected filters.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  )
}
