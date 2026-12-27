import { useEffect, useMemo, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { useBilling } from '../../context/useBilling'
import { formatINR } from '../../data/mockData'
import {
  BarcodeIcon,
  CheckCircleIcon,
  CloseIcon,
  MinusIcon,
  PackageIcon,
  PencilIcon,
  PlusIcon,
  SearchIcon,
  ShoppingCartIcon,
  TrashIcon,
  TruckIcon,
} from '../Icons'
import BillingTabs from './BillingTabs'
import './Billing.css'
import InvoicePreviewModal from './InvoicePreviewModal'
import { computeBillSummary, round2 } from './billingUtils'

const PAYMENT_MODES = ['Cash', 'UPI', 'Card', 'Bank Transfer', 'Credit']
const DELIVERY_PAYMENT_MODES = [
  'Cash',
  'UPI',
  'Card',
  'Bank Transfer',
  'Cash on Delivery (COD)',
  'Credit',
]

export default function NewBill() {
  const navigate = useNavigate()
  const location = useLocation()
  const { products, customers, settings, createSalesBill } = useBilling()

  const prefill = location.state?.fromQuotation || null

  const [search, setSearch] = useState('')
  const [serialSearch, setSerialSearch] = useState('')
  const [categoryFilter, setCategoryFilter] = useState('ALL')
  const [billType, setBillType] = useState('GST')
  const [taxMode, setTaxMode] = useState(() => prefill?.taxMode || 'INTRA')
  const [customerId, setCustomerId] = useState(() => prefill?.customerId || '')
  const [customerName, setCustomerName] = useState(
    () => prefill?.customerName || 'Walk-in Customer',
  )
  const [customerPhone, setCustomerPhone] = useState(() => prefill?.customerPhone || '')
  const [customerGstin, setCustomerGstin] = useState(() => prefill?.customerGstin || '')
  const [paymentMethod, setPaymentMethod] = useState('Cash')
  const [paidInput, setPaidInput] = useState('')
  const [deliveryRequired, setDeliveryRequired] = useState(false)
  const [deliveryAddress, setDeliveryAddress] = useState('')
  const [deliveryPhone, setDeliveryPhone] = useState('')
  const [showDeliveryModal, setShowDeliveryModal] = useState(false)
  const [deliveryForm, setDeliveryForm] = useState({
    houseNo: '',
    area: '',
    pincode: '',
    remainingAddress: '',
    phone: '',
  })
  const [cart, setCart] = useState(() => {
    if (!prefill || !Array.isArray(prefill.items)) return []
    return prefill.items.map((it) => {
      const prod = products.find((p) => p.id === it.productId)
      return {
        productId: it.productId,
        name: it.name || prod?.name || 'Item',
        hsnCode: it.hsnCode || prod?.hsnCode || '',
        unit: it.unit || prod?.unit || 'Pcs',
        maxStock: prod ? Number(prod.qty) : 999,
        qty: Number(it.qty || 1),
        rate: Number(it.rate ?? prod?.sellPrice ?? 0),
        discountPct: Number(it.discountPct || 0),
        gstPct: Number(it.gstPct ?? prod?.gstPct ?? 18),
      }
    })
  })
  const [sourceQuotationId, setSourceQuotationId] = useState(() => prefill?.id || '')
  const [toast, setToast] = useState(() =>
    prefill ? { msg: `Loaded quotation ${prefill.id} into New Bill.`, type: '' } : { msg: '', type: '' },
  )
  const [generatedBill, setGeneratedBill] = useState(null)

  const showToast = (msg, type = '') => {
    setToast({ msg, type })
    window.setTimeout(() => setToast({ msg: '', type: '' }), 3500)
  }

  // Clear route state once read so a refresh doesn't re-apply the quotation
  useEffect(() => {
    if (location.state?.fromQuotation) {
      navigate(location.pathname, { replace: true, state: null })
    }
  }, [location.state, location.pathname, navigate])

  const categories = useMemo(
    () => ['ALL', ...Array.from(new Set(products.map((p) => p.category).filter(Boolean)))],
    [products],
  )

  const filteredProducts = useMemo(() => {
    const q = search.trim().toLowerCase()
    const sq = serialSearch.trim().toLowerCase()
    return products.filter((p) => {
      if (categoryFilter !== 'ALL' && p.category !== categoryFilter) return false
      if (sq && !String(p.serialNo || '').toLowerCase().includes(sq)) return false
      if (!q) return true
      return (
        p.name.toLowerCase().includes(q) ||
        p.id.toLowerCase().includes(q) ||
        String(p.brand || '').toLowerCase().includes(q) ||
        String(p.barcode || '').toLowerCase().includes(q) ||
        String(p.hsnCode || '').toLowerCase().includes(q)
      )
    })
  }, [products, search, serialSearch, categoryFilter])

  const summary = useMemo(
    () => computeBillSummary(cart, billType, taxMode),
    [cart, billType, taxMode],
  )

  const paymentModes = deliveryRequired ? DELIVERY_PAYMENT_MODES : PAYMENT_MODES
  const effectivePaid =
    paidInput === ''
      ? paymentMethod === 'Credit' || paymentMethod === 'Cash on Delivery (COD)'
        ? 0
        : summary.totalAmount
      : Math.min(summary.totalAmount, Math.max(0, round2(paidInput)))
  const balanceDue = Math.max(0, round2(summary.totalAmount - effectivePaid))

  const handleSelectCustomer = (id) => {
    setCustomerId(id)
    if (!id) {
      setCustomerName('Walk-in Customer')
      setCustomerPhone('')
      setCustomerGstin('')
      setDeliveryAddress('')
      setDeliveryPhone('')
      return
    }
    const found = customers.find((c) => c.id === id)
    if (!found) return
    setCustomerName(found.name)
    setCustomerPhone(found.phone || '')
    setCustomerGstin(found.gstin || '')
    setDeliveryAddress(found.address || '')
    setDeliveryPhone(found.phone || '')
    if (found.state && found.state.toLowerCase() !== 'kerala') {
      setTaxMode('INTER')
    } else {
      setTaxMode('INTRA')
    }
  }

  const openDeliveryModal = () => {
    setDeliveryForm((prev) => ({
      ...prev,
      phone: deliveryPhone || customerPhone || prev.phone,
    }))
    setShowDeliveryModal(true)
  }

  const handleDeliveryToggle = (checked) => {
    if (!checked) {
      setDeliveryRequired(false)
      if (paymentMethod === 'Cash on Delivery (COD)') {
        setPaymentMethod('Cash')
        setPaidInput('')
      }
      return
    }
    setDeliveryRequired(true)
    if (customerId) {
      const found = customers.find((c) => c.id === customerId)
      if (found?.address) {
        setDeliveryAddress(found.address)
        setDeliveryPhone(found.phone || customerPhone || '')
        return
      }
    }
    if (!deliveryAddress) {
      openDeliveryModal()
    }
  }

  const handleSaveDelivery = (e) => {
    e.preventDefault()
    const combined = [
      deliveryForm.houseNo.trim(),
      deliveryForm.area.trim(),
      deliveryForm.remainingAddress.trim(),
    ]
      .filter(Boolean)
      .join(', ')
    if (!combined || !deliveryForm.phone.trim()) {
      showToast('Enter delivery address and phone number.', 'error')
      return
    }
    const fullAddr = deliveryForm.pincode.trim()
      ? `${combined} - ${deliveryForm.pincode.trim()}`
      : combined
    setDeliveryAddress(fullAddr)
    setDeliveryPhone(deliveryForm.phone.trim())
    if (!customerPhone) setCustomerPhone(deliveryForm.phone.trim())
    setDeliveryRequired(true)
    setShowDeliveryModal(false)
  }

  const handleCancelDelivery = () => {
    setShowDeliveryModal(false)
    if (!deliveryAddress.trim()) {
      setDeliveryRequired(false)
      if (paymentMethod === 'Cash on Delivery (COD)') {
        setPaymentMethod('Cash')
        setPaidInput('')
      }
    }
  }

  const addToCart = (prod) => {
    if (Number(prod.qty) <= 0) {
      showToast(`${prod.name} is out of stock.`, 'error')
      return
    }
    setCart((prev) => {
      const existing = prev.find((it) => it.productId === prod.id)
      if (existing) {
        if (existing.qty >= Number(prod.qty)) {
          showToast(`Only ${prod.qty} ${prod.unit} available in stock.`, 'error')
          return prev
        }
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
          maxStock: Number(prod.qty),
          qty: 1,
          rate: Number(prod.sellPrice || 0),
          discountPct: 0,
          gstPct: Number(prod.gstPct ?? 18),
        },
      ]
    })
  }

  const updateCartItem = (productId, field, rawValue) => {
    setCart((prev) =>
      prev.map((it) => {
        if (it.productId !== productId) return it
        const n = Number(rawValue)
        if (!Number.isFinite(n)) return it
        if (field === 'qty') {
          return { ...it, qty: Math.min(it.maxStock, Math.max(1, Math.floor(n))) }
        }
        if (field === 'discountPct') {
          return { ...it, discountPct: Math.min(100, Math.max(0, n)) }
        }
        return { ...it, [field]: Math.max(0, n) }
      }),
    )
  }

  const removeFromCart = (productId) => {
    setCart((prev) => prev.filter((it) => it.productId !== productId))
  }

  const handleGenerateBill = (e) => {
    e.preventDefault()
    if (cart.length === 0) {
      showToast('Add at least one product to the cart.', 'error')
      return
    }
    if (deliveryRequired && !deliveryAddress.trim()) {
      openDeliveryModal()
      return
    }

    const bill = createSalesBill({
      billType,
      taxMode,
      customerId,
      customerName: customerName.trim() || 'Walk-in Customer',
      customerPhone: customerPhone.trim(),
      customerGstin: customerGstin.trim(),
      paymentMethod,
      subtotal: summary.subtotal,
      discountAmount: summary.discountAmount,
      cgstAmount: summary.cgstAmount,
      sgstAmount: summary.sgstAmount,
      igstAmount: summary.igstAmount,
      gstAmount: summary.gstAmount,
      totalAmount: summary.totalAmount,
      paidAmount: effectivePaid,
      deliveryRequired,
      deliveryAddress,
      deliveryPhone,
      items: summary.computedItems,
      sourceQuotationId,
    })

    setGeneratedBill(bill)
    setCart([])
    setPaidInput('')
    setSourceQuotationId('')
    setDeliveryRequired(false)
    setDeliveryAddress('')
    setDeliveryPhone('')
    if (paymentMethod === 'Cash on Delivery (COD)') {
      setPaymentMethod('Cash')
    }
    showToast(`Bill ${bill.billNo} generated successfully.`)
  }

  return (
    <section>
      <div className="page-header">
        <div>
          <div className="page-kicker">STORE /</div>
          <h1 className="page-title">Sales &amp; Billing</h1>
        </div>
      </div>

      <BillingTabs />

      {toast.msg && (
        <div className={`bl-toast ${toast.type === 'error' ? 'is-error' : ''}`}>
          <span>{toast.msg}</span>
        </div>
      )}

      {sourceQuotationId && (
        <div className="notice-banner">
          <span>
            Converting quotation <strong>{sourceQuotationId}</strong> into a live bill.
          </span>
          <button
            type="button"
            className="btn btn-outline bl-btn-sm"
            onClick={() => setSourceQuotationId('')}
          >
            Dismiss
          </button>
        </div>
      )}

      <form className="bl-pos-grid" onSubmit={handleGenerateBill}>
        {/* Left: Product Picker + Cart */}
        <div className="bl-pos-left">
          <div className="card">
            <div className="bl-card-head">
              <h2 className="card-title">
                <PackageIcon size={16} />
                <span>Product Catalog</span>
              </h2>
              <div className="bl-pos-toolbar-filters">
                <select
                  aria-label="Filter products by category"
                  className="select-pill"
                  value={categoryFilter}
                  onChange={(e) => setCategoryFilter(e.target.value)}
                >
                  {categories.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat === 'ALL' ? 'All Categories' : cat}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="bl-pos-search-row">
              <div className="search-wrap">
                <span className="search-icon">
                  <SearchIcon size={15} />
                </span>
                <input
                  type="text"
                  className="search-box"
                  placeholder="Search name, SKU, barcode, HSN..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />
                {search && (
                  <button
                    type="button"
                    className="bl-search-clear"
                    onClick={() => setSearch('')}
                    aria-label="Clear search"
                  >
                    <CloseIcon size={13} />
                  </button>
                )}
              </div>

              <div className="search-wrap">
                <span className="search-icon">
                  <BarcodeIcon size={15} />
                </span>
                <input
                  type="text"
                  className="search-box"
                  placeholder="Serial / batch no..."
                  value={serialSearch}
                  onChange={(e) => setSerialSearch(e.target.value)}
                />
                {serialSearch && (
                  <button
                    type="button"
                    className="bl-search-clear"
                    onClick={() => setSerialSearch('')}
                    aria-label="Clear serial search"
                  >
                    <CloseIcon size={13} />
                  </button>
                )}
              </div>
            </div>

            {filteredProducts.length === 0 ? (
              <div className="bl-empty">No products match the selected filters.</div>
            ) : (
              <div className="bl-product-grid">
                {filteredProducts.map((p) => {
                  const out = Number(p.qty) <= 0
                  const low = !out && Number(p.qty) <= Number(p.lowStockThreshold || 5)
                  const serialMatched =
                    serialSearch.trim().length > 0 &&
                    String(p.serialNo || '')
                      .toLowerCase()
                      .includes(serialSearch.trim().toLowerCase())

                  return (
                    <button
                      key={p.id}
                      type="button"
                      className={`bl-prod-tile ${serialMatched ? 'is-serial-match' : ''}`}
                      disabled={out}
                      onClick={() => addToCart(p)}
                    >
                      <div className="bl-prod-icon">
                        <PackageIcon size={18} />
                      </div>
                      <div className="bl-prod-body">
                        <div className="bl-prod-name">{p.name}</div>
                        <div className="bl-prod-meta">
                          {p.id} • {p.brand} • GST {p.gstPct}%
                        </div>
                        <div className="bl-prod-meta">
                          S/N: {p.serialNo}
                        </div>
                        <div className="bl-prod-foot">
                          <span className="bl-prod-price">{formatINR(p.sellPrice)}</span>
                          <span
                            className={`bl-stock-tag ${out ? 'is-out' : low ? 'is-low' : ''}`}
                          >
                            {out ? 'Out' : `${p.qty} ${p.unit}`}
                          </span>
                        </div>
                      </div>
                    </button>
                  )
                })}
              </div>
            )}
          </div>

          <div className="card">
            <div className="bl-card-head">
              <h2 className="card-title">
                <ShoppingCartIcon size={16} />
                <span>
                  Billing Cart ({cart.length} {cart.length === 1 ? 'item' : 'items'})
                </span>
              </h2>
              {cart.length > 0 && (
                <button
                  type="button"
                  className="btn btn-outline bl-btn-sm bl-btn-danger-outline"
                  onClick={() => setCart([])}
                >
                  Clear Cart
                </button>
              )}
            </div>

            {cart.length === 0 ? (
              <div className="bl-empty">
                Click any product card above to add it to the bill.
              </div>
            ) : (
              <div className="data-table-wrap">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Product</th>
                      <th style={{ width: 122 }}>Qty</th>
                      <th style={{ width: 98 }}>Rate (₹)</th>
                      <th style={{ width: 72 }}>Disc %</th>
                      <th style={{ width: 76 }}>GST %</th>
                      <th className="bl-num">Total</th>
                      <th style={{ width: 42 }} />
                    </tr>
                  </thead>
                  <tbody>
                    {summary.computedItems.map((it) => (
                      <tr key={it.productId}>
                        <td>
                          <div style={{ fontWeight: 600 }}>{it.name}</div>
                          <div className="bl-cell-sub">
                            {it.productId} • HSN {it.hsnCode || '—'} • Max {it.maxStock} {it.unit}
                          </div>
                        </td>
                        <td>
                          <div className="bl-qty-control">
                            <button
                              type="button"
                              className="bl-icon-btn"
                              onClick={() => updateCartItem(it.productId, 'qty', it.qty - 1)}
                              aria-label="Decrease quantity"
                            >
                              <MinusIcon size={12} />
                            </button>
                            <input
                              type="number"
                              min="1"
                              max={it.maxStock}
                              className="form-input bl-input-sm"
                              style={{ width: 46, textAlign: 'center' }}
                              value={it.qty}
                              onChange={(e) =>
                                updateCartItem(it.productId, 'qty', e.target.value)
                              }
                            />
                            <button
                              type="button"
                              className="bl-icon-btn"
                              onClick={() => updateCartItem(it.productId, 'qty', it.qty + 1)}
                              aria-label="Increase quantity"
                            >
                              <PlusIcon size={12} />
                            </button>
                          </div>
                        </td>
                        <td>
                          <input
                            type="number"
                            min="0"
                            step="0.01"
                            className="form-input bl-input-sm"
                            value={it.rate}
                            onChange={(e) =>
                              updateCartItem(it.productId, 'rate', e.target.value)
                            }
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
                              updateCartItem(it.productId, 'discountPct', e.target.value)
                            }
                          />
                        </td>
                        <td>
                          {billType === 'GST' ? (
                            <select
                              className="form-select bl-input-sm"
                              value={it.gstPct}
                              onChange={(e) =>
                                updateCartItem(it.productId, 'gstPct', e.target.value)
                              }
                            >
                              <option value="0">0%</option>
                              <option value="5">5%</option>
                              <option value="12">12%</option>
                              <option value="18">18%</option>
                              <option value="28">28%</option>
                            </select>
                          ) : (
                            <span className="badge badge-slate">0%</span>
                          )}
                        </td>
                        <td className="bl-num" style={{ fontWeight: 700 }}>
                          {formatINR(it.totalAmount)}
                        </td>
                        <td>
                          <button
                            type="button"
                            className="bl-icon-btn is-danger"
                            onClick={() => removeFromCart(it.productId)}
                            title="Remove item"
                            aria-label={`Remove ${it.name}`}
                          >
                            <TrashIcon size={14} />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>

        {/* Right: Invoice, Customer, Tax & Payment Summary */}
        <div className="bl-pos-right">
          <div className="card">
            <h2 className="card-title">Invoice &amp; Customer</h2>

            <div className="bl-form-grid">
              <div className="form-group">
                <label className="form-label">Bill Type</label>
                <div className="bl-seg">
                  <button
                    type="button"
                    className={`bl-seg-btn ${billType === 'GST' ? 'is-active' : ''}`}
                    onClick={() => setBillType('GST')}
                  >
                    GST Invoice
                  </button>
                  <button
                    type="button"
                    className={`bl-seg-btn ${billType === 'Retail' ? 'is-active' : ''}`}
                    onClick={() => setBillType('Retail')}
                  >
                    Retail
                  </button>
                </div>
              </div>

              <div className="form-group">
                <label className="form-label">Tax Supply</label>
                <div className="bl-seg">
                  <button
                    type="button"
                    className={`bl-seg-btn ${taxMode === 'INTRA' ? 'is-active' : ''}`}
                    onClick={() => setTaxMode('INTRA')}
                    disabled={billType !== 'GST'}
                  >
                    CGST+SGST
                  </button>
                  <button
                    type="button"
                    className={`bl-seg-btn ${taxMode === 'INTER' ? 'is-active' : ''}`}
                    onClick={() => setTaxMode('INTER')}
                    disabled={billType !== 'GST'}
                  >
                    IGST
                  </button>
                </div>
              </div>
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="bl-customer-select">
                Select Customer
              </label>
              <select
                id="bl-customer-select"
                className="form-select"
                value={customerId}
                onChange={(e) => handleSelectCustomer(e.target.value)}
              >
                <option value="">Walk-in Customer</option>
                {customers.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name} {c.phone ? `• ${c.phone}` : ''}
                  </option>
                ))}
              </select>
            </div>

            <div className="bl-form-grid">
              <div className="form-group">
                <label className="form-label" htmlFor="bl-customer-name">
                  Customer Name
                </label>
                <input
                  id="bl-customer-name"
                  type="text"
                  className="form-input"
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="Walk-in Customer"
                />
              </div>
              <div className="form-group">
                <label className="form-label" htmlFor="bl-customer-phone">
                  Phone
                </label>
                <input
                  id="bl-customer-phone"
                  type="text"
                  className="form-input"
                  value={customerPhone}
                  onChange={(e) => setCustomerPhone(e.target.value)}
                  placeholder="+91 ..."
                />
              </div>
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="bl-customer-gstin">
                Customer GSTIN (optional)
              </label>
              <input
                id="bl-customer-gstin"
                type="text"
                className="form-input"
                value={customerGstin}
                onChange={(e) => setCustomerGstin(e.target.value.toUpperCase())}
                placeholder="32AABCU9603R1ZM"
              />
            </div>

            <div className="bl-delivery-box">
              <label className="bl-delivery-toggle">
                <input
                  type="checkbox"
                  checked={deliveryRequired}
                  onChange={(e) => handleDeliveryToggle(e.target.checked)}
                />
                <TruckIcon size={15} />
                <span>Home Delivery Required</span>
              </label>

              {deliveryRequired && deliveryAddress && (
                <div className="bl-delivery-summary">
                  <span>
                    {deliveryAddress}
                    {deliveryPhone ? ` • ${deliveryPhone}` : ''}
                  </span>
                  <button
                    type="button"
                    className="bl-cell-link"
                    onClick={openDeliveryModal}
                    style={{ flexShrink: 0 }}
                  >
                    <PencilIcon size={12} />
                    <span>Edit</span>
                  </button>
                </div>
              )}
            </div>

            <div className="bl-form-grid">
              <div className="form-group">
                <label className="form-label" htmlFor="bl-pay-mode">
                  Payment Mode
                </label>
                <select
                  id="bl-pay-mode"
                  className="form-select"
                  value={paymentMethod}
                  onChange={(e) => {
                    setPaymentMethod(e.target.value)
                    if (
                      e.target.value === 'Credit' ||
                      e.target.value === 'Cash on Delivery (COD)'
                    ) {
                      setPaidInput('0')
                    } else {
                      setPaidInput('')
                    }
                  }}
                >
                  {paymentModes.map((mode) => (
                    <option key={mode} value={mode}>
                      {mode}
                    </option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label" htmlFor="bl-paid-amt">
                  Amount Paid (₹)
                </label>
                <input
                  id="bl-paid-amt"
                  type="number"
                  min="0"
                  step="0.01"
                  className="form-input"
                  value={paidInput}
                  onChange={(e) => setPaidInput(e.target.value)}
                  placeholder={String(effectivePaid)}
                />
              </div>
            </div>

            <div className="bl-summary-box">
              <div className="bl-sum-row">
                <span>Gross Amount</span>
                <strong>{formatINR(summary.grossAmount)}</strong>
              </div>
              <div className="bl-sum-row">
                <span>Discount</span>
                <strong>- {formatINR(summary.discountAmount)}</strong>
              </div>
              <div className="bl-sum-row">
                <span>Taxable Subtotal</span>
                <strong>{formatINR(summary.subtotal)}</strong>
              </div>
              {billType === 'GST' && taxMode === 'INTRA' && (
                <>
                  <div className="bl-sum-row">
                    <span>CGST</span>
                    <strong>{formatINR(summary.cgstAmount)}</strong>
                  </div>
                  <div className="bl-sum-row">
                    <span>SGST</span>
                    <strong>{formatINR(summary.sgstAmount)}</strong>
                  </div>
                </>
              )}
              {billType === 'GST' && taxMode === 'INTER' && (
                <div className="bl-sum-row">
                  <span>IGST</span>
                  <strong>{formatINR(summary.igstAmount)}</strong>
                </div>
              )}
              <div className="bl-sum-row bl-sum-total">
                <span>Grand Total</span>
                <strong>{formatINR(summary.totalAmount)}</strong>
              </div>
              <div className="bl-sum-row">
                <span>Amount Paid</span>
                <strong>{formatINR(effectivePaid)}</strong>
              </div>
              {balanceDue > 0 && (
                <div className="bl-sum-row bl-sum-due">
                  <span>Balance Due</span>
                  <span>{formatINR(balanceDue)}</span>
                </div>
              )}
            </div>

            <button
              type="submit"
              className="btn btn-primary btn-full"
              style={{ height: 42 }}
              disabled={cart.length === 0}
            >
              <CheckCircleIcon size={16} />
              <span>Generate Bill • {formatINR(summary.totalAmount)}</span>
            </button>
          </div>
        </div>
      </form>

      {/* Delivery Address Modal */}
      {showDeliveryModal && (
        <div className="modal-backdrop" onClick={handleCancelDelivery}>
          <form
            className="modal-card bl-modal-med"
            onClick={(e) => e.stopPropagation()}
            onSubmit={handleSaveDelivery}
          >
            <div className="bl-modal-head">
              <h3 className="bl-modal-title" style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
                <TruckIcon size={17} />
                <span>Delivery Address Details</span>
              </h3>
              <button
                type="button"
                className="bl-icon-btn"
                onClick={handleCancelDelivery}
                aria-label="Close delivery modal"
              >
                <CloseIcon size={16} />
              </button>
            </div>
            <div className="bl-modal-body">
              <div className="bl-form-grid">
                <div className="form-group">
                  <label className="form-label">House No / Building *</label>
                  <input
                    type="text"
                    className="form-input"
                    placeholder="e.g. 12B, Rose Villa"
                    value={deliveryForm.houseNo}
                    onChange={(e) =>
                      setDeliveryForm((p) => ({ ...p, houseNo: e.target.value }))
                    }
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Area / Street *</label>
                  <input
                    type="text"
                    className="form-input"
                    placeholder="e.g. MG Road, Edappally"
                    value={deliveryForm.area}
                    onChange={(e) =>
                      setDeliveryForm((p) => ({ ...p, area: e.target.value }))
                    }
                    required
                  />
                </div>
              </div>
              <div className="bl-form-grid">
                <div className="form-group">
                  <label className="form-label">Pincode</label>
                  <input
                    type="text"
                    className="form-input"
                    placeholder="e.g. 682016"
                    value={deliveryForm.pincode}
                    onChange={(e) =>
                      setDeliveryForm((p) => ({ ...p, pincode: e.target.value }))
                    }
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Delivery Phone *</label>
                  <input
                    type="text"
                    className="form-input"
                    placeholder="+91 ..."
                    value={deliveryForm.phone}
                    onChange={(e) =>
                      setDeliveryForm((p) => ({ ...p, phone: e.target.value }))
                    }
                    required
                  />
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">City / Landmark</label>
                <input
                  type="text"
                  className="form-input"
                  placeholder="e.g. Kochi, Kerala"
                  value={deliveryForm.remainingAddress}
                  onChange={(e) =>
                    setDeliveryForm((p) => ({ ...p, remainingAddress: e.target.value }))
                  }
                />
              </div>
            </div>
            <div className="bl-modal-foot">
              <button type="button" className="btn btn-outline" onClick={handleCancelDelivery}>
                Cancel
              </button>
              <button type="submit" className="btn btn-primary">
                Save Delivery Details
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Generated Invoice Preview Modal */}
      {generatedBill && (
        <InvoicePreviewModal
          bill={generatedBill}
          settings={settings}
          onClose={() => setGeneratedBill(null)}
          primaryActionLabel="View All Invoices"
          onPrimaryAction={() => {
            setGeneratedBill(null)
            navigate('/billing/invoices')
          }}
        />
      )}
    </section>
  )
}
