import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useBilling } from '../context/useBilling'
import { formatINR } from '../data/mockData'
import { PlusIcon } from './Icons'
import { getPaidAmount, round2 } from './billing/billingUtils'

function getStatusBadge(status) {
  if (status === 'Paid') return 'badge-green'
  if (status === 'Partial') return 'badge-amber'
  return 'badge-red'
}

export default function DashboardOverview() {
  const navigate = useNavigate()
  const { salesBills, products, productReturns, customers, quotations } = useBilling()
  const [selectedMonth, setSelectedMonth] = useState('2026-12')

  const scopedBills = useMemo(() => {
    if (!selectedMonth) return salesBills
    return salesBills.filter((b) => b.month === selectedMonth)
  }, [salesBills, selectedMonth])

  const kpis = useMemo(() => {
    const totalSales = round2(
      scopedBills.reduce((sum, b) => sum + Number(b.totalAmount || 0), 0),
    )
    const collected = round2(scopedBills.reduce((sum, b) => sum + getPaidAmount(b), 0))
    const pendingDue = Math.max(0, round2(totalSales - collected))
    const stockValue = round2(
      products.reduce(
        (sum, p) => sum + Number(p.qty || 0) * Number(p.purchasedPrice || p.sellPrice || 0),
        0,
      ),
    )
    const lowStock = products.filter(
      (p) => Number(p.qty) <= Number(p.lowStockThreshold || 5),
    ).length
    const openQuotes = quotations.filter(
      (q) => q.status === 'Draft' || q.status === 'Sent' || q.status === 'Accepted',
    ).length
    const totalCustomerDue = round2(
      customers.reduce((sum, c) => sum + Number(c.outstanding || 0), 0),
    )
    const returnsValue = round2(
      productReturns
        .filter((r) => !selectedMonth || r.month === selectedMonth)
        .reduce((sum, r) => sum + Number(r.refundAmount || 0), 0),
    )

    return {
      totalSales,
      billsCount: scopedBills.length,
      collected,
      pendingDue,
      stockValue,
      lowStock,
      openQuotes,
      totalCustomerDue,
      returnsValue,
    }
  }, [scopedBills, products, quotations, customers, productReturns, selectedMonth])

  const paymentBreakdown = useMemo(() => {
    const totals = {}
    scopedBills.forEach((b) => {
      const mode = b.paymentMode || 'Other'
      totals[mode] = round2((totals[mode] || 0) + Number(b.totalAmount || 0))
    })
    const entries = Object.entries(totals).map(([mode, amount]) => ({ mode, amount }))
    const maxVal = Math.max(...entries.map((e) => e.amount), 1)
    return { entries, maxVal }
  }, [scopedBills])

  const donutSegments = useMemo(() => {
    const colors = ['#0f5c4d', '#c27d1a', '#2a8572', '#6ba597', '#d9a04b', '#5c4d7d']
    const byCategory = {}
    products.forEach((p) => {
      const cat = p.category || 'General'
      const val = Number(p.qty || 0) * Number(p.purchasedPrice || p.sellPrice || 0)
      byCategory[cat] = (byCategory[cat] || 0) + val
    })
    const entries = Object.entries(byCategory).filter(([, v]) => v > 0)
    const total = entries.reduce((sum, [, v]) => sum + v, 0) || 1
    const radius = 52
    const circumference = 2 * Math.PI * radius

    return entries.reduce(
      (acc, [label, value], idx) => {
        const pct = Math.round((value / total) * 100)
        const dashLength = (value / total) * circumference
        const segment = {
          id: label,
          label,
          pct,
          color: colors[idx % colors.length],
          dashArray: `${dashLength} ${circumference - dashLength}`,
          dashOffset: -acc.offset,
        }
        return {
          offset: acc.offset + dashLength,
          segments: [...acc.segments, segment],
        }
      },
      { offset: 0, segments: [] },
    ).segments
  }, [products])

  const lowStockItems = useMemo(
    () =>
      products
        .filter((p) => Number(p.qty) <= Number(p.lowStockThreshold || 5))
        .slice(0, 5),
    [products],
  )

  return (
    <section>
      <div className="page-header">
        <div>
          <div className="page-kicker">STORE /</div>
          <h1 className="page-title">Store Overview</h1>
        </div>

        <div className="header-actions">
          <input
            aria-label="Filter dashboard by month"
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
              All Time
            </button>
          )}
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

      {/* KPI Row */}
      <div className="kpi-grid-4">
        <div className="card">
          <div className="kpi-card-label">Sales Total</div>
          <div className="kpi-card-value tabular-nums">{formatINR(kpis.totalSales)}</div>
          <div className="kpi-card-meta">
            <span>{kpis.billsCount} Bills</span>
            <span>Returns: {formatINR(kpis.returnsValue)}</span>
          </div>
        </div>

        <div className="card">
          <div className="kpi-card-label">Amount Collected</div>
          <div className="kpi-card-value tabular-nums">{formatINR(kpis.collected)}</div>
          <div className="kpi-card-meta">
            <span className="kpi-delta-positive">Cash + UPI + Card</span>
            <span>Pending: {formatINR(kpis.pendingDue)}</span>
          </div>
        </div>

        <div className="card">
          <div className="kpi-card-label">Inventory Value</div>
          <div className="kpi-card-value tabular-nums">{formatINR(kpis.stockValue)}</div>
          <div className="kpi-card-meta">
            <span>{products.length} Total SKUs</span>
            <span>{kpis.lowStock} Low / Out of Stock</span>
          </div>
        </div>

        <div className="card">
          <div className="kpi-card-label">Customer Dues</div>
          <div className="kpi-card-value tabular-nums">{formatINR(kpis.totalCustomerDue)}</div>
          <div className="kpi-card-meta">
            <span>{customers.length} Customers</span>
            <span>{kpis.openQuotes} Open Quotations</span>
          </div>
        </div>
      </div>

      {/* Charts Row */}
      <div className="grid-2" style={{ marginBottom: 16 }}>
        <div className="card">
          <h2 className="card-title">Sales by payment mode</h2>
          {paymentBreakdown.entries.length === 0 ? (
            <div style={{ padding: '40px 16px', textAlign: 'center', color: 'var(--text-muted)' }}>
              No sales recorded for this period.
            </div>
          ) : (
            <>
              <div
                style={{
                  display: 'flex',
                  alignItems: 'flex-end',
                  justifyContent: 'space-around',
                  height: 155,
                  padding: '12px 10px 0',
                  borderBottom: '1px solid var(--border-subtle)',
                  gap: 14,
                }}
              >
                {paymentBreakdown.entries.map((entry, idx) => {
                  const barHeight = Math.max(
                    18,
                    Math.round((entry.amount / paymentBreakdown.maxVal) * 118),
                  )
                  return (
                    <div
                      key={entry.mode}
                      style={{
                        display: 'flex',
                        flexDirection: 'column',
                        alignItems: 'center',
                        flex: 1,
                        gap: 6,
                      }}
                    >
                      <span style={{ fontSize: 11, color: 'var(--text-secondary)', fontWeight: 600 }}>
                        {formatINR(entry.amount)}
                      </span>
                      <div
                        title={`${entry.mode}: ${formatINR(entry.amount)}`}
                        style={{
                          width: 28,
                          height: barHeight,
                          backgroundColor: idx % 2 === 0 ? 'var(--chart-1)' : 'var(--chart-2)',
                          borderRadius: '3px 3px 0 0',
                          transition: 'height 0.25s ease',
                        }}
                      />
                    </div>
                  )
                })}
              </div>
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-around',
                  paddingTop: 8,
                  fontSize: 12,
                  color: 'var(--text-secondary)',
                  fontWeight: 500,
                }}
              >
                {paymentBreakdown.entries.map((entry) => (
                  <span key={entry.mode} style={{ textAlign: 'center', flex: 1 }}>
                    {entry.mode}
                  </span>
                ))}
              </div>
            </>
          )}
        </div>

        <div className="card">
          <h2 className="card-title">Stock split by category</h2>
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 28,
              minHeight: 170,
              flexWrap: 'wrap',
            }}
          >
            <svg width="144" height="144" viewBox="0 0 144 144" aria-label="Stock split by category">
              <g transform="rotate(-90 72 72)">
                {donutSegments.map((seg) => (
                  <circle
                    key={seg.id}
                    cx="72"
                    cy="72"
                    r="52"
                    fill="transparent"
                    stroke={seg.color}
                    strokeWidth="22"
                    strokeDasharray={seg.dashArray}
                    strokeDashoffset={seg.dashOffset}
                  />
                ))}
              </g>
            </svg>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 7 }}>
              {donutSegments.map((seg) => (
                <div
                  key={seg.id}
                  style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 12.5 }}
                >
                  <span
                    style={{
                      width: 10,
                      height: 10,
                      borderRadius: 2,
                      backgroundColor: seg.color,
                      display: 'inline-block',
                      flexShrink: 0,
                    }}
                  />
                  <span style={{ color: 'var(--text-secondary)', fontWeight: 500 }}>
                    {seg.label} ({seg.pct}%)
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Row: Recent Bills + Low Stock Alerts */}
      <div className="grid-sidebar-split">
        <div className="card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
            <h2 className="card-title" style={{ margin: 0 }}>Recent Invoices</h2>
            <button
              type="button"
              className="btn btn-outline"
              style={{ padding: '4px 10px', fontSize: 12 }}
              onClick={() => navigate('/billing/invoices')}
            >
              View All
            </button>
          </div>
          <div className="data-table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Bill #</th>
                  <th>Customer</th>
                  <th>Payment</th>
                  <th>Total (₹)</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {scopedBills.slice(0, 5).map((bill) => (
                  <tr key={bill.id}>
                    <td style={{ fontWeight: 700, color: 'var(--brand-primary)' }}>
                      {bill.billNo}
                    </td>
                    <td>{bill.customer}</td>
                    <td>{bill.paymentMode}</td>
                    <td className="tabular-nums" style={{ fontWeight: 600 }}>
                      {formatINR(bill.totalAmount)}
                    </td>
                    <td>
                      <span className={`badge ${getStatusBadge(bill.status)}`}>
                        {bill.status}
                      </span>
                    </td>
                  </tr>
                ))}
                {scopedBills.length === 0 && (
                  <tr>
                    <td colSpan={5} style={{ textAlign: 'center', color: 'var(--text-muted)', padding: 20 }}>
                      No invoices in this period.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        <div className="card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
            <h2 className="card-title" style={{ margin: 0 }}>Low Stock Alerts</h2>
            <button
              type="button"
              className="btn btn-outline"
              style={{ padding: '4px 10px', fontSize: 12 }}
              onClick={() => navigate('/inventory')}
            >
              Manage Stock
            </button>
          </div>
          <div className="data-table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Product</th>
                  <th>Stock</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {lowStockItems.map((p) => (
                  <tr key={p.id}>
                    <td>
                      <div style={{ fontWeight: 600 }}>{p.name}</div>
                      <div style={{ fontSize: 11.5, color: 'var(--text-muted)' }}>{p.id}</div>
                    </td>
                    <td className="tabular-nums" style={{ fontWeight: 700 }}>
                      {p.qty} {p.unit}
                    </td>
                    <td>
                      <span className={`badge ${Number(p.qty) <= 0 ? 'badge-red' : 'badge-amber'}`}>
                        {Number(p.qty) <= 0 ? 'Out of Stock' : 'Low Stock'}
                      </span>
                    </td>
                  </tr>
                ))}
                {lowStockItems.length === 0 && (
                  <tr>
                    <td colSpan={3} style={{ textAlign: 'center', color: 'var(--text-muted)', padding: 20 }}>
                      All products are well stocked.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </section>
  )
}
