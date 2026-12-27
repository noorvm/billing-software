import { useMemo, useState } from 'react'
import { useBilling } from '../context/useBilling'
import { formatINR } from '../data/mockData'
import {
  CloseIcon,
  PackageIcon,
  PencilIcon,
  PlusIcon,
  SearchIcon,
  TrashIcon,
} from './Icons'
import './billing/Billing.css'

const INVENTORY_TABS = [
  { id: 'all', label: 'All Products' },
  { id: 'low', label: 'Low Stock Alerts' },
  { id: 'out', label: 'Out of Stock' },
]

const EMPTY_PRODUCT = {
  id: '',
  name: '',
  category: 'POS Hardware',
  brand: '',
  hsnCode: '',
  serialNo: '',
  barcode: '',
  unit: 'Pcs',
  qty: '0',
  lowStockThreshold: '5',
  gstPct: '18',
  purchasedPrice: '',
  sellPrice: '',
  mrp: '',
}

function getStockStatus(p) {
  const qty = Number(p.qty || 0)
  const threshold = Number(p.lowStockThreshold || 5)
  if (qty <= 0) return { label: 'Out of Stock', cls: 'badge-red' }
  if (qty <= threshold) return { label: 'Low Stock', cls: 'badge-amber' }
  return { label: 'In Stock', cls: 'badge-green' }
}

