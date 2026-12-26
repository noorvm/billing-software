import { useMemo, useRef, useState } from 'react'
import { useBilling } from '../context/useBilling'
import { BranchUsersIcon, SearchIcon, UserPlusIcon } from './Icons'

function getRemoveButtonStyle(count) {
  return {
    color: count <= 0 ? 'var(--text-muted)' : 'var(--red-text)',
    borderColor: count <= 0 ? 'var(--border-subtle)' : 'var(--red-border)',
    cursor: count <= 0 ? 'not-allowed' : 'pointer',
  }
}

export default function BranchManagement() {
  const { branches, addBranch, assignMemberToBranch, removeMemberFromBranch } = useBilling()
  const nameInputRef = useRef(null)

  const [search, setSearch] = useState('')
  const [selectedBranchId, setSelectedBranchId] = useState('kochi')
  const [form, setForm] = useState({
    name: 'Kochi Main',
    location: '',
    contact: '',
    gstin: '',
  })
  const [notice, setNotice] = useState('')

  const filteredBranches = useMemo(() => {
    const q = search.trim().toLowerCase()
    if (!q) return branches
    return branches.filter(
      (b) =>
        b.shortName.toLowerCase().includes(q) ||
        b.name.toLowerCase().includes(q) ||
        b.location.toLowerCase().includes(q),
    )
  }, [branches, search])

  const activeBranch = useMemo(
    () => branches.find((b) => b.id === selectedBranchId) || branches[0],
    [branches, selectedBranchId],
  )

  const handleCreate = (e) => {
    e.preventDefault()
    if (!form.name.trim()) return
    addBranch(form)
    setNotice(`Branch "${form.name.trim()}" created successfully.`)
    setForm({ name: '', location: '', contact: '', gstin: '' })
  }

  const handleAssign = (branch, roleType) => {
    setSelectedBranchId(branch.id)
    assignMemberToBranch(branch.id, roleType)
    setNotice(
      `Assigned 1 ${roleType === 'accountant' ? 'Accountant' : 'Staff'} to ${branch.shortName}.`,
    )
  }

  const handleRemove = (branch, roleType) => {
    const currentCount =
      roleType === 'accountant' ? branch.accountantCount : branch.staffCount
    if (currentCount <= 0) return
    setSelectedBranchId(branch.id)
    removeMemberFromBranch(branch.id, roleType)
    setNotice(
      `Removed 1 ${roleType === 'accountant' ? 'Accountant' : 'Staff'} from ${branch.shortName}.`,
    )
  }

  return (
    <section>
      <div className="page-header">
        <div>
          <div className="page-kicker">ADMIN /</div>
          <h1 className="page-title">Branch Management</h1>
        </div>

        <div className="header-actions">
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => nameInputRef.current?.focus()}
          >
            + Add New Branch
          </button>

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

      <div className="grid-sidebar-split" style={{ marginBottom: 16 }}>
        {/* Create New Branch Card */}
        <form className="card" onSubmit={handleCreate}>
          <h2 className="card-title" style={{ fontSize: 15 }}>
            Create New Branch
          </h2>

          <div className="form-group">
            <label className="form-label" htmlFor="branch-name">
              Branch Name
            </label>
            <input
              id="branch-name"
              ref={nameInputRef}
              type="text"
              className="form-input"
              placeholder="Kochi Main"
              value={form.name}
              onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
            />
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="branch-location">
              Location/Address
            </label>
            <input
              id="branch-location"
              type="text"
              className="form-input"
              placeholder="Enter branch address"
              value={form.location}
              onChange={(e) => setForm((f) => ({ ...f, location: e.target.value }))}
            />
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="branch-contact">
              Contact Number
            </label>
            <input
              id="branch-contact"
              type="text"
              className="form-input"
              placeholder="+91 98470 00000"
              value={form.contact}
              onChange={(e) => setForm((f) => ({ ...f, contact: e.target.value }))}
            />
          </div>

          <div className="form-group" style={{ marginBottom: 14 }}>
            <label className="form-label" htmlFor="branch-gstin">
              Tax/GSTIN
            </label>
            <input
              id="branch-gstin"
              type="text"
              className="form-input"
              placeholder="32AABCU9603R1ZM"
              value={form.gstin}
              onChange={(e) => setForm((f) => ({ ...f, gstin: e.target.value }))}
            />
          </div>

          <button type="submit" className="btn btn-primary btn-full">
            Create
          </button>
        </form>

        {/* Floating Assign Staff Card */}
        {activeBranch && (
          <div
            className="card"
            style={{
              marginTop: 24,
              borderColor: 'var(--border-strong)',
              boxShadow: '0 8px 20px rgba(24, 36, 32, 0.1)',
            }}
          >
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
                Assign Staff In {activeBranch.shortName}
              </h2>
              <select
                aria-label="Select branch to manage"
                className="select-pill"
                value={activeBranch.id}
                onChange={(e) => setSelectedBranchId(e.target.value)}
              >
                {branches.map((branch) => (
                  <option key={branch.id} value={branch.id}>
                    {branch.shortName}
                  </option>
                ))}
              </select>
            </div>

            <div style={{ display: 'flex', gap: 10, marginBottom: 16 }}>
              <div
                style={{
                  flex: 1,
                  background: 'var(--surface-sunken)',
                  borderRadius: 6,
                  padding: '8px 12px',
                  fontSize: 13,
                  fontWeight: 600,
                  textAlign: 'center',
                }}
              >
                {activeBranch.staffCount} Staff
              </div>
              <div
                style={{
                  flex: 1,
                  background: 'var(--surface-sunken)',
                  borderRadius: 6,
                  padding: '8px 12px',
                  fontSize: 13,
                  fontWeight: 600,
                  textAlign: 'center',
                }}
              >
                {activeBranch.accountantCount} Accountants
              </div>
            </div>

            <div style={{ fontSize: 12.5, color: 'var(--text-secondary)', marginBottom: 14 }}>
              <div>
                <strong>Location:</strong> {activeBranch.location}
              </div>
              <div>
                <strong>Contact:</strong> {activeBranch.contact}
              </div>
              <div>
                <strong>GSTIN:</strong> {activeBranch.gstin}
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
              <button
                type="button"
                className="btn btn-outline"
                onClick={() => handleAssign(activeBranch, 'staff')}
              >
                <UserPlusIcon size={14} />
                <span>+ Staff</span>
              </button>
              <button
                type="button"
                className="btn btn-outline"
                onClick={() => handleAssign(activeBranch, 'accountant')}
              >
                <BranchUsersIcon size={14} />
                <span>+ Accountant</span>
              </button>
              <button
                type="button"
                className="btn btn-outline"
                disabled={activeBranch.staffCount <= 0}
                style={getRemoveButtonStyle(activeBranch.staffCount)}
                onClick={() => handleRemove(activeBranch, 'staff')}
              >
                <span>- Remove Staff</span>
              </button>
              <button
                type="button"
                className="btn btn-outline"
                disabled={activeBranch.accountantCount <= 0}
                style={getRemoveButtonStyle(activeBranch.accountantCount)}
                onClick={() => handleRemove(activeBranch, 'accountant')}
              >
                <span>- Remove Accountant</span>
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Branch List Card */}
      <div className="card">
        <div
          style={{
            fontSize: 12.5,
            fontWeight: 700,
            color: 'var(--text-secondary)',
            paddingBottom: 10,
            borderBottom: '1px solid var(--border-subtle)',
          }}
        >
          Branch
        </div>

        <div style={{ display: 'flex', flexDirection: 'column' }}>
          {filteredBranches.map((branch, idx) => {
            const isSelected = activeBranch?.id === branch.id
            return (
              <div
                key={branch.id}
                onClick={() => setSelectedBranchId(branch.id)}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 12,
                  padding: '12px 10px',
                  borderRadius: 8,
                  backgroundColor: isSelected ? 'var(--surface-hover)' : 'transparent',
                  borderBottom:
                    idx === filteredBranches.length - 1 ? 'none' : '1px solid var(--surface-sunken)',
                  cursor: 'pointer',
                  flexWrap: 'wrap',
                }}
              >
                <div>
                  <div style={{ fontWeight: 700, fontSize: 14, marginBottom: 5 }}>
                    {branch.shortName}
                  </div>
                  <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                    <span className="badge badge-green">{branch.staffCount} Staff</span>
                    <span className="badge badge-amber">
                      {branch.accountantCount} Accountants
                    </span>
                  </div>
                </div>

                <div style={{ fontSize: 12.5, color: 'var(--text-muted)' }}>
                  {branch.location}
                </div>
              </div>
            )
          })}

          {filteredBranches.length === 0 && (
            <p style={{ color: 'var(--text-muted)', fontSize: 13, margin: '16px 0 4px' }}>
              No branches match &ldquo;{search}&rdquo;.
            </p>
          )}
        </div>
      </div>
    </section>
  )
}
