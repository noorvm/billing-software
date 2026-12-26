import { useMemo, useState } from 'react'
import { useBilling } from '../context/useBilling'
import { CheckCircleIcon, SearchIcon, XCircleIcon } from './Icons'

export default function ApprovalInbox() {
  const { approvals, updateApprovalStatus } = useBilling()
  const [activeTab, setActiveTab] = useState('Pending')
  const [search, setSearch] = useState('')

  const pendingCount = useMemo(
    () => approvals.filter((item) => item.status === 'Pending').length,
    [approvals],
  )

  const visibleItems = useMemo(() => {
    const q = search.trim().toLowerCase()
    return approvals.filter((item) => {
      const tabMatch = activeTab === 'All' || item.status === activeTab
      const searchMatch =
        !q ||
        item.type.toLowerCase().includes(q) ||
        item.requestedBy.toLowerCase().includes(q) ||
        item.detail.toLowerCase().includes(q)
      return tabMatch && searchMatch
    })
  }, [approvals, activeTab, search])

  const tabs = [
    { id: 'All', label: 'All' },
    { id: 'Pending', label: `Pending (${pendingCount})` },
    { id: 'Approved', label: 'Approved' },
    { id: 'Rejected', label: 'Rejected' },
  ]

  return (
    <section>
      <div className="page-header">
        <div>
          <div className="page-kicker">ADMIN /</div>
          <h1 className="page-title">Approval Inbox</h1>
        </div>

        <div className="header-actions">
          <div className="search-wrap">
            <span className="search-icon">
              <SearchIcon size={15} />
            </span>
            <input
              type="text"
              className="search-box"
              placeholder="Search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
        </div>
      </div>

      <div className="tabs-bar">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            type="button"
            className={`tab-btn ${activeTab === tab.id ? 'active' : ''}`}
            onClick={() => setActiveTab(tab.id)}
          >
            {tab.label}
          </button>
        ))}
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        {visibleItems.map((item) => (
          <div
            key={item.id}
            className="card"
            style={{
              display: 'flex',
              alignItems: item.compactActions ? 'center' : 'flex-start',
              justifyContent: 'space-between',
              gap: 16,
              flexWrap: 'wrap',
            }}
          >
            <div style={{ flex: 1, minWidth: 240 }}>
              <h2 className="card-title" style={{ fontSize: 15, marginBottom: 6 }}>
                {item.type}
              </h2>
              <div style={{ fontSize: 13, color: 'var(--text-secondary)', marginBottom: 3 }}>
                Requested by: {item.requestedBy}
              </div>
              <div style={{ fontSize: 13.5, fontWeight: 700, color: 'var(--text-primary)' }}>
                {item.detail}
              </div>

              {item.status === 'Pending' && !item.compactActions && (
                <div style={{ display: 'flex', gap: 10, marginTop: 14 }}>
                  <button
                    type="button"
                    className="btn btn-approve"
                    onClick={() => updateApprovalStatus(item.id, 'Approved')}
                  >
                    <CheckCircleIcon size={15} />
                    <span>Approve</span>
                  </button>
                  <button
                    type="button"
                    className="btn btn-reject"
                    onClick={() => updateApprovalStatus(item.id, 'Rejected')}
                  >
                    <XCircleIcon size={15} />
                    <span>Reject</span>
                  </button>
                </div>
              )}
            </div>

            {item.status === 'Pending' && item.compactActions ? (
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <button
                  type="button"
                  title="Approve"
                  aria-label="Approve request"
                  onClick={() => updateApprovalStatus(item.id, 'Approved')}
                  style={{
                    width: 28,
                    height: 28,
                    borderRadius: '50%',
                    border: 'none',
                    background: 'var(--green-bg)',
                    color: 'var(--green-text)',
                    cursor: 'pointer',
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <CheckCircleIcon size={15} />
                </button>
                <span style={{ color: 'var(--text-muted)', fontSize: 13 }}>→</span>
                <button
                  type="button"
                  title="Reject"
                  aria-label="Reject request"
                  onClick={() => updateApprovalStatus(item.id, 'Rejected')}
                  style={{
                    width: 28,
                    height: 28,
                    borderRadius: '50%',
                    border: 'none',
                    background: 'var(--red-bg)',
                    color: 'var(--red-text)',
                    cursor: 'pointer',
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <XCircleIcon size={15} />
                </button>
              </div>
            ) : (
              item.status !== 'Pending' && (
                <span
                  className={`badge ${
                    item.status === 'Approved' ? 'badge-green' : 'badge-red'
                  }`}
                >
                  {item.status}
                </span>
              )
            )}
          </div>
        ))}

        {visibleItems.length === 0 && (
          <div className="card" style={{ textAlign: 'center', color: 'var(--text-muted)', padding: 28 }}>
            No {activeTab === 'All' ? '' : activeTab.toLowerCase()} approval requests found.
          </div>
        )}
      </div>
    </section>
  )
}
