import { useEffect, useMemo, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { useBilling } from '../../context/useBilling'
import { formatINR } from '../../data/mockData'
import {
  CloseIcon,
  DownloadIcon,
  EyeIcon,
  PlusIcon,
  PrinterIcon,
  SearchIcon,
  TrashIcon,
} from '../Icons'
import BillingTabs from './BillingTabs'
import './Billing.css'
import { downloadReturnTxt, round2 } from './billingUtils'

const REASONS = [
  'Defective / Damaged',
  'Wrong Item',
  'Customer Changed Mind',
  'Warranty Replacement',
  'Billing Error',
]

const REFUND_MODES = ['Credit Note', 'Cash', 'UPI', 'Bank Transfer']

function getReturnBadge(status) {
  if (status === 'Refunded') return 'badge-green'
  if (status === 'Issued' || status === 'Exchanged') return 'badge-blue'
  return 'badge-amber'
}

export default function SalesReturns() {
  const location = useLocation()
  const navigate = useNavigate()
  const {
    productReturns,
    salesBills,
    products,
    settings,
    addSalesReturn,
    updateReturnStatus,
  } = useBilling()

  const prefillBill = location.state?.fromInvoice || null

  const buildFormFromInvoice = (bill) => ({
    invoiceNo: bill.billNo || bill.id,
    customerName: bill.customer || 'Walk-in Customer',
    customerGstin: bill.customerGstin || '',
    reason: REASONS[0],
    refundMode: REFUND_MODES[0],
    restock: true,
    notes: '',
    items:
      Array.isArray(bill.items) && bill.items.length > 0
        ? bill.items.map((it) => ({
            productId: it.productId || '',
            name: it.name,
            hsnCode: it.hsnCode || '',
            unit: it.unit || 'Pcs',
            qty: Number(it.qty || 1),
            rate: Number(it.rate || 0),
            gstPct: Number(it.effGstPct ?? it.gstPct ?? 0),
          }))
        : [],
  })

  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('ALL')
  const [showForm, setShowForm] = useState(() => Boolean(prefillBill))
  const [viewingReturn, setViewingReturn] = useState(null)
  const [selectedProdId, setSelectedProdId] = useState('')
  const [toast, setToast] = useState({ msg: '', type: '' })

  const [form, setForm] = useState(() =>
    prefillBill
      ? buildFormFromInvoice(prefillBill)
      : {
          invoiceNo: '',
          customerName: '',
          customerGstin: '',
          reason: REASONS[0],
          refundMode: REFUND_MODES[0],
          restock: true,
          notes: '',
          items: [],
        },
  )

  const showToast = (msg, type = '') => {
    setToast({ msg, type })
    window.setTimeout(() => setToast({ msg: '', type: '' }), 3500)
  }

  const applyInvoicePrefill = (bill) => {
    if (!bill) return
    setForm(buildFormFromInvoice(bill))
  }

  useEffect(() => {
    if (location.state?.fromInvoice) {
      navigate(location.pathname, { replace: true, state: null })
    }
  }, [location.state, location.pathname, navigate])

  const kpis = useMemo(() => {
    const totalRefund = productReturns.reduce((s, r) => s + Number(r.refundAmount || 0), 0)
    const restockedQty = productReturns
      .filter((r) => r.restock)
      .reduce((s, r) => s + Number(r.qty || 0), 0)
    const pendingCount = productReturns.filter((r) => r.status === 'Pending').length
    return {
      count: productReturns.length,
      totalRefund: round2(totalRefund),
      restockedQty,
      pendingCount,
    }
  }, [productReturns])

  const filteredReturns = useMemo(() => {
    const q = search.trim().toLowerCase()
    return productReturns.filter((r) => {
      if (statusFilter !== 'ALL' && r.status !== statusFilter) return false
      if (!q) return true
      return (
        String(r.returnId || '').toLowerCase().includes(q) ||
        String(r.billNo || '').toLowerCase().includes(q) ||
        String(r.customerName || '').toLowerCase().includes(q) ||
        String(r.productName || '').toLowerCase().includes(q) ||
        String(r.reason || '').toLowerCase().includes(q)
      )
    })
  }, [productReturns, search, statusFilter])

  const formTotals = useMemo(() => {
    const computedItems = form.items.map((it) => {
      const taxable = round2(Number(it.qty || 0) * Number(it.rate || 0))
      const tax = round2((taxable * Number(it.gstPct || 0)) / 100)
      return { ...it, taxableAmount: taxable, taxAmount: tax, totalAmount: round2(taxable + tax) }
    })
    const subtotal = computedItems.reduce((sum, it) => sum + it.taxableAmount, 0)
    const gstAmount = computedItems.reduce((sum, it) => sum + it.taxAmount, 0)
    return {
      computedItems,
      subtotal: round2(subtotal),
      gstAmount: round2(gstAmount),
      totalAmount: round2(subtotal + gstAmount),
    }
  }, [form.items])

  const handleAddProduct = () => {
    if (!selectedProdId) return
    const prod = products.find((p) => p.id === selectedProdId)
    if (!prod) return
    setForm((prev) => {
      if (prev.items.some((it) => it.productId === prod.id)) {
        return {
          ...prev,
          items: prev.items.map((it) =>
            it.productId === prod.id ? { ...it, qty: it.qty + 1 } : it,
          ),
        }
      }
      return {
        ...prev,
        items: [
          ...prev.items,
          {
            productId: prod.id,
            name: prod.name,
            hsnCode: prod.hsnCode || '',
            unit: prod.unit || 'Pcs',
            qty: 1,
            rate: Number(prod.sellPrice || 0),
            gstPct: Number(prod.gstPct ?? 0),
          },
        ],
      }
    })
    setSelectedProdId('')
  }

  const handleCreateReturn = (e) => {
    e.preventDefault()
    if (!form.customerName.trim()) {
      showToast('Enter customer name.', 'error')
      return
    }
    if (form.items.length === 0) {
      showToast('Add at least one item to return.', 'error')
      return
    }
    const ret = addSalesReturn({
      invoiceNo: form.invoiceNo.trim(),
      customerName: form.customerName.trim(),
      customerGstin: form.customerGstin.trim(),
      reason: form.reason,
      refundMode: form.refundMode,
      restock: form.restock,
      notes: form.notes.trim(),
      items: formTotals.computedItems,
      subtotal: formTotals.subtotal,
      gstAmount: formTotals.gstAmount,
      totalAmount: formTotals.totalAmount,
    })
    showToast(`Sales return ${ret.returnId} recorded (${ret.status}).`)
    setShowForm(false)
    setForm({
      invoiceNo: '',
      customerName: '',
      customerGstin: '',
      reason: REASONS[0],
      refundMode: REFUND_MODES[0],
      restock: true,
      notes: '',
      items: [],
    })
  }

  return (
    <section>
      <div className="page-header">
        <div>
          <div className="page-kicker">STORE /</div>
          <h1 className="page-title">Sales Return</h1>
        </div>

        <div className="header-actions">
          <button type="button" className="btn btn-primary" onClick={() => setShowForm(true)}>
            <PlusIcon size={15} />
            <span>New Return / Credit Note</span>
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
          <div className="kpi-card-label">Total Returns</div>
          <div className="kpi-card-value tabular-nums">{kpis.count}</div>
          <div className="kpi-card-meta">
            <span>Credit notes &amp; refunds</span>
          </div>
        </div>
        <div className="card">
          <div className="kpi-card-label">Total Refund / Credit</div>
          <div className="kpi-card-value tabular-nums">{formatINR(kpis.totalRefund)}</div>
          <div className="kpi-card-meta">
            <span>Cumulative return value</span>
          </div>
        </div>
        <div className="card">
          <div className="kpi-card-label">Restocked Units</div>
          <div className="kpi-card-value tabular-nums">{kpis.restockedQty}</div>
          <div className="kpi-card-meta">
            <span>Added back to inventory</span>
          </div>
        </div>
        <div className="card">
          <div className="kpi-card-label">Pending Approval</div>
          <div className="kpi-card-value tabular-nums">{kpis.pendingCount}</div>
          <div className="kpi-card-meta">
            <span>Awaiting refund sign-off</span>
          </div>
        </div>
      </div>

      {/* Returns Table */}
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
              placeholder="Search return ID, invoice, product..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          <select
            aria-label="Filter returns by status"
            className="select-pill"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            <option value="ALL">All Statuses</option>
            <option value="Issued">Issued</option>
            <option value="Refunded">Refunded</option>
            <option value="Exchanged">Exchanged</option>
            <option value="Pending">Pending</option>
          </select>
        </div>

        <div className="data-table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Return ID</th>
                <th>Ref Invoice</th>
                <th>Date</th>
                <th>Customer</th>
                <th>Products</th>
                <th>Mode</th>
                <th className="bl-num">Refund (₹)</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredReturns.map((ret) => (
                <tr key={ret.id}>
                  <td>
                    <button
                      type="button"
                      className="bl-cell-link"
                      onClick={() => setViewingReturn(ret)}
                    >
                      {ret.returnId}
                    </button>
                  </td>
                  <td>{ret.billNo}</td>
                  <td style={{ whiteSpace: 'nowrap' }}>{ret.date}</td>
                  <td>{ret.customerName || '—'}</td>
                  <td>
                    <div style={{ fontWeight: 600 }}>{ret.productName}</div>
                    <div className="bl-cell-sub">{ret.reason}</div>
                  </td>
                  <td>{ret.refundMode || 'Credit Note'}</td>
                  <td className="bl-num" style={{ fontWeight: 700 }}>
                    {formatINR(ret.refundAmount)}
                  </td>
                  <td>
                    <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                      <span className={`badge ${getReturnBadge(ret.status)}`}>
                        {ret.status}
                      </span>
                      {ret.status === 'Pending' && (
                        <button
                          type="button"
                          className="btn btn-outline bl-btn-sm"
                          onClick={() => updateReturnStatus(ret.id, 'Refunded')}
                        >
                          Approve
                        </button>
                      )}
                    </div>
                  </td>
                  <td>
                    <div className="bl-row-actions">
                      <button
                        type="button"
                        className="bl-icon-btn"
                        title="View credit note"
                        aria-label={`View ${ret.returnId}`}
                        onClick={() => setViewingReturn(ret)}
                      >
                        <EyeIcon size={14} />
                      </button>
                      <button
                        type="button"
                        className="bl-icon-btn"
                        title="Download credit note"
                        aria-label={`Download ${ret.returnId}`}
                        onClick={() => downloadReturnTxt(ret, settings)}
                      >
                        <DownloadIcon size={14} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
              {filteredReturns.length === 0 && (
                <tr>
                  <td colSpan={9} className="bl-empty">
                    No sales returns match the selected filters.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Create Sales Return Modal */}
      {showForm && (
        <div className="modal-backdrop" onClick={() => setShowForm(false)}>
          <form
            className="modal-card bl-modal-wide"
            onClick={(e) => e.stopPropagation()}
            onSubmit={handleCreateReturn}
          >
            <div className="bl-modal-head">
              <h3 className="bl-modal-title">New Sales Return / Credit Note</h3>
              <button
                type="button"
                className="bl-icon-btn"
                onClick={() => setShowForm(false)}
                aria-label="Close return modal"
              >
                <CloseIcon size={16} />
              </button>
            </div>

            <div className="bl-modal-body">
              <div className="form-group">
                <label className="form-label">Link Invoice (optional)</label>
                <select
                  className="form-select"
                  value={form.invoiceNo}
                  onChange={(e) => {
                    const val = e.target.value
                    const found = salesBills.find((b) => b.billNo === val)
                    if (found) {
                      applyInvoicePrefill(found)
                    } else {
                      setForm((p) => ({ ...p, invoiceNo: val }))
                    }
                  }}
                >
                  <option value="">Manual return (no invoice)</option>
                  {salesBills.map((b) => (
                    <option key={b.id} value={b.billNo}>
                      {b.billNo} — {b.customer} ({formatINR(b.totalAmount)})
                    </option>
                  ))}
                </select>
              </div>

              <div className="bl-form-grid">
                <div className="form-group">
                  <label className="form-label">Customer Name *</label>
                  <input
                    type="text"
                    className="form-input"
                    value={form.customerName}
                    onChange={(e) => setForm((p) => ({ ...p, customerName: e.target.value }))}
                    placeholder="Customer name"
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Customer GSTIN</label>
                  <input
                    type="text"
                    className="form-input"
                    value={form.customerGstin}
                    onChange={(e) =>
                      setForm((p) => ({ ...p, customerGstin: e.target.value.toUpperCase() }))
                    }
                    placeholder="Optional"
                  />
                </div>
              </div>

              <div className="bl-form-grid-3">
                <div className="form-group">
                  <label className="form-label">Return Reason</label>
                  <select
                    className="form-select"
                    value={form.reason}
                    onChange={(e) => setForm((p) => ({ ...p, reason: e.target.value }))}
                  >
                    {REASONS.map((r) => (
                      <option key={r} value={r}>
                        {r}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Refund Mode</label>
                  <select
                    className="form-select"
                    value={form.refundMode}
                    onChange={(e) => setForm((p) => ({ ...p, refundMode: e.target.value }))}
                  >
                    {REFUND_MODES.map((m) => (
                      <option key={m} value={m}>
                        {m}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="form-group" style={{ justifyContent: 'center' }}>
                  <label className="bl-delivery-toggle" style={{ marginTop: 18 }}>
                    <input
                      type="checkbox"
                      checked={form.restock}
                      onChange={(e) => setForm((p) => ({ ...p, restock: e.target.checked }))}
                    />
                    <span>Restock items</span>
                  </label>
                </div>
              </div>

              <div className="form-group">
                <label className="form-label">Add Product</label>
                <div style={{ display: 'flex', gap: 8 }}>
                  <select
                    className="form-select"
                    value={selectedProdId}
                    onChange={(e) => setSelectedProdId(e.target.value)}
                  >
                    <option value="">Select product to add...</option>
                    {products.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name} ({formatINR(p.sellPrice)})
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    className="btn btn-outline"
                    onClick={handleAddProduct}
                    style={{ flexShrink: 0 }}
                  >
                    Add
                  </button>
                </div>
              </div>

              {form.items.length > 0 && (
                <div className="data-table-wrap" style={{ marginBottom: 14 }}>
                  <table className="data-table">
                    <thead>
                      <tr>
                        <th>Item</th>
                        <th style={{ width: 80 }}>Qty</th>
                        <th style={{ width: 100 }}>Rate (₹)</th>
                        <th style={{ width: 72 }}>GST %</th>
                        <th className="bl-num">Total</th>
                        <th style={{ width: 40 }} />
                      </tr>
                    </thead>
                    <tbody>
                      {formTotals.computedItems.map((it, idx) => (
                        <tr key={`${it.productId || it.name}-${idx}`}>
                          <td style={{ fontWeight: 600 }}>{it.name}</td>
                          <td>
                            <input
                              type="number"
                              min="1"
                              className="form-input bl-input-sm"
                              value={it.qty}
                              onChange={(e) => {
                                const v = Math.max(1, Number(e.target.value) || 1)
                                setForm((p) => ({
                                  ...p,
                                  items: p.items.map((row, i) =>
                                    i === idx ? { ...row, qty: v } : row,
                                  ),
                                }))
                              }}
                            />
                          </td>
                          <td>
                            <input
                              type="number"
                              min="0"
                              step="0.01"
                              className="form-input bl-input-sm"
                              value={it.rate}
                              onChange={(e) => {
                                const v = Math.max(0, Number(e.target.value) || 0)
                                setForm((p) => ({
                                  ...p,
                                  items: p.items.map((row, i) =>
                                    i === idx ? { ...row, rate: v } : row,
                                  ),
                                }))
                              }}
                            />
                          </td>
                          <td>{it.gstPct}%</td>
                          <td className="bl-num" style={{ fontWeight: 700 }}>
                            {formatINR(it.totalAmount)}
                          </td>
                          <td>
                            <button
                              type="button"
                              className="bl-icon-btn is-danger"
                              aria-label="Remove return item"
                              onClick={() =>
                                setForm((p) => ({
                                  ...p,
                                  items: p.items.filter((_, i) => i !== idx),
                                }))
                              }
                            >
                              <TrashIcon size={13} />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              <div className="form-group">
                <label className="form-label">Notes</label>
                <textarea
                  className="bl-textarea"
                  placeholder="Condition notes, replacement reference..."
                  value={form.notes}
                  onChange={(e) => setForm((p) => ({ ...p, notes: e.target.value }))}
                />
              </div>

              <div className="bl-summary-box" style={{ marginBottom: 0 }}>
                <div className="bl-sum-row">
                  <span>Subtotal</span>
                  <strong>{formatINR(formTotals.subtotal)}</strong>
                </div>
                <div className="bl-sum-row">
                  <span>GST Reversal</span>
                  <strong>{formatINR(formTotals.gstAmount)}</strong>
                </div>
                <div className="bl-sum-row bl-sum-total">
                  <span>Total Refund / Credit</span>
                  <strong>{formatINR(formTotals.totalAmount)}</strong>
                </div>
              </div>
            </div>

            <div className="bl-modal-foot">
              <button type="button" className="btn btn-outline" onClick={() => setShowForm(false)}>
                Cancel
              </button>
              <button type="submit" className="btn btn-primary">
                Save Return • {formatINR(formTotals.totalAmount)}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* View Return Modal */}
      {viewingReturn && (
        <div className="modal-backdrop" onClick={() => setViewingReturn(null)}>
          <div className="modal-card bl-modal-wide" onClick={(e) => e.stopPropagation()}>
            <div className="bl-modal-head">
              <div>
                <h3 className="bl-modal-title">Credit Note — {viewingReturn.returnId}</h3>
                <div className="bl-cell-sub">
                  {viewingReturn.date} • Ref: {viewingReturn.billNo}
                </div>
              </div>
              <button
                type="button"
                className="bl-icon-btn"
                onClick={() => setViewingReturn(null)}
                aria-label="Close credit note preview"
              >
                <CloseIcon size={16} />
              </button>
            </div>
            <div className="bl-modal-body">
              <div className="bl-invoice-doc bl-printable-area">
                <div className="bl-invoice-meta-grid">
                  <div className="bl-invoice-meta-box">
                    <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-muted)', marginBottom: 4 }}>
                      CUSTOMER
                    </div>
                    <div style={{ fontWeight: 700 }}>{viewingReturn.customerName || '—'}</div>
                    {viewingReturn.customerGstin && <div>GSTIN: {viewingReturn.customerGstin}</div>}
                  </div>
                  <div className="bl-invoice-meta-box">
                    <div>
                      <strong>Reason:</strong> {viewingReturn.reason}
                    </div>
                    <div>
                      <strong>Mode:</strong> {viewingReturn.refundMode || 'Credit Note'}
                    </div>
                    <div>
                      <strong>Restocked:</strong> {viewingReturn.restock ? 'Yes' : 'No'}
                    </div>
                  </div>
                </div>

                <div className="data-table-wrap">
                  <table className="data-table">
                    <thead>
                      <tr>
                        <th>Item</th>
                        <th className="bl-num">Qty</th>
                        <th className="bl-num">Rate</th>
                        <th className="bl-num">GST %</th>
                        <th className="bl-num">Total</th>
                      </tr>
                    </thead>
                    <tbody>
                      {Array.isArray(viewingReturn.items) && viewingReturn.items.length > 0 ? (
                        viewingReturn.items.map((it, idx) => (
                          <tr key={`${it.productId || it.name}-${idx}`}>
                            <td style={{ fontWeight: 600 }}>{it.name}</td>
                            <td className="bl-num">{it.qty}</td>
                            <td className="bl-num">{formatINR(it.rate)}</td>
                            <td className="bl-num">{it.gstPct || 0}%</td>
                            <td className="bl-num" style={{ fontWeight: 700 }}>
                              {formatINR(it.totalAmount)}
                            </td>
                          </tr>
                        ))
                      ) : (
                        <tr>
                          <td colSpan={4}>{viewingReturn.productName}</td>
                          <td className="bl-num" style={{ fontWeight: 700 }}>
                            {formatINR(viewingReturn.refundAmount)}
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>

                <div className="bl-invoice-totals">
                  <div className="bl-sum-row bl-sum-total">
                    <span>Refund Total</span>
                    <strong>{formatINR(viewingReturn.refundAmount)}</strong>
                  </div>
                </div>

                {viewingReturn.notes && (
                  <p style={{ fontSize: 12.5, color: 'var(--text-secondary)', marginTop: 12 }}>
                    <strong>Notes:</strong> {viewingReturn.notes}
                  </p>
                )}
              </div>
            </div>
            <div className="bl-modal-foot">
              <button
                type="button"
                className="btn btn-outline"
                onClick={() => downloadReturnTxt(viewingReturn, settings)}
              >
                <DownloadIcon size={15} />
                <span>Download</span>
              </button>
              <button type="button" className="btn btn-outline" onClick={() => window.print()}>
                <PrinterIcon size={15} />
                <span>Print</span>
              </button>
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => setViewingReturn(null)}
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  )
}