export default function Inventory() {
  const { products, addProduct, updateProduct, adjustProductStock, deleteProduct } =
    useBilling()

  const [activeTab, setActiveTab] = useState('all')
  const [search, setSearch] = useState('')
  const [categoryFilter, setCategoryFilter] = useState('ALL')
  const [showProductModal, setShowProductModal] = useState(false)
  const [editingId, setEditingId] = useState('')
  const [form, setForm] = useState(EMPTY_PRODUCT)
  const [formError, setFormError] = useState('')
  const [adjustingProd, setAdjustingProd] = useState(null)
  const [adjustMode, setAdjustMode] = useState('add')
  const [adjustQty, setAdjustQty] = useState('10')
  const [toast, setToast] = useState('')

  const notify = (msg) => {
    setToast(msg)
    window.setTimeout(() => setToast(''), 3500)
  }

  const categories = useMemo(
    () => ['ALL', ...Array.from(new Set(products.map((p) => p.category).filter(Boolean)))],
    [products],
  )

  const kpis = useMemo(() => {
    const totalSkus = products.length
    const stockValue = products.reduce(
      (sum, p) => sum + Number(p.qty || 0) * Number(p.purchasedPrice || p.sellPrice || 0),
      0,
    )
    const lowStock = products.filter(
      (p) => Number(p.qty) > 0 && Number(p.qty) <= Number(p.lowStockThreshold || 5),
    ).length
    const outOfStock = products.filter((p) => Number(p.qty) <= 0).length
    return { totalSkus, stockValue, lowStock, outOfStock }
  }, [products])

  const filteredProducts = useMemo(() => {
    const q = search.trim().toLowerCase()
    return products.filter((p) => {
      const qty = Number(p.qty || 0)
      const threshold = Number(p.lowStockThreshold || 5)
      if (activeTab === 'low' && !(qty > 0 && qty <= threshold)) return false
      if (activeTab === 'out' && qty > 0) return false
      if (categoryFilter !== 'ALL' && p.category !== categoryFilter) return false
      if (!q) return true
      return (
        p.name.toLowerCase().includes(q) ||
        p.id.toLowerCase().includes(q) ||
        String(p.brand || '').toLowerCase().includes(q) ||
        String(p.hsnCode || '').toLowerCase().includes(q) ||
        String(p.barcode || '').toLowerCase().includes(q) ||
        String(p.serialNo || '').toLowerCase().includes(q)
      )
    })
  }, [products, activeTab, search, categoryFilter])

  const openAddModal = () => {
    setEditingId('')
    setForm(EMPTY_PRODUCT)
    setFormError('')
    setShowProductModal(true)
  }

  const openEditModal = (prod) => {
    setEditingId(prod.id)
    setForm({
      id: prod.id,
      name: prod.name,
      category: prod.category || '',
      brand: prod.brand || '',
      hsnCode: prod.hsnCode || '',
      serialNo: prod.serialNo || '',
      barcode: prod.barcode || '',
      unit: prod.unit || 'Pcs',
      qty: String(prod.qty ?? 0),
      lowStockThreshold: String(prod.lowStockThreshold ?? 5),
      gstPct: String(prod.gstPct ?? 0),
      purchasedPrice: String(prod.purchasedPrice ?? 0),
      sellPrice: String(prod.sellPrice ?? 0),
      mrp: String(prod.mrp ?? 0),
    })
    setFormError('')
    setShowProductModal(true)
  }

  const handleSaveProduct = (e) => {
    e.preventDefault()
    if (editingId) {
      updateProduct(editingId, {
        name: form.name.trim(),
        category: form.category.trim() || 'General',
        brand: form.brand.trim() || 'Generic',
        hsnCode: form.hsnCode.trim(),
        serialNo: form.serialNo.trim(),
        barcode: form.barcode.trim(),
        unit: form.unit.trim() || 'Pcs',
        qty: Math.max(0, Number(form.qty) || 0),
        lowStockThreshold: Math.max(0, Number(form.lowStockThreshold) || 5),
        gstPct: Math.max(0, Number(form.gstPct) || 0),
        purchasedPrice: Math.max(0, Number(form.purchasedPrice) || 0),
        sellPrice: Math.max(0, Number(form.sellPrice) || 0),
        mrp: Math.max(0, Number(form.mrp) || Number(form.sellPrice) || 0),
      })
      notify(`Updated product ${form.name.trim()}.`)
      setShowProductModal(false)
      return
    }

    const res = addProduct(form)
    if (!res.ok) {
      setFormError(res.error)
      return
    }
    notify(`Added product ${res.product.name} (${res.product.id}).`)
    setShowProductModal(false)
  }

  const handleAdjustSubmit = (e) => {
    e.preventDefault()
    if (!adjustingProd) return
    adjustProductStock(adjustingProd.id, adjustMode, adjustQty)
    notify(`Stock updated for ${adjustingProd.name}.`)
    setAdjustingProd(null)
  }

  return (
    <section>
      <div className="page-header">
        <div>
          <div className="page-kicker">STORE /</div>
          <h1 className="page-title">Inventory Oversight</h1>
        </div>

        <div className="header-actions">
          <button type="button" className="btn btn-primary" onClick={openAddModal}>
            <PlusIcon size={15} />
            <span>Add Product</span>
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
          <div className="kpi-card-label">Total Products</div>
          <div className="kpi-card-value tabular-nums">{kpis.totalSkus} SKUs</div>
          <div className="kpi-card-meta">
            <span>{categories.length - 1} Categories</span>
          </div>
        </div>
        <div className="card">
          <div className="kpi-card-label">Stock Value (Cost)</div>
          <div className="kpi-card-value tabular-nums">{formatINR(kpis.stockValue)}</div>
          <div className="kpi-card-meta">
            <span>On-hand inventory valuation</span>
          </div>
        </div>
        <div className="card">
          <div className="kpi-card-label">Low Stock Alerts</div>
          <div className="kpi-card-value tabular-nums">{kpis.lowStock}</div>
          <div className="kpi-card-meta">
            <span>At or below reorder level</span>
          </div>
        </div>
        <div className="card">
          <div className="kpi-card-label">Out of Stock</div>
          <div className="kpi-card-value tabular-nums">{kpis.outOfStock}</div>
          <div className="kpi-card-meta">
            <span>Needs immediate restock</span>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="tabs-bar">
        {INVENTORY_TABS.map((tab) => {
          const count =
            tab.id === 'low'
              ? kpis.lowStock
              : tab.id === 'out'
                ? kpis.outOfStock
                : kpis.totalSkus
          return (
            <button
              key={tab.id}
              type="button"
              className={`tab-btn ${activeTab === tab.id ? 'active' : ''}`}
              onClick={() => setActiveTab(tab.id)}
            >
              {tab.label} ({count})
            </button>
          )
        })}
      </div>

      {/* Product Table */}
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
              placeholder="Search name, SKU, brand, barcode, HSN..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          <select
            aria-label="Filter inventory by category"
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

        <div className="data-table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>SKU</th>
                <th>Product</th>
                <th>Category</th>
                <th className="bl-num">Cost</th>
                <th className="bl-num">Sell Price</th>
                <th className="bl-num">GST %</th>
                <th className="bl-num">Stock</th>
                <th className="bl-num">Stock Value</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredProducts.map((p) => {
                const status = getStockStatus(p)
                const stockVal = Number(p.qty || 0) * Number(p.purchasedPrice || p.sellPrice || 0)

                return (
                  <tr key={p.id}>
                    <td style={{ fontWeight: 700 }}>{p.id}</td>
                    <td>
                      <div style={{ fontWeight: 600 }}>{p.name}</div>
                      <div className="bl-cell-sub">
                        {p.brand} • HSN {p.hsnCode || '—'} • S/N {p.serialNo || '—'}
                      </div>
                    </td>
                    <td>{p.category}</td>
                    <td className="bl-num">{formatINR(p.purchasedPrice)}</td>
                    <td className="bl-num" style={{ fontWeight: 600 }}>
                      {formatINR(p.sellPrice)}
                    </td>
                    <td className="bl-num">{p.gstPct}%</td>
                    <td className="bl-num" style={{ fontWeight: 700 }}>
                      {p.qty} {p.unit}
                    </td>
                    <td className="bl-num">{formatINR(stockVal)}</td>
                    <td>
                      <span className={`badge ${status.cls}`}>{status.label}</span>
                    </td>
                    <td>
                      <div className="bl-row-actions">
                        <button
                          type="button"
                          className="btn btn-outline bl-btn-sm"
                          onClick={() => {
                            setAdjustingProd(p)
                            setAdjustMode('add')
                            setAdjustQty('10')
                          }}
                        >
                          <PackageIcon size={13} />
                          <span>Stock</span>
                        </button>
                        <button
                          type="button"
                          className="bl-icon-btn"
                          title="Edit product"
                          aria-label={`Edit ${p.name}`}
                          onClick={() => openEditModal(p)}
                        >
                          <PencilIcon size={14} />
                        </button>
                        <button
                          type="button"
                          className="bl-icon-btn is-danger"
                          title="Delete product"
                          aria-label={`Delete ${p.name}`}
                          onClick={() => {
                            deleteProduct(p.id)
                            notify(`Removed ${p.name} from inventory.`)
                          }}
                        >
                          <TrashIcon size={14} />
                        </button>
                      </div>
                    </td>
                  </tr>
                )
              })}
              {filteredProducts.length === 0 && (
                <tr>
                  <td colSpan={10} className="bl-empty">
                    No products match the selected filters.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add / Edit Product Modal */}
      {showProductModal && (
        <div className="modal-backdrop" onClick={() => setShowProductModal(false)}>
          <form
            className="modal-card bl-modal-wide"
            onClick={(e) => e.stopPropagation()}
            onSubmit={handleSaveProduct}
          >
            <div className="bl-modal-head">
              <h3 className="bl-modal-title">
                {editingId ? `Edit Product — ${editingId}` : 'Add New Product'}
              </h3>
              <button
                type="button"
                className="bl-icon-btn"
                onClick={() => setShowProductModal(false)}
                aria-label="Close product modal"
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
                  <label className="form-label">Product Name *</label>
                  <input
                    type="text"
                    className="form-input"
                    value={form.name}
                    onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">SKU (auto if blank)</label>
                  <input
                    type="text"
                    className="form-input"
                    value={form.id}
                    disabled={Boolean(editingId)}
                    onChange={(e) => setForm((f) => ({ ...f, id: e.target.value }))}
                    placeholder="e.g. PRD-1010"
                  />
                </div>
              </div>

              <div className="bl-form-grid-3">
                <div className="form-group">
                  <label className="form-label">Category</label>
                  <input
                    type="text"
                    className="form-input"
                    value={form.category}
                    onChange={(e) => setForm((f) => ({ ...f, category: e.target.value }))}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Brand</label>
                  <input
                    type="text"
                    className="form-input"
                    value={form.brand}
                    onChange={(e) => setForm((f) => ({ ...f, brand: e.target.value }))}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Unit</label>
                  <input
                    type="text"
                    className="form-input"
                    value={form.unit}
                    onChange={(e) => setForm((f) => ({ ...f, unit: e.target.value }))}
                    placeholder="Pcs, Kg, Ltr..."
                  />
                </div>
              </div>

              <div className="bl-form-grid-3">
                <div className="form-group">
                  <label className="form-label">Cost Price (₹)</label>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    className="form-input"
                    value={form.purchasedPrice}
                    onChange={(e) => setForm((f) => ({ ...f, purchasedPrice: e.target.value }))}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Sell Price (₹) *</label>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    className="form-input"
                    value={form.sellPrice}
                    onChange={(e) => setForm((f) => ({ ...f, sellPrice: e.target.value }))}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">MRP (₹)</label>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    className="form-input"
                    value={form.mrp}
                    onChange={(e) => setForm((f) => ({ ...f, mrp: e.target.value }))}
                  />
                </div>
              </div>

              <div className="bl-form-grid-3">
                <div className="form-group">
                  <label className="form-label">Current Stock</label>
                  <input
                    type="number"
                    min="0"
                    className="form-input"
                    value={form.qty}
                    onChange={(e) => setForm((f) => ({ ...f, qty: e.target.value }))}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Reorder Level</label>
                  <input
                    type="number"
                    min="0"
                    className="form-input"
                    value={form.lowStockThreshold}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, lowStockThreshold: e.target.value }))
                    }
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">GST %</label>
                  <select
                    className="form-select"
                    value={form.gstPct}
                    onChange={(e) => setForm((f) => ({ ...f, gstPct: e.target.value }))}
                  >
                    <option value="0">0%</option>
                    <option value="5">5%</option>
                    <option value="12">12%</option>
                    <option value="18">18%</option>
                    <option value="28">28%</option>
                  </select>
                </div>
              </div>

              <div className="bl-form-grid-3">
                <div className="form-group">
                  <label className="form-label">HSN Code</label>
                  <input
                    type="text"
                    className="form-input"
                    value={form.hsnCode}
                    onChange={(e) => setForm((f) => ({ ...f, hsnCode: e.target.value }))}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Barcode</label>
                  <input
                    type="text"
                    className="form-input"
                    value={form.barcode}
                    onChange={(e) => setForm((f) => ({ ...f, barcode: e.target.value }))}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Serial / Batch</label>
                  <input
                    type="text"
                    className="form-input"
                    value={form.serialNo}
                    onChange={(e) => setForm((f) => ({ ...f, serialNo: e.target.value }))}
                  />
                </div>
              </div>
            </div>
            <div className="bl-modal-foot">
              <button
                type="button"
                className="btn btn-outline"
                onClick={() => setShowProductModal(false)}
              >
                Cancel
              </button>
              <button type="submit" className="btn btn-primary">
                {editingId ? 'Save Changes' : 'Add Product'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Quick Stock Adjust Modal */}
      {adjustingProd && (
        <div className="modal-backdrop" onClick={() => setAdjustingProd(null)}>
          <form
            className="modal-card bl-modal-med"
            onClick={(e) => e.stopPropagation()}
            onSubmit={handleAdjustSubmit}
          >
            <div className="bl-modal-head">
              <div>
                <h3 className="bl-modal-title">Adjust Stock — {adjustingProd.id}</h3>
                <div className="bl-cell-sub">
                  {adjustingProd.name} (Current: {adjustingProd.qty} {adjustingProd.unit})
                </div>
              </div>
              <button
                type="button"
                className="bl-icon-btn"
                onClick={() => setAdjustingProd(null)}
                aria-label="Close stock adjustment modal"
              >
                <CloseIcon size={16} />
              </button>
            </div>
            <div className="bl-modal-body">
              <div className="bl-form-grid">
                <div className="form-group">
                  <label className="form-label">Action</label>
                  <select
                    className="form-select"
                    value={adjustMode}
                    onChange={(e) => setAdjustMode(e.target.value)}
                  >
                    <option value="add">Add / Restock (+)</option>
                    <option value="subtract">Remove / Damaged (−)</option>
                    <option value="set">Set Exact Count (=)</option>
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Quantity ({adjustingProd.unit})</label>
                  <input
                    type="number"
                    min="0"
                    className="form-input"
                    value={adjustQty}
                    onChange={(e) => setAdjustQty(e.target.value)}
                    required
                  />
                </div>
              </div>
            </div>
            <div className="bl-modal-foot">
              <button
                type="button"
                className="btn btn-outline"
                onClick={() => setAdjustingProd(null)}
              >
                Cancel
              </button>
              <button type="submit" className="btn btn-primary">
                Update Stock
              </button>
            </div>
          </form>
        </div>
      )}
    </section>
  )
}
