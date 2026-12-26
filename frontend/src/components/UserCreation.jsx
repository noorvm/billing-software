import { useMemo, useRef, useState } from 'react'
import { useBilling } from '../context/useBilling'
import { UploadCloudIcon } from './Icons'

const TABS = [
  { id: 'all', label: 'All Users' },
  { id: 'Staff', label: 'Staff Members' },
  { id: 'Accountant', label: 'Accountants' },
]

function getInitials(name) {
  return name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join('')
}

function UserRow({ user, showBranchInSubtext }) {
  return (
    <div
      style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: 12,
        paddingBottom: 10,
        borderBottom: '1px solid var(--surface-sunken)',
        flexWrap: 'wrap',
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
        {user.photoUrl ? (
          <img
            src={user.photoUrl}
            alt={user.name}
            className="avatar"
            style={{ objectFit: 'cover' }}
          />
        ) : (
          <div className="avatar" style={{ backgroundColor: user.avatarColor }}>
            {getInitials(user.name)}
          </div>
        )}
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
            <span style={{ fontWeight: 700, fontSize: 13.5 }}>{user.name}</span>
            <span
              className="tabular-nums"
              style={{
                fontSize: 11,
                fontWeight: 600,
                color: 'var(--text-secondary)',
                background: 'var(--surface-sunken)',
                border: '1px solid var(--border-subtle)',
                borderRadius: 4,
                padding: '1px 6px',
              }}
            >
              {user.uniqueId || user.id}
            </span>
          </div>
          <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>
            {showBranchInSubtext
              ? user.role === 'Staff'
                ? user.branch
                : `${user.role} • ${user.branch}`
              : `${user.role} • ${user.email}`}
          </div>
        </div>
      </div>

      <span className={`badge ${user.role === 'Accountant' ? 'badge-amber' : 'badge-blue'}`}>
        {user.role}
      </span>
    </div>
  )
}

