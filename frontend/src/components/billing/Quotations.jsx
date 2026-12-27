import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useBilling } from '../../context/useBilling'
import { formatINR } from '../../data/mockData'
import {
  ArrowRightCircleIcon,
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
import { downloadQuotationTxt, round2 } from './billingUtils'

const QUOTE_STATUSES = ['Draft', 'Sent', 'Accepted', 'Converted', 'Expired']

function getQuoteBadge(status) {
  if (status === 'Accepted' || status === 'Converted') return 'badge-green'
  if (status === 'Sent') return 'badge-blue'
  if (status === 'Expired') return 'badge-red'
  return 'badge-slate'
}

function defaultValidUntil() {
  const d = new Date()
  d.setDate(d.getDate() + 15)
  return d.toISOString().slice(0, 10)
}

export default function Quotations() {
  const navigate = useNavigate()
  const {
    quotations,
    customers,
    products,
    settings,
    addQuotation,
    updateQuotationStatus,
    deleteQuotation,
  } = useBilling()

  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('ALL')
  const [showCreate, setShowCreate] = useState(false)
  const [viewingQuote, setViewingQuote] = useState(null)
  const [toast, setToast] = useState({ msg: '', type: '' })

  const [customerId, setCustomerId] = useState('')
  const [customerName, setCustomerName] = useState('')
  const [customerPhone, setCustomerPhone] = useState('')
  const [customerGstin, setCustomerGstin] = useState('')
  const [validUntil, setValidUntil] = useState(defaultValidUntil())
  const [taxMode, setTaxMode] = useState('INTRA')
  const [notes, setNotes] = useState('')
  const [selectedProdId, setSelectedProdId] = useState('')
  const [items, setItems] = useState([])

  const showToast = (msg, type = '') => {
    setToast({ msg, type })
    window.setTimeout(() => setToast({ msg: '', type: '' }), 3500)
  }

  const kpis = useMemo(() => {
    const totalValue = quotations.reduce((s, q) => s + Number(q.totalAmount || 0), 0)
    const won = quotations.filter(
      (q) => q.status === 'Accepted' || q.status === 'Converted',
    ).length
    const open = quotations.filter((q) => q.status === 'Draft' || q.status === 'Sent').length
    return { count: quotations.length, totalValue: round2(totalValue), won, open }
  }, [quotations])

  const filteredQuotes = useMemo(() => {
    const q = search.trim().toLowerCase()
    return quotations.filter((qt) => {
      if (statusFilter !== 'ALL' && qt.status !== statusFilter) return false
      if (!q) return true
      return (
        String(qt.id).toLowerCase().includes(q) ||
        String(qt.customerName || '').toLowerCase().includes(q) ||
        String(qt.customerGstin || '').toLowerCase().includes(q)
      )
    })
  }, [quotations, search, statusFilter])

  const totals = useMemo(() => {
    let subtotal = 0
    let gstAmount = 0
    items.forEach((it) => {
      const taxable = round2(it.qty * it.rate * (1 - (it.discountPct || 0) / 100))
      const tax = round2((taxable * (it.gstPct || 0)) / 100)
      subtotal += taxable
      gstAmount += tax
    })
    return {
      subtotal: round2(subtotal),
      gstAmount: round2(gstAmount),
      totalAmount: round2(subtotal + gstAmount),
    }
  }, [items])

  const handleSelectCustomer = (id) => {
    setCustomerId(id)
    const found = customers.find((c) => c.id === id)
    if (!found) return
    setCustomerName(found.name)
    setCustomerPhone(found.phone || '')
    setCustomerGstin(found.gstin || '')
    setTaxMode(found.state && found.state.toLowerCase() !== 'kerala' ? 'INTER' : 'INTRA')
  }

  const handleAddLine = () => {
    if (!selectedProdId) return
    const prod = products.find((p) => p.id === selectedProdId)
    if (!prod) return
    setItems((prev) => {
      if (prev.some((it) => it.productId === prod.id)) {
        return prev.map((it) =>
          it.productId === prod.id ? { ...it, qty: it.qty + 1 } : it,
        )
      }
      return [
        ...prev,
        {
          productId: prod.id,
          name: prod.name,
          hsnCode: prod.hsnCode || '',
          unit: prod.unit || 'Pcs',
          qty: 1,
          rate: Number(prod.sellPrice || 0),
          discountPct: 0,
          gstPct: Number(prod.gstPct ?? 18),
        },
      ]
    })
    setSelectedProdId('')
  }

  const updateLine = (productId, field, value) => {
    setItems((prev) =>
      prev.map((it) => {
        if (it.productId !== productId) return it
        const n = Math.max(0, Number(value) || 0)
        return {
          ...it,
          [field]:
            field === 'qty'
              ? Math.max(1, n)
              : field === 'discountPct'
                ? Math.min(100, n)
                : n,
        }
      }),
    )
  }

  const resetForm = () => {
    setCustomerId('')
    setCustomerName('')
    setCustomerPhone('')
    setCustomerGstin('')
    setValidUntil(defaultValidUntil())
    setTaxMode('INTRA')
    setNotes('')
    setItems([])
    setSelectedProdId('')
  }

  const handleCreateQuote = (e) => {
    e.preventDefault()
    if (!customerName.trim()) {
      showToast('Enter or select a customer name.', 'error')
      return
    }
    if (items.length === 0) {
      showToast('Add at least one item to the quotation.', 'error')
      return
    }

    const q = addQuotation({
      customerId,
      customerName: customerName.trim(),
      customerPhone: customerPhone.trim(),
      customerGstin: customerGstin.trim(),
      validUntil,
      taxMode,
      items,
      subtotal: totals.subtotal,
      gstAmount: totals.gstAmount,
      totalAmount: totals.totalAmount,
      notes: notes.trim(),
      status: 'Draft',
    })

    showToast(`Quotation ${q.id} created.`)
    resetForm()
    setShowCreate(false)
  }

  const handleConvertToBill = (quote) => {
    navigate('/billing/new-bill', { state: { fromQuotation: quote } })
  }

  return (
    <section>
      <div className="page-header">
        <div>
          <div className="page-kicker">STORE /</div>
          <h1 className="page-title">Quotations &amp; Estimates</h1>
        </div>

        <div className="header-actions">
          <button type="button" className="btn btn-primary" onClick={() => setShowCreate(true)}>
            <PlusIcon size={15} />
            <span>New Quotation</span>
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
          <div className="kpi-card-label">Total Quotations</div>
          <div className="kpi-card-value tabular-nums">{kpis.count}</div>
          <div className="kpi-card-meta">
            <span>All estimates created</span>
          </div>
        </div>
        <div className="card">
          <div className="kpi-card-label">Pipeline Value</div>
          <div className="kpi-card-value tabular-nums">{formatINR(kpis.totalValue)}</div>
          <div className="kpi-card-meta">
            <span>Incl. GST</span>
          </div>
        </div>
        <div className="card">
          <div className="kpi-card-label">Accepted / Converted</div>
          <div className="kpi-card-value tabular-nums">{kpis.won}</div>
          <div className="kpi-card-meta">
            <span className="kpi-delta-positive">Won quotes</span>
          </div>
        </div>
        <div className="card">
          <div className="kpi-card-label">Open Quotes</div>
          <div className="kpi-card-value tabular-nums">{kpis.open}</div>
          <div className="kpi-card-meta">
            <span>Draft &amp; Sent</span>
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
              placeholder="Search quote #, customer, GSTIN..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          <select
            aria-label="Filter quotations by status"
            className="select-pill"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            <option value="ALL">All Statuses</option>
            {QUOTE_STATUSES.map((st) => (
              <option key={st} value={st}>
                {st}
              </option>
            ))}
          </select>
        </div>

        <div className="data-table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Quote #</th>
                <th>Date</th>
                <th>Valid Until</th>
                <th>Customer</th>
                <th>Items</th>
                <th className="bl-num">Total (₹)</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredQuotes.map((qt) => (
                <tr key={qt.id}>
                  <td>
                    <button
                      type="button"
                      className="bl-cell-link"
                      onClick={() => setViewingQuote(qt)}
                    >
                      {qt.id}
                    </button>
                    {qt.convertedInvoiceNo && (
                      <div className="bl-cell-sub">→ {qt.convertedInvoiceNo}</div>
                    )}
                  </td>
                  <td style={{ whiteSpace: 'nowrap' }}>{qt.date}</td>
                  <td style={{ whiteSpace: 'nowrap' }}>{qt.validUntil}</td>
                  <td>
                    <div style={{ fontWeight: 600 }}>{qt.customerName}</div>
                    {qt.customerGstin && (
                      <div className="bl-cell-sub">{qt.customerGstin}</div>
                    )}
                  </td>
                  <td>{(qt.items || []).length} line(s)</td>
                  <td className="bl-num" style={{ fontWeight: 700 }}>
                    {formatINR(qt.totalAmount)}
                  </td>
                  <td>
                    {qt.status === 'Converted' ? (
                      <span className="badge badge-green">Converted</span>
                    ) : (
                      <select
                        aria-label={`Status for ${qt.id}`}
                        className="form-select bl-input-sm"
                        style={{ width: 'auto', minWidth: 108 }}
                        value={qt.status}
                        onChange={(e) => updateQuotationStatus(qt.id, e.target.value)}
                      >
                        {QUOTE_STATUSES.filter((s) => s !== 'Converted').map((st) => (
                          <option key={st} value={st}>
                            {st}
                          </option>
                        ))}
                      </select>
                    )}
                  </td>
                  <td>
                    <div className="bl-row-actions">
                      <button
                        type="button"
                        className="bl-icon-btn"
                        title="View quotation"
                        aria-label={`View ${qt.id}`}
                        onClick={() => setViewingQuote(qt)}
                      >
                        <EyeIcon size={14} />
                      </button>
                      {qt.status !== 'Converted' && (
                        <button
                          type="button"
                          className="bl-icon-btn"
                          title="Convert to bill"
                          aria-label={`Convert ${qt.id} to bill`}
                          onClick={() => handleConvertToBill(qt)}
                        >
                          <ArrowRightCircleIcon size={14} />
                        </button>
                      )}
                      <button
                        type="button"
                        className="bl-icon-btn"
                        title="Download quotation"
                        aria-label={`Download ${qt.id}`}
                        onClick={() => downloadQuotationTxt(qt, settings)}
                      >
                        <DownloadIcon size={14} />
                      </button>
                      <button
                        type="button"
                        className="bl-icon-btn is-danger"
                        title="Delete quotation"
                        aria-label={`Delete ${qt.id}`}
                        onClick={() => {
                          deleteQuotation(qt.id)
                          showToast(`Deleted quotation ${qt.id}.`)
                        }}
                      >
                        <TrashIcon size={14} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
              {filteredQuotes.length === 0 && (
                <tr>
                  <td colSpan={8} className="bl-empty">
                    No quotations match the selected filters.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Create Quotation Modal */}
      {showCreate && (
        <div className="modal-backdrop" onClick={() => setShowCreate(false)}>
          <form
            className="modal-card bl-modal-wide"
            onClick={(e) => e.stopPropagation()}
            onSubmit={handleCreateQuote}
          >
            <div className="bl-modal-head">
              <h3 className="bl-modal-title">Create New Quotation</h3>
              <button
                type="button"
                className="bl-icon-btn"
                onClick={() => setShowCreate(false)}
                aria-label="Close quotation modal"
              >
                <CloseIcon size={16} />
              </button>
            </div>
            <div className="bl-modal-body">
              <div className="form-group">
                <label className="form-label">Select Customer</label>
                <select
                  className="form-select"
                  value={customerId}
                  onChange={(e) => handleSelectCustomer(e.target.value)}
                >
                  <option value="">Custom / New Customer</option>
                  {customers.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="bl-form-grid-3">
                <div className="form-group">
                  <label className="form-label">Customer Name *</label>
                  <input
                    type="text"
                    className="form-input"
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    placeholder="Customer name"
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Phone</label>
                  <input
                    type="text"
                    className="form-input"
                    value={customerPhone}
                    onChange={(e) => setCustomerPhone(e.target.value)}
                    placeholder="+91 ..."
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Valid Until</label>
                  <input
                    type="date"
                    className="form-input"
                    value={validUntil}
                    onChange={(e) => setValidUntil(e.target.value)}
                  />
                </div>
              </div>

              <div className="bl-form-grid">
                <div className="form-group">
                  <label className="form-label">Customer GSTIN</label>
                  <input
                    type="text"
                    className="form-input"
                    value={customerGstin}
                    onChange={(e) => setCustomerGstin(e.target.value.toUpperCase())}
                    placeholder="Optional"
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Tax Supply</label>
                  <div className="bl-seg">
                    <button
                      type="button"
                      className={`bl-seg-btn ${taxMode === 'INTRA' ? 'is-active' : ''}`}
                      onClick={() => setTaxMode('INTRA')}
                    >
                      CGST+SGST
                    </button>
                    <button
                      type="button"
                      className={`bl-seg-btn ${taxMode === 'INTER' ? 'is-active' : ''}`}
                      onClick={() => setTaxMode('INTER')}
                    >
                      IGST
                    </button>
                  </div>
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
                    <option value="">Select product to quote...</option>
                    {products.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name} ({formatINR(p.sellPrice)})
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    className="btn btn-outline"
                    onClick={handleAddLine}
                    style={{ flexShrink: 0 }}
                  >
                    Add
                  </button>
                </div>
              </div>

              {items.length > 0 && (
                <div className="data-table-wrap" style={{ marginBottom: 14 }}>
                  <table className="data-table">
                    <thead>
                      <tr>
                        <th>Item</th>
                        <th style={{ width: 72 }}>Qty</th>
                        <th style={{ width: 100 }}>Rate (₹)</th>
                        <th style={{ width: 72 }}>Disc %</th>
                        <th style={{ width: 68 }}>GST %</th>
                        <th className="bl-num">Line Total</th>
                        <th style={{ width: 40 }} />
                      </tr>
                    </thead>
                    <tbody>
                      {items.map((it) => {
                        const lineTotal = round2(
                          it.qty * it.rate * (1 - (it.discountPct || 0) / 100) * (1 + (it.gstPct || 0) / 100),
                        )
                        return (
                          <tr key={it.productId}>
                            <td style={{ fontWeight: 600 }}>{it.name}</td>
                            <td>
                              <input
                                type="number"
                                min="1"
                                className="form-input bl-input-sm"
                                value={it.qty}
                                onChange={(e) => updateLine(it.productId, 'qty', e.target.value)}
                              />
                            </td>
                            <td>
                              <input
                                type="number"
                                min="0"
                                step="0.01"
                                className="form-input bl-input-sm"
                                value={it.rate}
                                onChange={(e) => updateLine(it.productId, 'rate', e.target.value)}
                              />
                            </td>
                            <td>
                              <input
                                type="number"
                                min="0"
                                max="100"
                                step="0.5"
                                className="form-input bl-input-sm"
                                value={it.discountPct}
                                onChange={(e) =>
                                  updateLine(it.productId, 'discountPct', e.target.value)
                                }
                              />
                            </td>
                            <td>{it.gstPct}%</td>
                            <td className="bl-num" style={{ fontWeight: 700 }}>
                              {formatINR(lineTotal)}
                            </td>
                            <td>
                              <button
                                type="button"
                                className="bl-icon-btn is-danger"
                                aria-label="Remove quoted item"
                                onClick={() =>
                                  setItems((p) => p.filter((x) => x.productId !== it.productId))
                                }
                              >
                                <TrashIcon size={13} />
                              </button>
                            </td>
                          </tr>
                        )
                      })}
                    </tbody>
                  </table>
                </div>
              )}

              <div className="form-group">
                <label className="form-label">Terms / Notes</label>
                <textarea
                  className="bl-textarea"
                  placeholder="Delivery timeline, warranty, validity notes..."
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                />
              </div>

              <div className="bl-summary-box" style={{ marginBottom: 0 }}>
                <div className="bl-sum-row">
                  <span>Taxable Subtotal</span>
                  <strong>{formatINR(totals.subtotal)}</strong>
                </div>
                <div className="bl-sum-row">
                  <span>GST</span>
                  <strong>{formatINR(totals.gstAmount)}</strong>
                </div>
                <div className="bl-sum-row bl-sum-total">
                  <span>Grand Total</span>
                  <strong>{formatINR(totals.totalAmount)}</strong>
                </div>
              </div>
            </div>
            <div className="bl-modal-foot">
              <button
                type="button"
                className="btn btn-outline"
                onClick={() => setShowCreate(false)}
              >
                Cancel
              </button>
              <button type="submit" className="btn btn-primary">
                Save Quotation • {formatINR(totals.totalAmount)}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* View Quotation Modal */}
      {viewingQuote && (
        <div className="modal-backdrop" onClick={() => setViewingQuote(null)}>
          <div className="modal-card bl-modal-wide" onClick={(e) => e.stopPropagation()}>
            <div className="bl-modal-head">
              <div>
                <h3 className="bl-modal-title">Quotation — {viewingQuote.id}</h3>
                <div className="bl-cell-sub">
                  {viewingQuote.date} • Valid until {viewingQuote.validUntil}
                </div>
              </div>
              <button
                type="button"
                className="bl-icon-btn"
                onClick={() => setViewingQuote(null)}
                aria-label="Close quotation preview"
              >
                <CloseIcon size={16} />
              </button>
            </div>
            <div className="bl-modal-body">
              <div className="bl-invoice-doc bl-printable-area">
                <div className="bl-invoice-head">
                  <div>
                    <div className="bl-invoice-brand">
                      {settings.companyName || 'POS Billing Inc'}
                    </div>
                    <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
                      {settings.registeredAddress}
                    </div>
                  </div>
                  <div style={{ textAlign: 'right' }}>
                    <span className={`badge ${getQuoteBadge(viewingQuote.status)}`}>
                      {viewingQuote.status}
                    </span>
                  </div>
                </div>

                <div className="bl-invoice-meta-grid">
                  <div className="bl-invoice-meta-box">
                    <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-muted)', marginBottom: 4 }}>
                      PREPARED FOR
                    </div>
                    <div style={{ fontWeight: 700 }}>{viewingQuote.customerName}</div>
                    {viewingQuote.customerPhone && <div>{viewingQuote.customerPhone}</div>}
                    {viewingQuote.customerGstin && (
                      <div>GSTIN: {viewingQuote.customerGstin}</div>
                    )}
                  </div>
                  <div className="bl-invoice-meta-box">
                    <div>
                      <strong>Tax Supply:</strong>{' '}
                      {viewingQuote.taxMode === 'INTER' ? 'IGST' : 'CGST + SGST'}
                    </div>
                    <div>
                      <strong>Valid Until:</strong> {viewingQuote.validUntil}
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
                        <th className="bl-num">Disc %</th>
                        <th className="bl-num">GST %</th>
                        <th className="bl-num">Total</th>
                      </tr>
                    </thead>
                    <tbody>
                      {(viewingQuote.items || []).map((it, idx) => {
                        const lineTotal = round2(
                          it.qty * it.rate * (1 - (it.discountPct || 0) / 100) * (1 + (it.gstPct || 0) / 100),
                        )
                        return (
                          <tr key={`${it.productId || it.name}-${idx}`}>
                            <td style={{ fontWeight: 600 }}>{it.name}</td>
                            <td className="bl-num">
                              {it.qty} {it.unit || 'Pcs'}
                            </td>
                            <td className="bl-num">{formatINR(it.rate)}</td>
                            <td className="bl-num">{it.discountPct || 0}%</td>
                            <td className="bl-num">{it.gstPct || 0}%</td>
                            <td className="bl-num" style={{ fontWeight: 700 }}>
                              {formatINR(lineTotal)}
                            </td>
                          </tr>
                        )
                      })}
                    </tbody>
                  </table>
                </div>

                <div className="bl-invoice-totals">
                  <div className="bl-sum-row">
                    <span>Subtotal</span>
                    <strong>{formatINR(viewingQuote.subtotal)}</strong>
                  </div>
                  <div className="bl-sum-row">
                    <span>GST</span>
                    <strong>{formatINR(viewingQuote.gstAmount)}</strong>
                  </div>
                  <div className="bl-sum-row bl-sum-total">
                    <span>Grand Total</span>
                    <strong>{formatINR(viewingQuote.totalAmount)}</strong>
                  </div>
                </div>

                {viewingQuote.notes && (
                  <p style={{ fontSize: 12.5, color: 'var(--text-secondary)', marginTop: 12 }}>
                    <strong>Notes:</strong> {viewingQuote.notes}
                  </p>
                )}
              </div>
            </div>
            <div className="bl-modal-foot">
              <button
                type="button"
                className="btn btn-outline"
                onClick={() => downloadQuotationTxt(viewingQuote, settings)}
              >
                <DownloadIcon size={15} />
                <span>Download</span>
              </button>
              <button type="button" className="btn btn-outline" onClick={() => window.print()}>
                <PrinterIcon size={15} />
                <span>Print</span>
              </button>
              {viewingQuote.status !== 'Converted' && (
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={() => {
                    const q = viewingQuote
                    setViewingQuote(null)
                    handleConvertToBill(q)
                  }}
                >
                  <ArrowRightCircleIcon size={15} />
                  <span>Convert to Bill</span>
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </section>
  )
}
