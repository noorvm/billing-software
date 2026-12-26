import { useMemo, useState } from 'react'
import { useBilling } from '../context/useBilling'
import { CheckCircleIcon, SearchIcon, XCircleIcon } from './Icons'

const STATUS_OPTIONS = ['Present', 'Late', 'Half Day', 'On Leave', 'Absent']
const LEAVE_TYPES = ['Casual Leave', 'Medical Leave', 'Half Day Leave', 'Emergency Leave']
const DEFAULT_DATE = '2026-12-03'

function getInitials(name) {
  return name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join('')
}

export default function Attendance() {
  const {
    attendance,
    leaveRequests,
    branches,
    users,
    markAttendance,
    submitLeaveRequest,
    updateLeaveStatus,
  } = useBilling()

  const [activeSection, setActiveSection] = useState('details') // 'details' | 'leave'
  const [leaveFilterTab, setLeaveFilterTab] = useState('Pending')
  const [search, setSearch] = useState('')
  const [selectedBranch, setSelectedBranch] = useState('all')
  const [selectedDate, setSelectedDate] = useState(DEFAULT_DATE)
  const [statusFilter, setStatusFilter] = useState('all')
  const [notice, setNotice] = useState('')
  const [showMarkModal, setShowMarkModal] = useState(false)
  const [showLeaveModal, setShowLeaveModal] = useState(false)

  const [form, setForm] = useState(() => {
    const firstUser = users[0]
    return {
      userId: firstUser?.id || '',
      staffName: firstUser?.name || '',
      role: firstUser?.role || 'Staff',
      branch: firstUser?.branch || branches[0]?.name || 'Kochi Branch',
      date: DEFAULT_DATE,
      checkIn: '09:00 AM',
      checkOut: '06:00 PM',
      status: 'Present',
      note: '',
    }
  })

  const [leaveForm, setLeaveForm] = useState(() => {
    const firstUser = users[0]
    return {
      userId: firstUser?.id || '',
      staffName: firstUser?.name || '',
      role: firstUser?.role || 'Staff',
      branch: firstUser?.branch || branches[0]?.name || 'Kochi Branch',
      leaveType: 'Casual Leave',
      fromDate: '2026-12-04',
      toDate: '2026-12-04',
      reason: '',
    }
  })

  const q = search.trim().toLowerCase()

  const pendingLeaveCount = useMemo(
    () => leaveRequests.filter((item) => item.status === 'Pending').length,
    [leaveRequests],
  )

  const filteredRecords = useMemo(() => {
    return attendance.filter((entry) => {
      const branchMatch = selectedBranch === 'all' || entry.branch === selectedBranch
      const dateMatch = !selectedDate || entry.date === selectedDate
      const statusMatch = statusFilter === 'all' || entry.status === statusFilter
      const queryMatch =
        !q ||
        entry.staffName.toLowerCase().includes(q) ||
        entry.branch.toLowerCase().includes(q) ||
        entry.role.toLowerCase().includes(q) ||
        entry.status.toLowerCase().includes(q) ||
        (entry.note || '').toLowerCase().includes(q)
      return branchMatch && dateMatch && statusMatch && queryMatch
    })
  }, [attendance, selectedBranch, selectedDate, statusFilter, q])

  const filteredLeaves = useMemo(() => {
    return leaveRequests.filter((item) => {
      const statusTabMatch = leaveFilterTab === 'All' || item.status === leaveFilterTab
      const branchMatch = selectedBranch === 'all' || item.branch === selectedBranch
      const queryMatch =
        !q ||
        item.staffName.toLowerCase().includes(q) ||
        item.branch.toLowerCase().includes(q) ||
        item.leaveType.toLowerCase().includes(q) ||
        item.reason.toLowerCase().includes(q)
      return statusTabMatch && branchMatch && queryMatch
    })
  }, [leaveRequests, leaveFilterTab, selectedBranch, q])

  const kpis = useMemo(() => {
    const total = filteredRecords.length
    const present = filteredRecords.filter((r) => r.status === 'Present').length
    const attended = filteredRecords.filter(
      (r) => r.status === 'Present' || r.status === 'Late' || r.status === 'Half Day',
    ).length
    const away = filteredRecords.filter(
      (r) => r.status === 'Absent' || r.status === 'On Leave',
    ).length
    const rate = total > 0 ? Math.round((attended / total) * 100) : 0

    return { total, present, away, rate }
  }, [filteredRecords])

  const branchSummary = useMemo(() => {
    return branches
      .filter((b) => selectedBranch === 'all' || b.name === selectedBranch)
      .map((branch) => {
        const rows = attendance.filter(
          (r) => r.branch === branch.name && (!selectedDate || r.date === selectedDate),
        )
        const present = rows.filter((r) => r.status === 'Present').length
        const attended = rows.filter(
          (r) => r.status === 'Present' || r.status === 'Late' || r.status === 'Half Day',
        ).length
        const away = rows.filter(
          (r) => r.status === 'Absent' || r.status === 'On Leave',
        ).length
        const total = rows.length
        const rate = total > 0 ? Math.round((attended / total) * 100) : 0

        return {
          id: branch.id,
          name: branch.name,
          present,
          away,
          total,
          rate,
        }
      })
  }, [attendance, branches, selectedBranch, selectedDate])

  const staffSummary = useMemo(() => {
    const map = new Map()
    attendance.forEach((row) => {
      if (selectedBranch !== 'all' && row.branch !== selectedBranch) return
      if (
        q &&
        !row.staffName.toLowerCase().includes(q) &&
        !row.branch.toLowerCase().includes(q)
      ) {
        return
      }
      const key = row.staffName.toLowerCase()
      const current = map.get(key) || {
        staffName: row.staffName,
        role: row.role,
        branch: row.branch,
        avatarColor: row.avatarColor,
        present: 0,
        attended: 0,
        away: 0,
        total: 0,
      }
      current.total += 1
      if (row.status === 'Present') {
        current.present += 1
        current.attended += 1
      } else if (row.status === 'Late' || row.status === 'Half Day') {
        current.attended += 1
      } else {
        current.away += 1
      }
      map.set(key, current)
    })

    return Array.from(map.values()).map((item) => ({
      ...item,
      rate: item.total > 0 ? Math.round((item.attended / item.total) * 100) : 0,
    }))
  }, [attendance, selectedBranch, q])

  const handleSelectUser = (userId) => {
    const matched = users.find((u) => u.id === userId)
    if (!matched) {
      setForm((prev) => ({ ...prev, userId: '', staffName: '' }))
      return
    }
    setForm((prev) => ({
      ...prev,
      userId: matched.id,
      staffName: matched.name,
      role: matched.role,
      branch: matched.branch,
    }))
  }

  const handleSelectLeaveUser = (userId) => {
    const matched = users.find((u) => u.id === userId)
    if (!matched) return
    setLeaveForm((prev) => ({
      ...prev,
      userId: matched.id,
      staffName: matched.name,
      role: matched.role,
      branch: matched.branch,
    }))
  }

  const handleMarkSubmit = (e) => {
    e.preventDefault()
    if (!form.staffName.trim() || !form.date) return
    const matchedUser = users.find((u) => u.id === form.userId)
    markAttendance({
      ...form,
      avatarColor: matchedUser?.avatarColor || '#0f5c4d',
    })
    setNotice(`Attendance saved for ${form.staffName.trim()} (${form.date}) as ${form.status}.`)
    setShowMarkModal(false)
    setForm((prev) => ({ ...prev, note: '' }))
  }

  const handleLeaveSubmit = (e) => {
    e.preventDefault()
    if (!leaveForm.staffName.trim() || !leaveForm.fromDate) return
    const matchedUser = users.find((u) => u.id === leaveForm.userId)
    submitLeaveRequest({
      ...leaveForm,
      avatarColor: matchedUser?.avatarColor || '#0f5c4d',
    })
    setActiveSection('leave')
    setLeaveFilterTab('Pending')
    setShowLeaveModal(false)
    setNotice(`Leave request submitted for ${leaveForm.staffName} (${leaveForm.leaveType}).`)
    setLeaveForm((prev) => ({ ...prev, reason: '' }))
  }

  const handleLeaveDecision = (item, decision) => {
    updateLeaveStatus(item.id, decision)
    setNotice(
      decision === 'Approved'
        ? `Approved ${item.leaveType} for ${item.staffName} (${item.fromDate}) and updated attendance.`
        : `Rejected ${item.leaveType} request from ${item.staffName}.`,
    )
  }

  const handleExportCsv = () => {
    if (filteredRecords.length === 0) return
    const headers = ['staffName', 'role', 'branch', 'date', 'checkIn', 'checkOut', 'status', 'note']
    const csvLines = [
      headers.join(','),
      ...filteredRecords.map((row) =>
        headers.map((key) => `"${String(row[key] ?? '').replace(/"/g, '""')}"`).join(','),
      ),
    ]

    const blob = new Blob([csvLines.join('\n')], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `attendance-${selectedDate || 'all'}.csv`
    link.click()
    URL.revokeObjectURL(url)
  }

  const mainSections = [
    { id: 'details', label: 'Attendance Full Details' },
    { id: 'leave', label: `Leave Approval (${pendingLeaveCount})` },
  ]

  const leaveSubTabs = [
    { id: 'All', label: 'All' },
    { id: 'Pending', label: `Pending (${pendingLeaveCount})` },
    { id: 'Approved', label: 'Approved' },
    { id: 'Rejected', label: 'Rejected' },
  ]

  return (
    <section>
      <div className="page-header">
        <div>
          <div className="page-kicker">ADMIN /</div>
          <h1 className="page-title">Attendance</h1>
        </div>

        <div className="header-actions">
          <div className="search-wrap">
            <span className="search-icon">
              <SearchIcon size={15} />
            </span>
            <input
              type="text"
              className="search-box"
              placeholder="Search staff, branch..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          <select
            aria-label="Filter attendance by branch"
            className="select-pill"
            value={selectedBranch}
            onChange={(e) => setSelectedBranch(e.target.value)}
          >
            <option value="all">All Branches</option>
            {branches.map((branch) => (
              <option key={branch.id} value={branch.name}>
                {branch.name}
              </option>
            ))}
          </select>

          {activeSection === 'details' ? (
            <>
              <select
                aria-label="Filter attendance by status"
                className="select-pill"
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
              >
                <option value="all">All Statuses</option>
                {STATUS_OPTIONS.map((status) => (
                  <option key={status} value={status}>
                    {status}
                  </option>
                ))}
              </select>

              <input
                aria-label="Filter attendance by date"
                type="date"
                className="select-pill"
                value={selectedDate}
                onChange={(e) => setSelectedDate(e.target.value)}
              />

              {selectedDate && (
                <button
                  type="button"
                  className="btn btn-outline"
                  onClick={() => setSelectedDate('')}
                >
                  All Dates
                </button>
              )}

              <button type="button" className="btn btn-outline" onClick={handleExportCsv}>
                Export CSV
              </button>

              <button
                type="button"
                className="btn btn-primary"
                onClick={() => setShowMarkModal(true)}
              >
                + Mark Attendance
              </button>
            </>
          ) : (
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => setShowLeaveModal(true)}
            >
              + Request Leave
            </button>
          )}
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
      <div className="kpi-grid-3">
        <div className="card">
          <div className="kpi-card-label">ATTENDANCE RATE</div>
          <div className="kpi-card-value tabular-nums">{kpis.rate}%</div>
          <div className="kpi-card-meta">
            <span>{kpis.total} Logged Entries</span>
          </div>
        </div>

        <div className="card">
          <div className="kpi-card-label">PRESENT</div>
          <div className="kpi-card-value tabular-nums">{kpis.present}</div>
          <div className="kpi-card-meta">
            <span className="kpi-delta-positive">On-time check-ins</span>
          </div>
        </div>

        <div className="card">
          <div className="kpi-card-label">PENDING LEAVE REQUESTS</div>
          <div className="kpi-card-value tabular-nums">{pendingLeaveCount}</div>
          <div className="kpi-card-meta">
            <span>{kpis.away} Absent / On Leave</span>
          </div>
        </div>
      </div>

      {/* Main 2 Sections Tabs */}
      <div className="tabs-bar">
        {mainSections.map((tab) => (
          <button
            key={tab.id}
            type="button"
            className={`tab-btn ${activeSection === tab.id ? 'active' : ''}`}
            onClick={() => setActiveSection(tab.id)}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {activeSection === 'details' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div className="card">
            <h2 className="card-title">
              Attendance Full Details{' '}
              {selectedDate ? `— ${selectedDate}` : '— All Recorded Dates'}
            </h2>

            <div className="data-table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Staff</th>
                    <th>Branch</th>
                    <th>Date</th>
                    <th>Check-In</th>
                    <th>Check-Out</th>
                    <th>Note</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredRecords.map((entry) => (
                    <tr key={entry.id}>
                      <td>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                          <div className="avatar" style={{ backgroundColor: entry.avatarColor }}>
                            {getInitials(entry.staffName)}
                          </div>
                          <div>
                            <div style={{ fontWeight: 700, fontSize: 13.5 }}>{entry.staffName}</div>
                            <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>{entry.role}</div>
                          </div>
                        </div>
                      </td>
                      <td>{entry.branch}</td>
                      <td className="tabular-nums" style={{ whiteSpace: 'nowrap' }}>
                        {entry.date}
                      </td>
                      <td className="tabular-nums" style={{ whiteSpace: 'nowrap' }}>
                        {entry.checkIn}
                      </td>
                      <td className="tabular-nums" style={{ whiteSpace: 'nowrap' }}>
                        {entry.checkOut}
                      </td>
                      <td style={{ color: 'var(--text-secondary)' }}>{entry.note || '—'}</td>
                    </tr>
                  ))}

                  {filteredRecords.length === 0 && (
                    <tr>
                      <td colSpan={6} style={{ textAlign: 'center', color: 'var(--text-muted)', padding: 24 }}>
                        No attendance records match the selected filters.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>

          <div className="grid-2" style={{ alignItems: 'start' }}>
            <div className="card">
              <h2 className="card-title">
                Branch-wise Summary {selectedDate ? `(${selectedDate})` : '(All Dates)'}
              </h2>
              <div className="data-table-wrap">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Branch</th>
                      <th>Present</th>
                      <th>Away</th>
                      <th>Rate</th>
                    </tr>
                  </thead>
                  <tbody>
                    {branchSummary.map((row) => (
                      <tr key={row.id}>
                        <td style={{ fontWeight: 600 }}>{row.name}</td>
                        <td className="tabular-nums">{row.present}</td>
                        <td className="tabular-nums">{row.away}</td>
                        <td>
                          <span
                            className={`badge ${
                              row.rate >= 80
                                ? 'badge-green'
                                : row.rate >= 50
                                  ? 'badge-amber'
                                  : 'badge-red'
                            }`}
                          >
                            {row.rate}%
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="card">
              <h2 className="card-title">Staff Attendance Summary (All Recorded Dates)</h2>
              <div className="data-table-wrap">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Staff</th>
                      <th>Present</th>
                      <th>Away</th>
                      <th>Rate</th>
                    </tr>
                  </thead>
                  <tbody>
                    {staffSummary.map((item) => (
                      <tr key={item.staffName}>
                        <td>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                            <div className="avatar" style={{ backgroundColor: item.avatarColor }}>
                              {getInitials(item.staffName)}
                            </div>
                            <div>
                              <div style={{ fontWeight: 700, fontSize: 13.5 }}>{item.staffName}</div>
                              <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                                {item.role} • {item.branch}
                              </div>
                            </div>
                          </div>
                        </td>
                        <td className="tabular-nums">{item.present}</td>
                        <td className="tabular-nums">{item.away}</td>
                        <td>
                          <span
                            className={`badge ${
                              item.rate >= 80
                                ? 'badge-green'
                                : item.rate >= 50
                                  ? 'badge-amber'
                                  : 'badge-red'
                            }`}
                          >
                            {item.rate}%
                          </span>
                        </td>
                      </tr>
                    ))}

                    {staffSummary.length === 0 && (
                      <tr>
                        <td colSpan={4} style={{ textAlign: 'center', color: 'var(--text-muted)', padding: 24 }}>
                          No staff records match the current filter.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
      )}

      {activeSection === 'leave' && (
        <div>
          <div className="tabs-bar" style={{ marginBottom: 14 }}>
            {leaveSubTabs.map((tab) => (
              <button
                key={tab.id}
                type="button"
                className={`tab-btn ${leaveFilterTab === tab.id ? 'active' : ''}`}
                onClick={() => setLeaveFilterTab(tab.id)}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            {filteredLeaves.map((item) => (
              <div
                key={item.id}
                className="card"
                style={{
                  display: 'flex',
                  alignItems: 'flex-start',
                  justifyContent: 'space-between',
                  gap: 16,
                  flexWrap: 'wrap',
                }}
              >
                <div style={{ flex: 1, minWidth: 240 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 6 }}>
                    <div
                      className="avatar"
                      style={{ width: 32, height: 32, fontSize: 11.5, backgroundColor: item.avatarColor }}
                    >
                      {getInitials(item.staffName)}
                    </div>
                    <div>
                      <h2 className="card-title" style={{ fontSize: 15, margin: 0 }}>
                        {item.leaveType} Request
                      </h2>
                      <div style={{ fontSize: 12.5, color: 'var(--text-secondary)' }}>
                        Requested by: {item.staffName} ({item.role} • {item.branch})
                      </div>
                    </div>
                  </div>

                  <div style={{ fontSize: 13.5, fontWeight: 700, color: 'var(--text-primary)', marginTop: 6 }}>
                    {item.fromDate === item.toDate
                      ? item.fromDate
                      : `${item.fromDate} → ${item.toDate}`}{' '}
                    ({item.days} {item.days === 1 ? 'day' : 'days'}) — {item.reason}
                  </div>

                  {item.status === 'Pending' && (
                    <div style={{ display: 'flex', gap: 10, marginTop: 14 }}>
                      <button
                        type="button"
                        className="btn btn-approve"
                        onClick={() => handleLeaveDecision(item, 'Approved')}
                      >
                        <CheckCircleIcon size={15} />
                        <span>Approve Leave</span>
                      </button>
                      <button
                        type="button"
                        className="btn btn-reject"
                        onClick={() => handleLeaveDecision(item, 'Rejected')}
                      >
                        <XCircleIcon size={15} />
                        <span>Reject</span>
                      </button>
                    </div>
                  )}
                </div>

                {item.status !== 'Pending' && (
                  <span
                    className={`badge ${
                      item.status === 'Approved' ? 'badge-green' : 'badge-red'
                    }`}
                  >
                    {item.status}
                  </span>
                )}
              </div>
            ))}

            {filteredLeaves.length === 0 && (
              <div className="card" style={{ textAlign: 'center', color: 'var(--text-muted)', padding: 28 }}>
                No {leaveFilterTab === 'All' ? '' : leaveFilterTab.toLowerCase()} leave requests
                found.
              </div>
            )}
          </div>
        </div>
      )}

      {showMarkModal && (
        <div className="modal-backdrop" onClick={() => setShowMarkModal(false)}>
          <form
            className="modal-card"
            onClick={(e) => e.stopPropagation()}
            onSubmit={handleMarkSubmit}
          >
            <h3 style={{ margin: '0 0 14px', fontSize: 17 }}>Mark Staff Attendance</h3>

            <div className="form-group">
              <label className="form-label" htmlFor="att-user">
                Select Staff Member
              </label>
              <select
                id="att-user"
                className="form-select"
                value={form.userId}
                onChange={(e) => handleSelectUser(e.target.value)}
              >
                {users.map((user) => (
                  <option key={user.id} value={user.id}>
                    {user.name} ({user.uniqueId || user.id} • {user.role} — {user.branch})
                  </option>
                ))}
                <option value="">Custom Staff Entry</option>
              </select>
            </div>

            {!form.userId && (
              <div className="form-group">
                <label className="form-label" htmlFor="att-custom-name">
                  Staff Name
                </label>
                <input
                  id="att-custom-name"
                  type="text"
                  className="form-input"
                  placeholder="Enter staff name"
                  value={form.staffName}
                  onChange={(e) => setForm((f) => ({ ...f, staffName: e.target.value }))}
                  required
                />
              </div>
            )}

            <div className="grid-2" style={{ gap: 10 }}>
              <div className="form-group">
                <label className="form-label" htmlFor="att-branch">
                  Branch
                </label>
                <select
                  id="att-branch"
                  className="form-select"
                  value={form.branch}
                  onChange={(e) => setForm((f) => ({ ...f, branch: e.target.value }))}
                >
                  {branches.map((branch) => (
                    <option key={branch.id} value={branch.name}>
                      {branch.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="att-date">
                  Date
                </label>
                <input
                  id="att-date"
                  type="date"
                  className="form-input"
                  value={form.date}
                  onChange={(e) => setForm((f) => ({ ...f, date: e.target.value }))}
                  required
                />
              </div>
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="att-status">
                Attendance Status
              </label>
              <select
                id="att-status"
                className="form-select"
                value={form.status}
                onChange={(e) => setForm((f) => ({ ...f, status: e.target.value }))}
              >
                {STATUS_OPTIONS.map((status) => (
                  <option key={status} value={status}>
                    {status}
                  </option>
                ))}
              </select>
            </div>

            {form.status !== 'Absent' && form.status !== 'On Leave' && (
              <div className="grid-2" style={{ gap: 10 }}>
                <div className="form-group">
                  <label className="form-label" htmlFor="att-checkin">
                    Check-In
                  </label>
                  <input
                    id="att-checkin"
                    type="text"
                    className="form-input"
                    placeholder="09:00 AM"
                    value={form.checkIn}
                    onChange={(e) => setForm((f) => ({ ...f, checkIn: e.target.value }))}
                  />
                </div>

                <div className="form-group">
                  <label className="form-label" htmlFor="att-checkout">
                    Check-Out
                  </label>
                  <input
                    id="att-checkout"
                    type="text"
                    className="form-input"
                    placeholder="06:00 PM"
                    value={form.checkOut}
                    onChange={(e) => setForm((f) => ({ ...f, checkOut: e.target.value }))}
                  />
                </div>
              </div>
            )}

            <div className="form-group" style={{ marginBottom: 16 }}>
              <label className="form-label" htmlFor="att-note">
                Remarks / Note
              </label>
              <input
                id="att-note"
                type="text"
                className="form-input"
                placeholder="Optional shift or leave note"
                value={form.note}
                onChange={(e) => setForm((f) => ({ ...f, note: e.target.value }))}
              />
            </div>

            <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end' }}>
              <button
                type="button"
                className="btn btn-outline"
                onClick={() => setShowMarkModal(false)}
              >
                Cancel
              </button>
              <button type="submit" className="btn btn-primary">
                Save Attendance
              </button>
            </div>
          </form>
        </div>
      )}

      {showLeaveModal && (
        <div className="modal-backdrop" onClick={() => setShowLeaveModal(false)}>
          <form
            className="modal-card"
            onClick={(e) => e.stopPropagation()}
            onSubmit={handleLeaveSubmit}
          >
            <h3 style={{ margin: '0 0 14px', fontSize: 17 }}>Submit User Leave Request</h3>

            <div className="form-group">
              <label className="form-label" htmlFor="leave-user">
                Staff / Accountant
              </label>
              <select
                id="leave-user"
                className="form-select"
                value={leaveForm.userId}
                onChange={(e) => handleSelectLeaveUser(e.target.value)}
              >
                {users.map((user) => (
                  <option key={user.id} value={user.id}>
                    {user.name} ({user.uniqueId || user.id} • {user.role} — {user.branch})
                  </option>
                ))}
              </select>
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="leave-type">
                Leave Type
              </label>
              <select
                id="leave-type"
                className="form-select"
                value={leaveForm.leaveType}
                onChange={(e) => setLeaveForm((f) => ({ ...f, leaveType: e.target.value }))}
              >
                {LEAVE_TYPES.map((type) => (
                  <option key={type} value={type}>
                    {type}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid-2" style={{ gap: 10 }}>
              <div className="form-group">
                <label className="form-label" htmlFor="leave-from">
                  From Date
                </label>
                <input
                  id="leave-from"
                  type="date"
                  className="form-input"
                  value={leaveForm.fromDate}
                  onChange={(e) => setLeaveForm((f) => ({ ...f, fromDate: e.target.value }))}
                  required
                />
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="leave-to">
                  To Date
                </label>
                <input
                  id="leave-to"
                  type="date"
                  className="form-input"
                  value={leaveForm.toDate}
                  min={leaveForm.fromDate}
                  onChange={(e) => setLeaveForm((f) => ({ ...f, toDate: e.target.value }))}
                  required
                />
              </div>
            </div>

            <div className="form-group" style={{ marginBottom: 16 }}>
              <label className="form-label" htmlFor="leave-reason">
                Reason
              </label>
              <textarea
                id="leave-reason"
                rows={3}
                className="form-input"
                placeholder="Reason for leave request..."
                value={leaveForm.reason}
                onChange={(e) => setLeaveForm((f) => ({ ...f, reason: e.target.value }))}
                required
              />
            </div>

            <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end' }}>
              <button
                type="button"
                className="btn btn-outline"
                onClick={() => setShowLeaveModal(false)}
              >
                Cancel
              </button>
              <button type="submit" className="btn btn-primary">
                Submit Request
              </button>
            </div>
          </form>
        </div>
      )}
    </section>
  )
}