export default function UserCreation() {
  const { users, branches, addUser } = useBilling()
  const uniqueIdRef = useRef(null)
  const photoInputRef = useRef(null)

  const [activeTab, setActiveTab] = useState('all')
  const [branchFilter, setBranchFilter] = useState('all')
  const [branchSort, setBranchSort] = useState('none') // 'none' | 'asc' | 'desc'
  const [form, setForm] = useState({
    uniqueId: '',
    name: '',
    email: '',
    phone: '',
    role: 'Staff',
    branch: 'Kochi Branch',
    photoUrl: '',
    photoName: '',
  })
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')

  const filteredUsers = useMemo(() => {
    const byRoleAndBranch = users.filter((u) => {
      const roleMatch = activeTab === 'all' || u.role === activeTab
      const branchMatch = branchFilter === 'all' || u.branch === branchFilter
      return roleMatch && branchMatch
    })

    if (branchSort === 'none') return byRoleAndBranch

    return [...byRoleAndBranch].sort((a, b) => {
      const branchCmp = a.branch.localeCompare(b.branch)
      if (branchCmp !== 0) {
        return branchSort === 'asc' ? branchCmp : -branchCmp
      }
      return a.name.localeCompare(b.name)
    })
  }, [users, activeTab, branchFilter, branchSort])

  const groupedByBranch = useMemo(() => {
    if (branchSort === 'none') return null
    const groups = new Map()
    filteredUsers.forEach((user) => {
      const list = groups.get(user.branch) || []
      list.push(user)
      groups.set(user.branch, list)
    })
    return Array.from(groups.entries())
  }, [filteredUsers, branchSort])

  const handleToggleBranchSort = () => {
    setBranchSort((prev) => {
      if (prev === 'none') return 'asc'
      if (prev === 'asc') return 'desc'
      return 'none'
    })
  }

  const branchSortLabel =
    branchSort === 'asc'
      ? 'Branch Sort: A–Z'
      : branchSort === 'desc'
        ? 'Branch Sort: Z–A'
        : 'Sort by Branch'

  const handleQuickRole = (role) => {
    setForm((f) => ({ ...f, role }))
    uniqueIdRef.current?.focus()
  }

  const handlePhotoChange = (e) => {
    const file = e.target.files?.[0]
    if (!file) return
    const previewUrl = URL.createObjectURL(file)
    setForm((f) => ({ ...f, photoUrl: previewUrl, photoName: file.name }))
    setError('')
  }

  const handleClearPhoto = () => {
    setForm((f) => ({ ...f, photoUrl: '', photoName: '' }))
    if (photoInputRef.current) {
      photoInputRef.current.value = ''
    }
  }

  const handleSubmit = (e) => {
    e.preventDefault()
    const result = addUser(form)
    if (!result?.ok) {
      setError(result?.error || 'Could not add user.')
      setNotice('')
      return
    }

    setError('')
    setNotice(
      `Added ${form.name.trim()} (ID: ${form.uniqueId.trim()}, ${form.role}) to ${form.branch}.`,
    )
    setForm((f) => ({
      ...f,
      uniqueId: '',
      name: '',
      email: '',
      phone: '',
      photoUrl: '',
      photoName: '',
    }))
    if (photoInputRef.current) {
      photoInputRef.current.value = ''
    }
  }

  return (
    <section>
      <div className="page-header">
        <div>
          <div className="page-kicker">ADMIN /</div>
          <h1 className="page-title">User Creation</h1>
        </div>

        <div className="header-actions">
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => handleQuickRole('Staff')}
          >
            + Create Staff
          </button>
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => handleQuickRole('Accountant')}
          >
            + Create Accountant
          </button>
        </div>
      </div>

      <div className="tabs-bar">
        {TABS.map((tab) => (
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

      {error && (
        <div
          className="notice-banner"
          style={{
            background: 'var(--red-bg)',
            borderColor: 'var(--red-border)',
            color: 'var(--red-text)',
          }}
        >
          <span>{error}</span>
          <button
            type="button"
            className="btn btn-outline"
            style={{ padding: '2px 8px', fontSize: 12 }}
            onClick={() => setError('')}
          >
            Dismiss
          </button>
        </div>
      )}

      <div className="grid-2" style={{ alignItems: 'start' }}>
        {/* Add New User Form */}
        <form className="card" onSubmit={handleSubmit}>
          <h2 className="card-title" style={{ fontSize: 15 }}>
            Add New User
          </h2>

          <div className="form-group">
            <label className="form-label" htmlFor="user-unique-id">
              Unique User ID
            </label>
            <input
              id="user-unique-id"
              ref={uniqueIdRef}
              type="text"
              className="form-input"
              placeholder="e.g., USR-1007"
              value={form.uniqueId}
              onChange={(e) => {
                setForm((f) => ({ ...f, uniqueId: e.target.value }))
                if (error) setError('')
              }}
              required
            />
          </div>

          <div className="form-group">
            <span className="form-label">User Photo</span>
            <input
              ref={photoInputRef}
              type="file"
              accept="image/*"
              style={{ display: 'none' }}
              onChange={handlePhotoChange}
            />
            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
              <button
                type="button"
                onClick={() => photoInputRef.current?.click()}
                style={{
                  flex: 1,
                  border: '1.5px dashed var(--border-strong)',
                  background: 'var(--surface-hover)',
                  borderRadius: 8,
                  padding: '12px 14px',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 12,
                  color: 'var(--text-secondary)',
                }}
              >
                {form.photoUrl ? (
                  <img
                    src={form.photoUrl}
                    alt="User preview"
                    style={{
                      width: 44,
                      height: 44,
                      borderRadius: '50%',
                      objectFit: 'cover',
                      border: '1px solid var(--border-strong)',
                      flexShrink: 0,
                    }}
                  />
                ) : (
                  <span
                    style={{
                      width: 44,
                      height: 44,
                      borderRadius: '50%',
                      background: 'var(--border-subtle)',
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      color: 'var(--text-muted)',
                      flexShrink: 0,
                    }}
                  >
                    <UploadCloudIcon size={20} />
                  </span>
                )}
                <div style={{ textAlign: 'left' }}>
                  <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-primary)' }}>
                    {form.photoUrl ? 'Change Photo' : 'Upload User Photo'}
                  </div>
                  <div style={{ fontSize: 11.5, color: 'var(--text-muted)' }}>
                    {form.photoName || 'PNG, JPG or WEBP'}
                  </div>
                </div>
              </button>

              {form.photoUrl && (
                <button
                  type="button"
                  className="btn btn-outline"
                  style={{ padding: '6px 10px', fontSize: 12 }}
                  onClick={handleClearPhoto}
                >
                  Remove
                </button>
              )}
            </div>
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="user-name">
              Full Name
            </label>
            <input
              id="user-name"
              type="text"
              className="form-input"
              placeholder="Enter full name"
              value={form.name}
              onChange={(e) => {
                setForm((f) => ({ ...f, name: e.target.value }))
                if (error) setError('')
              }}
              required
            />
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="user-email">
              Email Address
            </label>
            <input
              id="user-email"
              type="email"
              className="form-input"
              placeholder="name@skyebyte.in"
              value={form.email}
              onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
            />
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="user-phone">
              Phone
            </label>
            <input
              id="user-phone"
              type="text"
              className="form-input"
              placeholder="+91 98951 00000"
              value={form.phone}
              onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))}
            />
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="user-role">
              Role
            </label>
            <select
              id="user-role"
              className="form-select"
              value={form.role}
              onChange={(e) => setForm((f) => ({ ...f, role: e.target.value }))}
            >
              <option value="Staff">Staff / Cashier</option>
              <option value="Accountant">Accountant</option>
            </select>
          </div>

          <div className="form-group" style={{ marginBottom: 16 }}>
            <label className="form-label" htmlFor="user-branch">
              Assign to Branch
            </label>
            <select
              id="user-branch"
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

          <button type="submit" className="btn btn-primary btn-full">
            Add User
          </button>
        </form>

        {/* Recent Users Card */}
        <div className="card">
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 10,
              marginBottom: 14,
              flexWrap: 'wrap',
            }}
          >
            <h2 className="card-title" style={{ fontSize: 15, margin: 0 }}>
              {branchSort === 'none'
                ? `Recent Users (${filteredUsers.length})`
                : `Branch-wise Users (${filteredUsers.length})`}
            </h2>

            <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
              <select
                aria-label="Filter users by branch"
                className="select-pill"
                style={{ padding: '5px 9px', fontSize: 12.5 }}
                value={branchFilter}
                onChange={(e) => setBranchFilter(e.target.value)}
              >
                <option value="all">All Branches</option>
                {branches.map((branch) => (
                  <option key={branch.id} value={branch.name}>
                    {branch.name}
                  </option>
                ))}
              </select>

              <button
                type="button"
                className={`btn ${branchSort === 'none' ? 'btn-outline' : 'btn-primary'}`}
                style={{ padding: '5px 11px', fontSize: 12.5 }}
                onClick={handleToggleBranchSort}
              >
                {branchSortLabel}
              </button>
            </div>
          </div>

          {groupedByBranch ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              {groupedByBranch.map(([branchName, branchUsers]) => (
                <div key={branchName}>
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      fontSize: 12,
                      fontWeight: 700,
                      color: 'var(--text-secondary)',
                      background: 'var(--surface-hover)',
                      border: '1px solid var(--border-subtle)',
                      borderRadius: 6,
                      padding: '6px 10px',
                      marginBottom: 10,
                    }}
                  >
                    <span>{branchName}</span>
                    <span>{branchUsers.length} user(s)</span>
                  </div>

                  <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                    {branchUsers.map((user) => (
                      <UserRow key={user.id} user={user} showBranchInSubtext={false} />
                    ))}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              {filteredUsers.map((user) => (
                <UserRow key={user.id} user={user} showBranchInSubtext />
              ))}
            </div>
          )}

          {filteredUsers.length === 0 && (
            <p style={{ color: 'var(--text-muted)', fontSize: 13, margin: '8px 0 0' }}>
              No users match the selected filters.
            </p>
          )}
        </div>
      </div>
    </section>
  )
}
