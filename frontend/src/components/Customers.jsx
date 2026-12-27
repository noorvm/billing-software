import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useBilling } from '../context/useBilling'
import { formatINR } from '../data/mockData'
import {
  CloseIcon,
  PencilIcon,
  PlusIcon,
  ReceiptIcon,
  SearchIcon,
  TrashIcon,
  WalletIcon,
} from './Icons'
import './billing/Billing.css'

const EMPTY_CUSTOMER = {
  name: '',
  phone: '',
  email: '',
  customerType: 'B2C',
  state: 'Kerala',
  gstin: '',
  address: '',
  creditLimit: '25000',
}

export default function Customers() {
  const navigate = useNavigate()
  const { customers, addCustomer, updateCustomer, settleCustomerDue, deleteCustomer } =
    useBilling()

  const [search, setSearch] = useState('')
  const [filterType, setFilterType] = useState('ALL')
  const [showModal, setShowModal] = useState(false)
  const [editingId, setEditingId] = useState('')
  const [form, setForm] = useState(EMPTY_CUSTOMER)
  const [formError, setFormError] = useState('')
  const [settlingCustomer, setSettlingCustomer] = useState(null)
  const [settleAmount, setSettleAmount] = useState('')
  const [toast, setToast] = useState('')

  const notify = (msg) => {
    setToast(msg)
    window.setTimeout(() => setToast(''), 3500)
  }

  const kpis = useMemo(() => {
    const total = customers.length
    const b2b = customers.filter((c) => c.customerType === 'B2B').length
    const totalDue = customers.reduce((s, c) => s + Number(c.outstanding || 0), 0)
    const dueCount = customers.filter((c) => Number(c.outstanding || 0) > 0).length
    const totalCredit = customers.reduce((s, c) => s + Number(c.creditLimit || 0), 0)
    return { total, b2b, totalDue, dueCount, totalCredit }
  }, [customers])

  const filteredCustomers = useMemo(() => {
    const q = search.trim().toLowerCase()
    return customers.filter((c) => {
      if (filterType === 'B2B' && c.customerType !== 'B2B') return false
      if (filterType === 'B2C' && c.customerType !== 'B2C') return false
      if (filterType === 'DUE' && Number(c.outstanding || 0) <= 0) return false
      if (!q) return true
      return (
        c.name.toLowerCase().includes(q) ||
        String(c.phone || '').toLowerCase().includes(q) ||
        String(c.email || '').toLowerCase().includes(q) ||
        String(c.gstin || '').toLowerCase().includes(q)
      )
    })
  }, [customers, search, filterType])

  const openAdd = () => {
    setEditingId('')
    setForm(EMPTY_CUSTOMER)
    setFormError('')
    setShowModal(true)
  }

  const openEdit = (c) => {
    setEditingId(c.id)
    setForm({
      name: c.name,
      phone: c.phone || '',
      email: c.email || '',
      customerType: c.customerType || 'B2C',
      state: c.state || 'Kerala',
      gstin: c.gstin || '',
      address: c.address || '',
      creditLimit: String(c.creditLimit ?? 0),
    })
    setFormError('')
    setShowModal(true)
  }

  const handleSave = (e) => {
    e.preventDefault()
    if (editingId) {
      updateCustomer(editingId, {
        name: form.name.trim(),
        phone: form.phone.trim(),
        email: form.email.trim(),
        customerType: form.customerType,
        state: form.state.trim() || 'Kerala',
        gstin: form.gstin.trim().toUpperCase(),
        address: form.address.trim(),
        creditLimit: Math.max(0, Number(form.creditLimit) || 0),
      })
      notify(`Updated customer ${form.name.trim()}.`)
      setShowModal(false)
      return
    }
    const res = addCustomer(form)
    if (!res.ok) {
      setFormError(res.error)
      return
    }
    notify(`Added customer ${res.customer.name}.`)
    setShowModal(false)
  }

  const handleSettle = (e) => {
    e.preventDefault()
    if (!settlingCustomer) return
    const amt = Number(settleAmount)
    if (!Number.isFinite(amt) || amt <= 0) return
    settleCustomerDue(settlingCustomer.id, amt)
    notify(`Recorded ${formatINR(amt)} payment from ${settlingCustomer.name}.`)
    setSettlingCustomer(null)
  }

  return (
    <section>
      <div className="page-header">
        <div>
          <div className="page-kicker">STORE /</div>
          <h1 className="page-title">Customers &amp; Dues</h1>
        </div>

        <div className="header-actions">
          <button type="button" className="btn btn-primary" onClick={openAdd}>
            <PlusIcon size={15} />
            <span>Add Customer</span>
          </button>
        </div>
      </div>

      {toast && (
        <div className="bl-toast">
          <span>{toast}</span>
        </div>
      )}

      {/* KPI Strip */}
      <div className="kpi-grid-4">
        <div className="card">
          <div className="kpi-card-label">Total Customers</div>
          <div className="kpi-card-value tabular-nums">{kpis.total}</div>
          <div className="kpi-card-meta">
            <span>{kpis.b2b} B2B • {kpis.total - kpis.b2b} B2C</span>
          </div>
        </div>
        <div className="card">
          <div className="kpi-card-label">Outstanding Dues</div>
          <div className="kpi-card-value tabular-nums">{formatINR(kpis.totalDue)}</div>
          <div className="kpi-card-meta">
            <span>{kpis.dueCount} Customer(s) with balance</span>
          </div>
        </div>
        <div className="card">
          <div className="kpi-card-label">Total Credit Limit</div>
          <div className="kpi-card-value tabular-nums">{formatINR(kpis.totalCredit)}</div>
          <div className="kpi-card-meta">
            <span>Approved customer credit</span>
          </div>
        </div>
        <div className="card">
          <div className="kpi-card-label">Settled Accounts</div>
          <div className="kpi-card-value tabular-nums">{kpis.total - kpis.dueCount}</div>
          <div className="kpi-card-meta">
            <span className="kpi-delta-positive">Zero pending balance</span>
          </div>
        </div>
      </div>

      {/* Table */}
      <div className="card">
        <div className="bl-toolbar">
          <div className="search-wrap">
            <span className="search-icon">
              <SearchIcon size={15} />
            </span>
            <input
              type="text"
              className="search-box"
              style={{ minWidth: 250 }}
              placeholder="Search name, phone, email, GSTIN..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          <select
            aria-label="Filter customers"
            className="select-pill"
            value={filterType}
            onChange={(e) => setFilterType(e.target.value)}
          >
            <option value="ALL">All Customers</option>
            <option value="B2B">B2B Only</option>
            <option value="B2C">B2C Only</option>
            <option value="DUE">Has Outstanding Due</option>
          </select>
        </div>

        <div className="data-table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Customer</th>
                <th>Type</th>
                <th>Contact</th>
                <th>State / GSTIN</th>
                <th className="bl-num">Credit Limit</th>
                <th className="bl-num">Outstanding Due</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredCustomers.map((c) => {
                const hasDue = Number(c.outstanding || 0) > 0
                return (
                  <tr key={c.id}>
                    <td>
                      <div style={{ fontWeight: 600 }}>{c.name}</div>
                      {c.address && <div className="bl-cell-sub">{c.address}</div>}
                    </td>
                    <td>
                      <span
                        className={`badge ${c.customerType === 'B2B' ? 'badge-blue' : 'badge-slate'}`}
                      >
                        {c.customerType}
                      </span>
                    </td>
                    <td>
                      <div>{c.phone || '—'}</div>
                      {c.email && <div className="bl-cell-sub">{c.email}</div>}
                    </td>
                    <td>
                      <div>{c.state}</div>
                      {c.gstin && <div className="bl-cell-sub">{c.gstin}</div>}
                    </td>
                    <td className="bl-num">{formatINR(c.creditLimit)}</td>
                    <td
                      className="bl-num"
                      style={{
                        fontWeight: hasDue ? 700 : 400,
                        color: hasDue ? 'var(--red-text)' : 'var(--text-muted)',
                      }}
                    >
                      {hasDue ? formatINR(c.outstanding) : '₹ 0'}
                    </td>
                    <td>
                      <div className="bl-row-actions">
                        <button
                          type="button"
                          className="bl-icon-btn"
                          title="Create bill for customer"
                          aria-label={`Bill ${c.name}`}
                          onClick={() => navigate('/billing/new-bill')}
                        >
                          <ReceiptIcon size={14} />
                        </button>
                        {hasDue && (
                          <button
                            type="button"
                            className="bl-icon-btn"
                            title="Settle due"
                            aria-label={`Settle due for ${c.name}`}
                            onClick={() => {
                              setSettlingCustomer(c)
                              setSettleAmount(String(c.outstanding))
                            }}
                          >
                            <WalletIcon size={14} />
                          </button>
                        )}
                        <button
                          type="button"
                          className="bl-icon-btn"
                          title="Edit customer"
                          aria-label={`Edit ${c.name}`}
                          onClick={() => openEdit(c)}
                        >
                          <PencilIcon size={14} />
                        </button>
                        <button
                          type="button"
                          className="bl-icon-btn is-danger"
                          title="Delete customer"
                          aria-label={`Delete ${c.name}`}
                          onClick={() => {
                            deleteCustomer(c.id)
                            notify(`Removed customer ${c.name}.`)
                          }}
                        >
                          <TrashIcon size={14} />
                        </button>
                      </div>
                    </td>
                  </tr>
                )
              })}
              {filteredCustomers.length === 0 && (
                <tr>
                  <td colSpan={7} className="bl-empty">
                    No customers match the selected filters.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add / Edit Customer Modal */}
      {showModal && (
        <div className="modal-backdrop" onClick={() => setShowModal(false)}>
          <form
            className="modal-card bl-modal-med"
            onClick={(e) => e.stopPropagation()}
            onSubmit={handleSave}
          >
            <div className="bl-modal-head">
              <h3 className="bl-modal-title">
                {editingId ? 'Edit Customer' : 'Add New Customer'}
              </h3>
              <button
                type="button"
                className="bl-icon-btn"
                onClick={() => setShowModal(false)}
                aria-label="Close customer modal"
              >
                <CloseIcon size={16} />
              </button>
            </div>
            <div className="bl-modal-body">
              {formError && (
                <div className="bl-toast is-error" style={{ marginBottom: 12 }}>
                  <span>{formError}</span>
                </div>
              )}
              <div className="bl-form-grid">
                <div className="form-group">
                  <label className="form-label">Customer Name *</label>
                  <input
                    type="text"
                    className="form-input"
                    value={form.name}
                    onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Type</label>
                  <select
                    className="form-select"
                    value={form.customerType}
                    onChange={(e) => setForm((f) => ({ ...f, customerType: e.target.value }))}
                  >
                    <option value="B2C">B2C (Retail)</option>
                    <option value="B2B">B2B (Business)</option>
                  </select>
                </div>
              </div>

              <div className="bl-form-grid">
                <div className="form-group">
                  <label className="form-label">Phone</label>
                  <input
                    type="text"
                    className="form-input"
                    value={form.phone}
                    onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Email</label>
                  <input
                    type="email"
                    className="form-input"
                    value={form.email}
                    onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
                  />
                </div>
              </div>

              <div className="bl-form-grid-3">
                <div className="form-group">
                  <label className="form-label">State</label>
                  <input
                    type="text"
                    className="form-input"
                    value={form.state}
                    onChange={(e) => setForm((f) => ({ ...f, state: e.target.value }))}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">GSTIN</label>
                  <input
                    type="text"
                    className="form-input"
                    value={form.gstin}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, gstin: e.target.value.toUpperCase() }))
                    }
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Credit Limit (₹)</label>
                  <input
                    type="number"
                    min="0"
                    className="form-input"
                    value={form.creditLimit}
                    onChange={(e) => setForm((f) => ({ ...f, creditLimit: e.target.value }))}
                  />
                </div>
              </div>

              <div className="form-group">
                <label className="form-label">Address</label>
                <textarea
                  className="bl-textarea"
                  value={form.address}
                  onChange={(e) => setForm((f) => ({ ...f, address: e.target.value }))}
                />
              </div>
            </div>
            <div className="bl-modal-foot">
              <button
                type="button"
                className="btn btn-outline"
                onClick={() => setShowModal(false)}
              >
                Cancel
              </button>
              <button type="submit" className="btn btn-primary">
                {editingId ? 'Save Changes' : 'Add Customer'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Settle Due Modal */}
      {settlingCustomer && (
        <div className="modal-backdrop" onClick={() => setSettlingCustomer(null)}>
          <form
            className="modal-card bl-modal-med"
            onClick={(e) => e.stopPropagation()}
            onSubmit={handleSettle}
          >
            <div className="bl-modal-head">
              <div>
                <h3 className="bl-modal-title">Settle Due — {settlingCustomer.name}</h3>
                <div className="bl-cell-sub">
                  Current Balance: {formatINR(settlingCustomer.outstanding)}
                </div>
              </div>
              <button
                type="button"
                className="bl-icon-btn"
                onClick={() => setSettlingCustomer(null)}
                aria-label="Close settle modal"
              >
                <CloseIcon size={16} />
              </button>
            </div>
            <div className="bl-modal-body">
              <div className="form-group">
                <label className="form-label">Amount Received (₹)</label>
                <input
                  type="number"
                  min="0.01"
                  max={settlingCustomer.outstanding}
                  step="0.01"
                  className="form-input"
                  value={settleAmount}
                  onChange={(e) => setSettleAmount(e.target.value)}
                  required
                />
              </div>
            </div>
            <div className="bl-modal-foot">
              <button
                type="button"
                className="btn btn-outline"
                onClick={() => setSettlingCustomer(null)}
              >
                Cancel
              </button>
              <button type="submit" className="btn btn-primary">
                Record Payment
              </button>
            </div>
          </form>
        </div>
      )}
    </section>
  )
}
