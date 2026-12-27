import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useBilling } from '../../context/useBilling'
import { formatINR } from '../../data/mockData'
import {
  CloseIcon,
  DownloadIcon,
  EyeIcon,
  PlusIcon,
  ReturnIcon,
  SearchIcon,
  WalletIcon,
} from '../Icons'
import BillingTabs from './BillingTabs'
import './Billing.css'
import InvoicePreviewModal from './InvoicePreviewModal'
import { downloadInvoiceTxt, getPaidAmount, round2 } from './billingUtils'

function getStatusBadge(status) {
  if (status === 'Paid') return 'badge-green'
  if (status === 'Partial') return 'badge-amber'
  return 'badge-red'
}

export default function SalesInvoices() {
  const navigate = useNavigate()
  const { salesBills, settings, recordInvoicePayment } = useBilling()

  const [search, setSearch] = useState('')
  const [typeFilter, setTypeFilter] = useState('ALL')
  const [statusFilter, setStatusFilter] = useState('ALL')
  const [viewingBill, setViewingBill] = useState(null)
  const [payingBill, setPayingBill] = useState(null)
  const [payForm, setPayForm] = useState({ amount: '', paymentMethod: 'UPI' })
  const [toast, setToast] = useState({ msg: '', type: '' })

  const showToast = (msg, type = '') => {
    setToast({ msg, type })
    window.setTimeout(() => setToast({ msg: '', type: '' }), 3500)
  }

  const kpis = useMemo(() => {
    const totalBilled = salesBills.reduce((s, b) => s + Number(b.totalAmount || 0), 0)
    const totalCollected = salesBills.reduce((s, b) => s + getPaidAmount(b), 0)
    const pending = Math.max(0, round2(totalBilled - totalCollected))
    const unpaidCount = salesBills.filter((b) => b.status !== 'Paid').length
    return {
      count: salesBills.length,
      totalBilled: round2(totalBilled),
      totalCollected: round2(totalCollected),
      pending,
      unpaidCount,
    }
  }, [salesBills])

  const filteredBills = useMemo(() => {
    const q = search.trim().toLowerCase()
    return salesBills.filter((b) => {
      const bType = b.billType || (Number(b.gstAmount || 0) > 0 ? 'GST' : 'Retail')
      if (statusFilter !== 'ALL' && b.status !== statusFilter) return false
      if (typeFilter !== 'ALL' && bType !== typeFilter) return false
      if (!q) return true
      return (
        String(b.billNo || b.id).toLowerCase().includes(q) ||
        String(b.customer || '').toLowerCase().includes(q) ||
        String(b.customerGstin || '').toLowerCase().includes(q) ||
        String(b.paymentMode || '').toLowerCase().includes(q)
      )
    })
  }, [salesBills, search, statusFilter, typeFilter])

  const openPayModal = (bill) => {
    const due = Math.max(0, round2(Number(bill.totalAmount || 0) - getPaidAmount(bill)))
    setPayingBill(bill)
    setPayForm({ amount: String(due), paymentMethod: 'UPI' })
  }

  const handleRecordPayment = (e) => {
    e.preventDefault()
    if (!payingBill) return
    const amt = Number(payForm.amount)
    if (!Number.isFinite(amt) || amt <= 0) {
      showToast('Enter a valid payment amount.', 'error')
      return
    }
    const res = recordInvoicePayment({
      invoiceId: payingBill.id,
      amount: amt,
      paymentMethod: payForm.paymentMethod,
    })
    if (res) {
      showToast(
        `Recorded ${formatINR(res.amount)} against ${payingBill.billNo} (${res.status}).`,
      )
      setPayingBill(null)
    }
  }

  return (
    <section>
      <div className="page-header">
        <div>
          <div className="page-kicker">STORE /</div>
          <h1 className="page-title">Sales Invoices</h1>
        </div>

        <div className="header-actions">
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => navigate('/billing/new-bill')}
          >
            <PlusIcon size={15} />
            <span>New Bill</span>
          </button>
        </div>
      </div>

      <BillingTabs />

      {toast.msg && (
        <div className={`bl-toast ${toast.type === 'error' ? 'is-error' : ''}`}>
          <span>{toast.msg}</span>
        </div>
      )}

      {/* KPI Strip */}
      <div className="kpi-grid-4">
        <div className="card">
          <div className="kpi-card-label">Total Invoices</div>
          <div className="kpi-card-value tabular-nums">{kpis.count}</div>
          <div className="kpi-card-meta">
            <span>{kpis.unpaidCount} Open / Pending</span>
          </div>
        </div>
        <div className="card">
          <div className="kpi-card-label">Total Billed</div>
          <div className="kpi-card-value tabular-nums">{formatINR(kpis.totalBilled)}</div>
          <div className="kpi-card-meta">
            <span>GST &amp; Retail bills</span>
          </div>
        </div>
        <div className="card">
          <div className="kpi-card-label">Amount Collected</div>
          <div className="kpi-card-value tabular-nums">{formatINR(kpis.totalCollected)}</div>
          <div className="kpi-card-meta">
            <span className="kpi-delta-positive">Received payments</span>
          </div>
        </div>
        <div className="card">
          <div className="kpi-card-label">Balance Pending</div>
          <div className="kpi-card-value tabular-nums">{formatINR(kpis.pending)}</div>
          <div className="kpi-card-meta">
            <span>Unpaid &amp; partial bills</span>
          </div>
        </div>
      </div>

      {/* Invoices Table */}
      <div className="card">
        <div className="bl-toolbar">
          <div className="search-wrap">
            <span className="search-icon">
              <SearchIcon size={15} />
            </span>
            <input
              type="text"
              className="search-box"
              style={{ minWidth: 260 }}
              placeholder="Search invoice #, customer, GSTIN..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          <div className="bl-filters">
            <select
              aria-label="Filter by bill type"
              className="select-pill"
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value)}
            >
              <option value="ALL">All Types</option>
              <option value="GST">GST Invoices</option>
              <option value="Retail">Retail Bills</option>
            </select>

            <select
              aria-label="Filter by payment status"
              className="select-pill"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
            >
              <option value="ALL">All Statuses</option>
              <option value="Paid">Paid</option>
              <option value="Partial">Partial</option>
              <option value="Unpaid">Unpaid</option>
            </select>
          </div>
        </div>

        <div className="data-table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Invoice #</th>
                <th>Date</th>
                <th>Customer</th>
                <th>Type</th>
                <th>Payment</th>
                <th className="bl-num">Total (₹)</th>
                <th className="bl-num">Balance Due</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredBills.map((bill) => {
                const paid = getPaidAmount(bill)
                const due = Math.max(0, round2(Number(bill.totalAmount || 0) - paid))
                const bType = bill.billType || (Number(bill.gstAmount || 0) > 0 ? 'GST' : 'Retail')

                return (
                  <tr key={bill.id}>
                    <td>
                      <button
                        type="button"
                        className="bl-cell-link"
                        onClick={() => setViewingBill(bill)}
                      >
                        {bill.billNo}
                      </button>
                    </td>
                    <td style={{ whiteSpace: 'nowrap' }}>{bill.date}</td>
                    <td>
                      <div style={{ fontWeight: 600 }}>{bill.customer}</div>
                      {bill.customerGstin && (
                        <div className="bl-cell-sub">{bill.customerGstin}</div>
                      )}
                    </td>
                    <td>
                      <span className={`badge ${bType === 'GST' ? 'badge-blue' : 'badge-slate'}`}>
                        {bType}
                      </span>
                    </td>
                    <td>{bill.paymentMode}</td>
                    <td className="bl-num" style={{ fontWeight: 700 }}>
                      {formatINR(bill.totalAmount)}
                    </td>
                    <td
                      className="bl-num"
                      style={{ color: due > 0 ? 'var(--red-text)' : 'var(--text-muted)', fontWeight: due > 0 ? 600 : 400 }}
                    >
                      {due > 0 ? formatINR(due) : '—'}
                    </td>
                    <td>
                      <span className={`badge ${getStatusBadge(bill.status)}`}>
                        {bill.status}
                      </span>
                    </td>
                    <td>
                      <div className="bl-row-actions">
                        <button
                          type="button"
                          className="bl-icon-btn"
                          title="View / Print invoice"
                          aria-label={`View ${bill.billNo}`}
                          onClick={() => setViewingBill(bill)}
                        >
                          <EyeIcon size={14} />
                        </button>
                        {due > 0 && (
                          <button
                            type="button"
                            className="bl-icon-btn"
                            title="Record payment"
                            aria-label={`Record payment for ${bill.billNo}`}
                            onClick={() => openPayModal(bill)}
                          >
                            <WalletIcon size={14} />
                          </button>
                        )}
                        <button
                          type="button"
                          className="bl-icon-btn"
                          title="Initiate sales return"
                          aria-label={`Return items from ${bill.billNo}`}
                          onClick={() =>
                            navigate('/billing/returns', { state: { fromInvoice: bill } })
                          }
                        >
                          <ReturnIcon size={14} />
                        </button>
                        <button
                          type="button"
                          className="bl-icon-btn"
                          title="Download invoice"
                          aria-label={`Download ${bill.billNo}`}
                          onClick={() => downloadInvoiceTxt(bill, settings)}
                        >
                          <DownloadIcon size={14} />
                        </button>
                      </div>
                    </td>
                  </tr>
                )
              })}
              {filteredBills.length === 0 && (
                <tr>
                  <td colSpan={9} className="bl-empty">
                    No invoices match the selected filters.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Record Payment Modal */}
      {payingBill && (
        <div className="modal-backdrop" onClick={() => setPayingBill(null)}>
          <form
            className="modal-card bl-modal-med"
            onClick={(e) => e.stopPropagation()}
            onSubmit={handleRecordPayment}
          >
            <div className="bl-modal-head">
              <div>
                <h3 className="bl-modal-title">Record Payment — {payingBill.billNo}</h3>
                <div className="bl-cell-sub">{payingBill.customer}</div>
              </div>
              <button
                type="button"
                className="bl-icon-btn"
                onClick={() => setPayingBill(null)}
                aria-label="Close payment modal"
              >
                <CloseIcon size={16} />
              </button>
            </div>
            <div className="bl-modal-body">
              <div className="bl-summary-box">
                <div className="bl-sum-row">
                  <span>Invoice Total</span>
                  <strong>{formatINR(payingBill.totalAmount)}</strong>
                </div>
                <div className="bl-sum-row">
                  <span>Already Paid</span>
                  <strong>{formatINR(getPaidAmount(payingBill))}</strong>
                </div>
                <div className="bl-sum-row bl-sum-due">
                  <span>Balance Due</span>
                  <span>
                    {formatINR(
                      Math.max(
                        0,
                        round2(Number(payingBill.totalAmount) - getPaidAmount(payingBill)),
                      ),
                    )}
                  </span>
                </div>
              </div>

              <div className="bl-form-grid">
                <div className="form-group">
                  <label className="form-label" htmlFor="pay-amount">
                    Payment Amount (₹)
                  </label>
                  <input
                    id="pay-amount"
                    type="number"
                    min="0.01"
                    step="0.01"
                    className="form-input"
                    value={payForm.amount}
                    onChange={(e) => setPayForm((p) => ({ ...p, amount: e.target.value }))}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label" htmlFor="pay-method">
                    Payment Mode
                  </label>
                  <select
                    id="pay-method"
                    className="form-select"
                    value={payForm.paymentMethod}
                    onChange={(e) =>
                      setPayForm((p) => ({ ...p, paymentMethod: e.target.value }))
                    }
                  >
                    <option value="UPI">UPI</option>
                    <option value="Cash">Cash</option>
                    <option value="Card">Card</option>
                    <option value="Bank Transfer">Bank Transfer</option>
                  </select>
                </div>
              </div>
            </div>
            <div className="bl-modal-foot">
              <button
                type="button"
                className="btn btn-outline"
                onClick={() => setPayingBill(null)}
              >
                Cancel
              </button>
              <button type="submit" className="btn btn-primary">
                Save Payment
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Invoice View Modal */}
      {viewingBill && (
        <InvoicePreviewModal
          bill={viewingBill}
          settings={settings}
          onClose={() => setViewingBill(null)}
        />
      )}
    </section>
  )
}
