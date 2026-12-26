import { useMemo, useState } from 'react'
import { useBilling } from '../context/useBilling'
import { formatINRCompact } from '../data/mockData'
import { CheckCircleIcon, DocumentIcon, SearchIcon, XCircleIcon } from './Icons'

const MONTH_OPTIONS = ['Dec 2026', 'Nov 2026', 'Oct 2026', 'Sep 2026', 'Aug 2026', 'Jul 2026']

function getInitials(name) {
  return name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0].toUpperCase())
    .join('')
}

export default function SalaryStatement() {
  const {
    branches,
    users,
    salaryPaid,
    salaryRequests,
    salaryHistory,
    requestSalaryPayout,
    decideSalaryRequest,
  } = useBilling()

  const [activeSection, setActiveSection] = useState('requests') // 'requests' | 'report'
  const [requestStatusTab, setRequestStatusTab] = useState('Pending')
  const [selectedMonth, setSelectedMonth] = useState('all')
  const [selectedBranch, setSelectedBranch] = useState('all')
  const [search, setSearch] = useState('')
  const [selectedPayslip, setSelectedPayslip] = useState(null)
  const [showRequestModal, setShowRequestModal] = useState(false)
  const [notice, setNotice] = useState('')

  const [reqForm, setReqForm] = useState(() => {
    const defaultBranch = branches[0]?.name || 'Kochi Branch'
    const branchStaff = users.find((u) => u.branch === defaultBranch && u.role === 'Staff')
    const branchAcc = users.find((u) => u.branch === defaultBranch && u.role === 'Accountant')
    return {
      branch: defaultBranch,
      requestedBy: branchAcc ? `${branchAcc.name} (Accountant)` : `${defaultBranch} Accountant`,
      staffName: branchStaff?.name || users[0]?.name || '',
      role: branchStaff?.role || 'Staff',
      month: 'Dec 2026',
      amount: '16500',
      note: '',
      avatarColor: branchStaff?.avatarColor || 'var(--brand-primary)',
    }
  })

  const q = search.trim().toLowerCase()

  const availableMonths = useMemo(() => {
    const set = new Set(MONTH_OPTIONS)
    salaryPaid.forEach((p) => set.add(p.month))
    salaryRequests.forEach((r) => set.add(r.month))
    salaryHistory.forEach((h) => set.add(h.month))
    return Array.from(set)
  }, [salaryPaid, salaryRequests, salaryHistory])

  const filteredRequests = useMemo(() => {
    return salaryRequests.filter((req) => {
      const monthMatch = selectedMonth === 'all' || req.month === selectedMonth
      const branchMatch = selectedBranch === 'all' || req.branch === selectedBranch
      const statusMatch = requestStatusTab === 'All' || req.status === requestStatusTab
      const searchMatch =
        !q ||
        req.staffName.toLowerCase().includes(q) ||
        req.branch.toLowerCase().includes(q) ||
        req.requestedBy.toLowerCase().includes(q) ||
        req.note.toLowerCase().includes(q)
      return monthMatch && branchMatch && statusMatch && searchMatch
    })
  }, [salaryRequests, selectedMonth, selectedBranch, requestStatusTab, q])

  const filteredPaid = useMemo(() => {
    return salaryPaid.filter((entry) => {
      const monthMatch = selectedMonth === 'all' || entry.month === selectedMonth
      const branchMatch = selectedBranch === 'all' || entry.branch === selectedBranch
      const searchMatch =
        !q ||
        entry.staffName.toLowerCase().includes(q) ||
        entry.branch.toLowerCase().includes(q) ||
        (entry.requestedBy || '').toLowerCase().includes(q)
      return monthMatch && branchMatch && searchMatch
    })
  }, [salaryPaid, selectedMonth, selectedBranch, q])

  const filteredHistory = useMemo(() => {
    return salaryHistory.filter((row) => {
      const monthMatch = selectedMonth === 'all' || row.month === selectedMonth
      const branchMatch = selectedBranch === 'all' || row.branch === selectedBranch
      return monthMatch && branchMatch
    })
  }, [salaryHistory, selectedMonth, selectedBranch])

  const pendingMatchingFilters = useMemo(() => {
    return salaryRequests.filter((req) => {
      const monthMatch = selectedMonth === 'all' || req.month === selectedMonth
      const branchMatch = selectedBranch === 'all' || req.branch === selectedBranch
      return req.status === 'Pending' && monthMatch && branchMatch
    })
  }, [salaryRequests, selectedMonth, selectedBranch])

  const kpis = useMemo(() => {
    const totalPaidAmount = filteredPaid.reduce((sum, entry) => sum + Number(entry.amount || 0), 0)
    const pendingAmount = pendingMatchingFilters.reduce(
      (sum, req) => sum + Number(req.amount || 0),
      0,
    )
    const totalHistoryPayroll = filteredHistory.reduce(
      (sum, row) => sum + Number(row.payroll || 0),
      0,
    )
    return {
      totalPaidAmount,
      paidCount: filteredPaid.length,
      pendingCount: pendingMatchingFilters.length,
      pendingAmount,
      totalHistoryPayroll,
    }
  }, [filteredPaid, pendingMatchingFilters, filteredHistory])

  const branchUsersForRequest = useMemo(
    () => users.filter((u) => u.branch === reqForm.branch),
    [users, reqForm.branch],
  )

  const handleBranchChangeInForm = (nextBranch) => {
    const branchStaff =
      users.find((u) => u.branch === nextBranch && u.role === 'Staff') ||
      users.find((u) => u.branch === nextBranch)
    const branchAcc = users.find((u) => u.branch === nextBranch && u.role === 'Accountant')

    setReqForm((prev) => ({
      ...prev,
      branch: nextBranch,
      requestedBy: branchAcc ? `${branchAcc.name} (Accountant)` : `${nextBranch} Accountant`,
      staffName: branchStaff?.name || '',
      role: branchStaff?.role || 'Staff',
      avatarColor: branchStaff?.avatarColor || 'var(--brand-primary)',
    }))
  }

  const handleStaffChangeInForm = (staffName) => {
    const matched = users.find((u) => u.name === staffName && u.branch === reqForm.branch)
    setReqForm((prev) => ({
      ...prev,
      staffName,
      role: matched?.role || prev.role,
      avatarColor: matched?.avatarColor || prev.avatarColor,
    }))
  }

  const handleSubmitRequest = (e) => {
    e.preventDefault()
    if (!reqForm.staffName.trim() || !Number(reqForm.amount)) return
    requestSalaryPayout(reqForm)
    setActiveSection('requests')
    setRequestStatusTab('Pending')
    setShowRequestModal(false)
    setNotice(
      `Salary request submitted by ${reqForm.requestedBy} for ${reqForm.staffName} (${formatINRCompact(reqForm.amount)}).`,
    )
    setReqForm((prev) => ({ ...prev, note: '' }))
  }

  const handleDecision = (req, decision) => {
    decideSalaryRequest(req.id, decision)
    setNotice(
      decision === 'Approved'
        ? `Approved salary for ${req.staffName} (${req.branch}, ${req.month}) — marked as Paid and updated in Salary Report.`
        : `Rejected salary request for ${req.staffName} (${req.branch}).`,
    )
  }

  const handleExportReportCsv = () => {
    if (filteredPaid.length === 0) return
    const headers = ['staffName', 'role', 'branch', 'month', 'amount', 'status', 'requestedBy', 'paidDate']
    const csvLines = [
      headers.join(','),
      ...filteredPaid.map((row) =>
        headers.map((key) => `"${String(row[key] ?? '').replace(/"/g, '""')}"`).join(','),
      ),
    ]

    const blob = new Blob([csvLines.join('\n')], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `salary-report-${selectedMonth === 'all' ? 'all' : selectedMonth}.csv`
    link.click()
    URL.revokeObjectURL(url)
  }

  const sectionTabs = [
    { id: 'requests', label: `Accountant Salary Requests (${kpis.pendingCount})` },
    { id: 'report', label: 'Salary Report & Paid Statement' },
  ]

  const requestSubTabs = [
    { id: 'All', label: 'All' },
    { id: 'Pending', label: `Pending (${kpis.pendingCount})` },
    { id: 'Approved', label: 'Approved / Paid' },
    { id: 'Rejected', label: 'Rejected' },
  ]

  return (
    <section>
      <div className="page-header">
        <div>
          <div className="page-kicker">ADMIN /</div>
          <h1 className="page-title">Salary Statement &amp; Payroll Approvals</h1>
        </div>

        <div className="header-actions">
          <div className="search-wrap">
            <span className="search-icon">
              <SearchIcon size={15} />
            </span>
            <input
              type="text"
              className="search-box"
              placeholder="Search staff, branch, accountant..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          <select
            aria-label="Select year and month"
            className="select-pill"
            value={selectedMonth}
            onChange={(e) => setSelectedMonth(e.target.value)}
          >
            <option value="all">All Months</option>
            {availableMonths.map((month) => (
              <option key={month} value={month}>
                {month}
              </option>
            ))}
          </select>

          <select
            aria-label="Select branch"
            className="select-pill"
            value={selectedBranch}
            onChange={(e) => setSelectedBranch(e.target.value)}
          >
            <option value="all">Branch (All Branches)</option>
            {branches.map((branch) => (
              <option key={branch.id} value={branch.name}>
                {branch.name}
              </option>
            ))}
          </select>

          <button type="button" className="btn btn-outline" onClick={handleExportReportCsv}>
            Export CSV
          </button>

          <button
            type="button"
            className="btn btn-primary"
            onClick={() => setShowRequestModal(true)}
          >
            + Request Salary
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
      <div className="kpi-grid-3">
        <div className="card">
          <div className="kpi-card-label">TOTAL SALARY PAID</div>
          <div className="kpi-card-value tabular-nums">{formatINRCompact(kpis.totalPaidAmount)}</div>
          <div className="kpi-card-meta">
            <span>{kpis.paidCount} Approved Staff Payouts</span>
          </div>
        </div>

        <div className="card">
          <div className="kpi-card-label">PENDING REQUESTS</div>
          <div className="kpi-card-value tabular-nums">
            {String(kpis.pendingCount).padStart(2, '0')}
          </div>
          <div className="kpi-card-meta">
            <span>Pending Amount: {formatINRCompact(kpis.pendingAmount)}</span>
          </div>
        </div>

        <div className="card">
          <div className="kpi-card-label">BRANCH PAYROLL REPORT</div>
          <div className="kpi-card-value tabular-nums">
            {formatINRCompact(kpis.totalHistoryPayroll)}
          </div>
          <div className="kpi-card-meta">
            <span>{filteredHistory.length} Branch Payroll Cycles</span>
          </div>
        </div>
      </div>

      {/* Main Section Tabs */}
      <div className="tabs-bar">
        {sectionTabs.map((tab) => (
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

      {activeSection === 'requests' && (
        <div>
          <div className="tabs-bar" style={{ marginBottom: 14 }}>
            {requestSubTabs.map((tab) => (
              <button
                key={tab.id}
                type="button"
                className={`tab-btn ${requestStatusTab === tab.id ? 'active' : ''}`}
                onClick={() => setRequestStatusTab(tab.id)}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            {filteredRequests.map((req) => (
              <div
                key={req.id}
                className="card"
                style={{
                  display: 'flex',
                  alignItems: 'flex-start',
                  justifyContent: 'space-between',
                  gap: 16,
                  flexWrap: 'wrap',
                }}
              >
                <div style={{ flex: 1, minWidth: 250 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 6 }}>
                    <div
                      className="avatar"
                      style={{
                        width: 34,
                        height: 34,
                        fontSize: 12,
                        backgroundColor: req.avatarColor,
                      }}
                    >
                      {getInitials(req.staffName)}
                    </div>
                    <div>
                      <h2 className="card-title" style={{ fontSize: 15, margin: 0 }}>
                        Salary Payout Request — {req.staffName}
                      </h2>
                      <div style={{ fontSize: 12.5, color: 'var(--text-secondary)' }}>
                        Requested by: <strong>{req.requestedBy}</strong> • {req.branch}
                      </div>
                    </div>
                  </div>

                  <div style={{ fontSize: 13.5, fontWeight: 700, color: 'var(--text-primary)', marginTop: 6 }}>
                    {req.month} • {formatINRCompact(req.amount)} ({req.role}) — {req.note}
                  </div>

                  {req.status === 'Pending' && (
                    <div style={{ display: 'flex', gap: 10, marginTop: 14 }}>
                      <button
                        type="button"
                        className="btn btn-approve"
                        onClick={() => handleDecision(req, 'Approved')}
                      >
                        <CheckCircleIcon size={15} />
                        <span>Approve &amp; Mark Paid</span>
                      </button>
                      <button
                        type="button"
                        className="btn btn-reject"
                        onClick={() => handleDecision(req, 'Rejected')}
                      >
                        <XCircleIcon size={15} />
                        <span>Reject</span>
                      </button>
                    </div>
                  )}
                </div>

                {req.status !== 'Pending' && (
                  <span
                    className={`badge ${
                      req.status === 'Approved' ? 'badge-green' : 'badge-red'
                    }`}
                  >
                    {req.status === 'Approved' ? 'Salary Paid' : 'Rejected'}
                  </span>
                )}
              </div>
            ))}

            {filteredRequests.length === 0 && (
              <div className="card" style={{ textAlign: 'center', color: 'var(--text-muted)', padding: 28 }}>
                No {requestStatusTab === 'All' ? '' : requestStatusTab.toLowerCase()} salary
                requests match the selected filters.
              </div>
            )}
          </div>
        </div>
      )}

      {activeSection === 'report' && (
        <div className="grid-2" style={{ alignItems: 'start' }}>
          <div className="card">
            <h2 className="card-title" style={{ fontSize: 15 }}>
              Salary Paid Statement
            </h2>

            <div className="data-table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Staff</th>
                    <th>Month</th>
                    <th>Amount &amp; Status</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredPaid.map((entry) => (
                    <tr key={entry.id}>
                      <td>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                          <div className="avatar" style={{ backgroundColor: entry.avatarColor }}>
                            {getInitials(entry.staffName)}
                          </div>
                          <div>
                            <div style={{ fontWeight: 700, fontSize: 13.5 }}>{entry.staffName}</div>
                            <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                              {entry.branch}
                              {entry.requestedBy ? ` • Req: ${entry.requestedBy}` : ''}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td style={{ whiteSpace: 'nowrap', fontSize: 12.5 }}>{entry.month}</td>
                      <td>
                        <div
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: 8,
                            justifyContent: 'flex-end',
                          }}
                        >
                          <strong className="tabular-nums">{formatINRCompact(entry.amount)}</strong>
                          <span className="badge badge-green">{entry.status}</span>
                          <button
                            type="button"
                            title="View payslip"
                            aria-label={`View payslip for ${entry.staffName}`}
                            onClick={() => setSelectedPayslip(entry)}
                            style={{
                              border: '1px solid var(--border-strong)',
                              background: 'var(--surface-hover)',
                              color: 'var(--brand-primary)',
                              borderRadius: 6,
                              padding: '4px 6px',
                              cursor: 'pointer',
                              display: 'inline-flex',
                              alignItems: 'center',
                            }}
                          >
                            <DocumentIcon size={14} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}

                  {filteredPaid.length === 0 && (
                    <tr>
                      <td colSpan={3} style={{ textAlign: 'center', color: 'var(--text-muted)', padding: 24 }}>
                        No paid salary records match the selected filters.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>

          <div className="card">
            <h2 className="card-title" style={{ fontSize: 15 }}>
              Branch-wise Salary Report
            </h2>
            <div className="data-table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Month</th>
                    <th>Branch</th>
                    <th>Staff</th>
                    <th>Payroll</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredHistory.map((row) => (
                    <tr key={row.id}>
                      <td style={{ whiteSpace: 'nowrap' }}>{row.month}</td>
                      <td>{row.branch}</td>
                      <td className="tabular-nums">{row.staffCount ?? '—'}</td>
                      <td className="tabular-nums" style={{ fontWeight: 700 }}>
                        {formatINRCompact(row.payroll)}
                      </td>
                      <td>
                        <span className="badge badge-green">{row.status}</span>
                      </td>
                    </tr>
                  ))}

                  {filteredHistory.length === 0 && (
                    <tr>
                      <td colSpan={5} style={{ textAlign: 'center', color: 'var(--text-muted)', padding: 24 }}>
                        No branch payroll records match the selected filters.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {selectedPayslip && (
        <div className="modal-backdrop" onClick={() => setSelectedPayslip(null)}>
          <div className="modal-card" onClick={(e) => e.stopPropagation()}>
            <h3 style={{ margin: '0 0 8px', fontSize: 17 }}>
              Salary Slip — {selectedPayslip.month}
            </h3>
            <p style={{ margin: '0 0 14px', fontSize: 13, color: 'var(--text-secondary)' }}>
              {selectedPayslip.staffName} • {selectedPayslip.branch}
            </p>
            <div
              style={{
                background: 'var(--surface-hover)',
                border: '1px solid var(--border-subtle)',
                borderRadius: 8,
                padding: 12,
                fontSize: 13,
                display: 'flex',
                flexDirection: 'column',
                gap: 6,
                marginBottom: 16,
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span>Requested By</span>
                <strong>{selectedPayslip.requestedBy || 'Branch Accountant'}</strong>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span>Paid Date</span>
                <strong className="tabular-nums">{selectedPayslip.paidDate || '—'}</strong>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span>Net Paid Amount</span>
                <strong className="tabular-nums">{formatINRCompact(selectedPayslip.amount)}</strong>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span>Payment Status</span>
                <span className="badge badge-green">{selectedPayslip.status}</span>
              </div>
            </div>
            <button
              type="button"
              className="btn btn-primary btn-full"
              onClick={() => setSelectedPayslip(null)}
            >
              Close
            </button>
          </div>
        </div>
      )}

      {showRequestModal && (
        <div className="modal-backdrop" onClick={() => setShowRequestModal(false)}>
          <form
            className="modal-card"
            onClick={(e) => e.stopPropagation()}
            onSubmit={handleSubmitRequest}
          >
            <h3 style={{ margin: '0 0 14px', fontSize: 17 }}>
              Accountant Salary Request to Admin
            </h3>

            <div className="form-group">
              <label className="form-label" htmlFor="sreq-branch">
                Branch
              </label>
              <select
                id="sreq-branch"
                className="form-select"
                value={reqForm.branch}
                onChange={(e) => handleBranchChangeInForm(e.target.value)}
              >
                {branches.map((branch) => (
                  <option key={branch.id} value={branch.name}>
                    {branch.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="sreq-accountant">
                Requested By (Branch Accountant)
              </label>
              <input
                id="sreq-accountant"
                type="text"
                className="form-input"
                value={reqForm.requestedBy}
                onChange={(e) => setReqForm((f) => ({ ...f, requestedBy: e.target.value }))}
                required
              />
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="sreq-staff">
                Staff Member
              </label>
              {branchUsersForRequest.length > 0 ? (
                <select
                  id="sreq-staff"
                  className="form-select"
                  value={reqForm.staffName}
                  onChange={(e) => handleStaffChangeInForm(e.target.value)}
                >
                  {branchUsersForRequest.map((user) => (
                    <option key={user.id} value={user.name}>
                      {user.name} ({user.uniqueId || user.id} • {user.role})
                    </option>
                  ))}
                </select>
              ) : (
                <input
                  id="sreq-staff"
                  type="text"
                  className="form-input"
                  placeholder="Enter staff name"
                  value={reqForm.staffName}
                  onChange={(e) => setReqForm((f) => ({ ...f, staffName: e.target.value }))}
                  required
                />
              )}
            </div>

            <div className="grid-2" style={{ gap: 10 }}>
              <div className="form-group">
                <label className="form-label" htmlFor="sreq-month">
                  Salary Month
                </label>
                <select
                  id="sreq-month"
                  className="form-select"
                  value={reqForm.month}
                  onChange={(e) => setReqForm((f) => ({ ...f, month: e.target.value }))}
                >
                  {availableMonths.map((month) => (
                    <option key={month} value={month}>
                      {month}
                    </option>
                  ))}
                </select>
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="sreq-amount">
                  Salary Amount (₹)
                </label>
                <input
                  id="sreq-amount"
                  type="number"
                  min="1"
                  className="form-input"
                  value={reqForm.amount}
                  onChange={(e) => setReqForm((f) => ({ ...f, amount: e.target.value }))}
                  required
                />
              </div>
            </div>

            <div className="form-group" style={{ marginBottom: 16 }}>
              <label className="form-label" htmlFor="sreq-note">
                Payroll Note
              </label>
              <input
                id="sreq-note"
                type="text"
                className="form-input"
                placeholder="e.g., Full month attendance + overtime"
                value={reqForm.note}
                onChange={(e) => setReqForm((f) => ({ ...f, note: e.target.value }))}
              />
            </div>

            <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end' }}>
              <button
                type="button"
                className="btn btn-outline"
                onClick={() => setShowRequestModal(false)}
              >
                Cancel
              </button>
              <button type="submit" className="btn btn-primary">
                Send Request to Admin
              </button>
            </div>
          </form>
        </div>
      )}
    </section>
  )
}
