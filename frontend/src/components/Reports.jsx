import { useMemo, useState } from 'react'
import { useBilling } from '../context/useBilling'
import { formatINR } from '../data/mockData'
import { DocumentIcon, SearchIcon } from './Icons'
import InvoicePreviewModal from './billing/InvoicePreviewModal'

const REPORT_TABS = [
  { id: 'bills', label: 'Sales Report (Bills)' },
  { id: 'products', label: 'Product Sales' },
  { id: 'stocks', label: 'Stocks Report' },
  { id: 'returns', label: 'Product Returns' },
]

function getStockBadgeClass(status) {
  if (status === 'In Stock') return 'badge-green'
  if (status === 'Low Stock') return 'badge-amber'
  return 'badge-red'
}

function getReturnBadgeClass(status) {
  if (status === 'Refunded') return 'badge-green'
  if (status === 'Exchanged' || status === 'Issued') return 'badge-blue'
  return 'badge-amber'
}

function matchesQuery(fields, query) {
  if (!query) return true
  return fields.some((field) => String(field ?? '').toLowerCase().includes(query))
}

export default function Reports() {
  const {
    salesBills,
    productSales,
    products,
    productReturns,
    settings,
    updateReturnStatus,
  } = useBilling()

  const [activeTab, setActiveTab] = useState('bills')
  const [search, setSearch] = useState('')
  const [selectedMonth, setSelectedMonth] = useState('2026-12')
  const [selectedBill, setSelectedBill] = useState(null)

  const q = search.trim().toLowerCase()

  const stockRows = useMemo(
    () =>
      products.map((p) => {
        const qty = Number(p.qty || 0)
        const threshold = Number(p.lowStockThreshold || 5)
        const status =
          qty <= 0 ? 'Out of Stock' : qty <= threshold ? 'Low Stock' : 'In Stock'
        return {
          id: p.id,
          sku: p.id,
          productName: p.name,
          category: p.category,
          inStock: qty,
          unit: p.unit,
          reorderLevel: threshold,
          stockValue: qty * Number(p.purchasedPrice || p.sellPrice || 0),
          status,
        }
      }),
    [products],
  )

  const filteredBills = useMemo(
    () =>
      salesBills.filter(
        (b) =>
          (!selectedMonth || b.month === selectedMonth) &&
          matchesQuery([b.billNo, b.customer, b.productSummary, b.paymentMode, b.status], q),
      ),
    [salesBills, selectedMonth, q],
  )

  const filteredProducts = useMemo(
    () =>
      productSales.filter(
        (p) =>
          (!selectedMonth || p.month === selectedMonth) &&
          matchesQuery([p.sku, p.productName, p.category], q),
      ),
    [productSales, selectedMonth, q],
  )

  const filteredStocks = useMemo(
    () =>
      stockRows.filter((s) =>
        matchesQuery([s.sku, s.productName, s.category, s.status], q),
      ),
    [stockRows, q],
  )

  const filteredReturns = useMemo(
    () =>
      productReturns.filter(
        (r) =>
          (!selectedMonth || r.month === selectedMonth) &&
          matchesQuery(
            [r.returnId, r.billNo, r.customerName, r.productName, r.reason, r.status],
            q,
          ),
      ),
    [productReturns, selectedMonth, q],
  )

  const summary = useMemo(() => {
    const billsTotal = filteredBills.reduce((sum, b) => sum + Number(b.totalAmount || 0), 0)
    const unitsSold = filteredProducts.reduce((sum, p) => sum + Number(p.unitsSold || 0), 0)
    const productRevenue = filteredProducts.reduce((sum, p) => sum + Number(p.revenue || 0), 0)
    const stockVal = filteredStocks.reduce((sum, s) => sum + Number(s.stockValue || 0), 0)
    const stockAlerts = filteredStocks.filter((s) => s.status !== 'In Stock').length
    const returnRefunds = filteredReturns.reduce(
      (sum, r) => sum + Number(r.refundAmount || 0),
      0,
    )

    return {
      billsTotal,
      billsCount: filteredBills.length,
      unitsSold,
      productRevenue,
      stockVal,
      stockAlerts,
      returnRefunds,
      returnsCount: filteredReturns.length,
    }
  }, [filteredBills, filteredProducts, filteredStocks, filteredReturns])

  const handleExportCsv = () => {
    const datasetMap = {
      bills: filteredBills,
      products: filteredProducts,
      stocks: filteredStocks,
      returns: filteredReturns,
    }
    const rows = datasetMap[activeTab] || []
    if (rows.length === 0) return

    const headers = Object.keys(rows[0])
    const csvLines = [
      headers.join(','),
      ...rows.map((row) =>
        headers.map((key) => `"${String(row[key] ?? '').replace(/"/g, '""')}"`).join(','),
      ),
    ]

    const blob = new Blob([csvLines.join('\n')], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `report-${activeTab}-${selectedMonth || 'all'}.csv`
    link.click()
    URL.revokeObjectURL(url)
  }

  return (
    <section>
      <div className="page-header">
        <div>
          <div className="page-kicker">STORE /</div>
          <h1 className="page-title">Reports &amp; Analytics</h1>
        </div>

        <div className="header-actions">
          <div className="search-wrap">
            <span className="search-icon">
              <SearchIcon size={15} />
            </span>
            <input
              type="text"
              className="search-box"
              placeholder="Search bills, products, SKU..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          <input
            aria-label="Filter reports by month"
            type="month"
            className="select-pill"
            value={selectedMonth}
            onChange={(e) => setSelectedMonth(e.target.value)}
          />

          {selectedMonth && (
            <button
              type="button"
              className="btn btn-outline"
              onClick={() => setSelectedMonth('')}
            >
              All Months
            </button>
          )}

          <button type="button" className="btn btn-primary" onClick={handleExportCsv}>
            Export CSV
          </button>
        </div>
      </div>

      {/* KPI Row */}
      <div className="kpi-grid-4">
        <div className="card">
          <div className="kpi-card-label">Sales Bills</div>
          <div className="kpi-card-value tabular-nums">{formatINR(summary.billsTotal)}</div>
          <div className="kpi-card-meta">
            <span>{summary.billsCount} Bills</span>
          </div>
        </div>

        <div className="card">
          <div className="kpi-card-label">Products Sold</div>
          <div className="kpi-card-value tabular-nums">{summary.unitsSold} Units</div>
          <div className="kpi-card-meta">
            <span>Revenue: {formatINR(summary.productRevenue)}</span>
          </div>
        </div>

        <div className="card">
          <div className="kpi-card-label">Stocks Report Value</div>
          <div className="kpi-card-value tabular-nums">{formatINR(summary.stockVal)}</div>
          <div className="kpi-card-meta">
            <span>{summary.stockAlerts} Low / Out of Stock</span>
          </div>
        </div>

        <div className="card">
          <div className="kpi-card-label">Product Returns</div>
          <div className="kpi-card-value tabular-nums">{formatINR(summary.returnRefunds)}</div>
          <div className="kpi-card-meta">
            <span>{summary.returnsCount} Return Records</span>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="tabs-bar">
        {REPORT_TABS.map((tab) => (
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

      {/* Sales Bills Table */}
      {activeTab === 'bills' && (
        <div className="card">
          <h2 className="card-title">Sales Report — Bills</h2>
          <div className="data-table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Bill No</th>
                  <th>Date</th>
                  <th>Customer</th>
                  <th>Products</th>
                  <th>Payment</th>
                  <th>Total (₹)</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {filteredBills.map((bill) => (
                  <tr key={bill.id}>
                    <td>
                      <button
                        type="button"
                        onClick={() => setSelectedBill(bill)}
                        style={{
                          background: 'transparent',
                          border: 'none',
                          padding: 0,
                          color: 'var(--brand-primary)',
                          fontWeight: 700,
                          cursor: 'pointer',
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: 5,
                        }}
                      >
                        <DocumentIcon size={14} />
                        <span>{bill.billNo}</span>
                      </button>
                    </td>
                    <td style={{ whiteSpace: 'nowrap' }}>{bill.date}</td>
                    <td>{bill.customer}</td>
                    <td style={{ color: 'var(--text-secondary)' }}>{bill.productSummary}</td>
                    <td>{bill.paymentMode}</td>
                    <td className="tabular-nums" style={{ fontWeight: 700 }}>
                      {formatINR(bill.totalAmount)}
                    </td>
                    <td>
                      <span
                        className={`badge ${
                          bill.status === 'Paid'
                            ? 'badge-green'
                            : bill.status === 'Partial'
                              ? 'badge-amber'
                              : 'badge-red'
                        }`}
                      >
                        {bill.status}
                      </span>
                    </td>
                  </tr>
                ))}
                {filteredBills.length === 0 && (
                  <tr>
                    <td colSpan={7} style={{ textAlign: 'center', color: 'var(--text-muted)', padding: 24 }}>
                      No sales bills match the selected filters.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Product Sales Table */}
      {activeTab === 'products' && (
        <div className="card">
          <h2 className="card-title">Product Sales Report</h2>
          <div className="data-table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>SKU</th>
                  <th>Product Name</th>
                  <th>Category</th>
                  <th>Month</th>
                  <th>Units Sold</th>
                  <th>Unit Price</th>
                  <th>Total Revenue (₹)</th>
                </tr>
              </thead>
              <tbody>
                {filteredProducts.map((item) => (
                  <tr key={item.id}>
                    <td style={{ fontWeight: 600 }}>{item.sku}</td>
                    <td style={{ fontWeight: 700 }}>{item.productName}</td>
                    <td>{item.category}</td>
                    <td>{item.month}</td>
                    <td className="tabular-nums">{item.unitsSold}</td>
                    <td className="tabular-nums">{formatINR(item.unitPrice)}</td>
                    <td className="tabular-nums" style={{ fontWeight: 700 }}>
                      {formatINR(item.revenue)}
                    </td>
                  </tr>
                ))}
                {filteredProducts.length === 0 && (
                  <tr>
                    <td colSpan={7} style={{ textAlign: 'center', color: 'var(--text-muted)', padding: 24 }}>
                      No product sales records match the selected filters.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Stocks Report Table */}
      {activeTab === 'stocks' && (
        <div className="card">
          <h2 className="card-title">Live Stocks Report</h2>
          <div className="data-table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>SKU</th>
                  <th>Product Name</th>
                  <th>Category</th>
                  <th>In Stock</th>
                  <th>Reorder Level</th>
                  <th>Stock Value (₹)</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {filteredStocks.map((stock) => (
                  <tr key={stock.id}>
                    <td style={{ fontWeight: 600 }}>{stock.sku}</td>
                    <td style={{ fontWeight: 700 }}>{stock.productName}</td>
                    <td>{stock.category}</td>
                    <td className="tabular-nums" style={{ fontWeight: 700 }}>
                      {stock.inStock} {stock.unit}
                    </td>
                    <td className="tabular-nums">{stock.reorderLevel}</td>
                    <td className="tabular-nums">{formatINR(stock.stockValue)}</td>
                    <td>
                      <span className={`badge ${getStockBadgeClass(stock.status)}`}>
                        {stock.status}
                      </span>
                    </td>
                  </tr>
                ))}
                {filteredStocks.length === 0 && (
                  <tr>
                    <td colSpan={7} style={{ textAlign: 'center', color: 'var(--text-muted)', padding: 24 }}>
                      No stock records match the selected filters.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Product Returns Table */}
      {activeTab === 'returns' && (
        <div className="card">
          <h2 className="card-title">Product Return Report</h2>
          <div className="data-table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Return ID</th>
                  <th>Bill No</th>
                  <th>Date</th>
                  <th>Customer</th>
                  <th>Product</th>
                  <th>Qty</th>
                  <th>Refund (₹)</th>
                  <th>Reason</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {filteredReturns.map((ret) => (
                  <tr key={ret.id}>
                    <td style={{ fontWeight: 700 }}>{ret.returnId}</td>
                    <td>{ret.billNo}</td>
                    <td style={{ whiteSpace: 'nowrap' }}>{ret.date}</td>
                    <td>{ret.customerName || '—'}</td>
                    <td style={{ fontWeight: 600 }}>{ret.productName}</td>
                    <td className="tabular-nums">{ret.qty}</td>
                    <td className="tabular-nums" style={{ fontWeight: 700 }}>
                      {formatINR(ret.refundAmount)}
                    </td>
                    <td style={{ color: 'var(--text-secondary)' }}>{ret.reason}</td>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                        <span className={`badge ${getReturnBadgeClass(ret.status)}`}>
                          {ret.status}
                        </span>
                        {ret.status === 'Pending' && (
                          <button
                            type="button"
                            className="btn btn-outline"
                            style={{ padding: '2px 8px', fontSize: 11.5 }}
                            onClick={() => updateReturnStatus(ret.id, 'Refunded')}
                          >
                            Mark Refunded
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
                {filteredReturns.length === 0 && (
                  <tr>
                    <td colSpan={9} style={{ textAlign: 'center', color: 'var(--text-muted)', padding: 24 }}>
                      No product returns match the selected filters.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {selectedBill && (
        <InvoicePreviewModal
          bill={selectedBill}
          settings={settings}
          onClose={() => setSelectedBill(null)}
        />
      )}
    </section>
  )
}
