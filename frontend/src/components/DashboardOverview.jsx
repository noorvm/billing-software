import { useMemo, useState } from 'react'
import { useBilling } from '../context/useBilling'
import { formatINR } from '../data/mockData'

const CURRENT_MONTH = '2026-12'

function getMonthFactor(monthValue) {
  if (!monthValue || monthValue === CURRENT_MONTH) return 1
  const [, monthStr] = monthValue.split('-')
  const monthNum = Number(monthStr) || 12
  const factors = [0.76, 0.81, 0.85, 0.88, 0.92, 0.87, 0.94, 0.96, 0.91, 0.95, 0.89, 1]
  return factors[(monthNum - 1) % 12] ?? 1
}

export default function DashboardOverview() {
  const { branches } = useBilling()
  const [selectedBranchId, setSelectedBranchId] = useState('all')
  const [selectedMonth, setSelectedMonth] = useState(CURRENT_MONTH)

  const factor = getMonthFactor(selectedMonth)

  const filteredBranches = useMemo(() => {
    if (selectedBranchId === 'all') return branches
    return branches.filter((b) => b.id === selectedBranchId)
  }, [branches, selectedBranchId])

  const kpis = useMemo(() => {
    if (selectedBranchId === 'all' && selectedMonth === CURRENT_MONTH && branches.length === 4) {
      return {
        sales: 485200,
        bills: 310,
        stock: 1240000,
        lowStock: 14,
        collected: 462000,
        salary: 185000,
        staffPayroll: 24,
      }
    }

    const totalSales = Math.round(
      filteredBranches.reduce((sum, b) => sum + b.sales, 0) * factor,
    )
    const totalStock = filteredBranches.reduce((sum, b) => sum + b.stockValue, 0)
    const totalCollected = Math.round(
      filteredBranches.reduce((sum, b) => sum + b.collectedAmount, 0) * factor,
    )
    const totalSalary = Math.round(
      filteredBranches.reduce((sum, b) => sum + b.salaryPayroll, 0) * factor,
    )
    const totalBills = Math.round(
      filteredBranches.reduce((sum, b) => sum + b.billsCount, 0) * factor,
    )
    const totalLowStock = filteredBranches.reduce((sum, b) => sum + b.lowStockItems, 0)
    const totalStaff = filteredBranches.reduce((sum, b) => sum + b.staffCount, 0)

    return {
      sales: totalSales,
      bills: totalBills,
      stock: totalStock,
      lowStock: totalLowStock,
      collected: totalCollected,
      salary: totalSalary,
      staffPayroll: totalStaff,
    }
  }, [branches.length, factor, filteredBranches, selectedBranchId, selectedMonth])

  const maxBarValue = useMemo(() => {
    const vals = filteredBranches.flatMap((b) => [b.sales * factor, b.collectedAmount * factor])
    return Math.max(...vals, 1)
  }, [filteredBranches, factor])

  const donutSegments = useMemo(() => {
    const colors = ['#0f5c4d', '#c27d1a', '#2a8572', '#6ba597', '#d9a04b']
    const total = filteredBranches.reduce((sum, b) => sum + b.stockValue, 0) || 1
    const radius = 52
    const circumference = 2 * Math.PI * radius

    return filteredBranches.reduce(
      (acc, branch, idx) => {
        const pct = Math.round((branch.stockValue / total) * 100)
        const dashLength = (branch.stockValue / total) * circumference
        const segment = {
          id: branch.id,
          label: branch.shortName,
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
  }, [filteredBranches])

  return (
    <section>
      <div className="page-header">
        <div>
          <h1 className="page-title">Admin overview</h1>
        </div>

        <div className="header-actions">
          <select
            aria-label="Filter by branch"
            className="select-pill"
            value={selectedBranchId}
            onChange={(e) => setSelectedBranchId(e.target.value)}
          >
            <option value="all">All Branches</option>
            {branches.map((branch) => (
              <option key={branch.id} value={branch.id}>
                {branch.name}
              </option>
            ))}
          </select>

          <input
            aria-label="Filter by month"
            type="month"
            className="select-pill"
            value={selectedMonth}
            onChange={(e) => setSelectedMonth(e.target.value || CURRENT_MONTH)}
          />
        </div>
      </div>

      {/* KPI Row */}
      <div className="kpi-grid-4">
        <div className="card">
          <div className="kpi-card-label">Branch-wise sales</div>
          <div className="kpi-card-value tabular-nums">{formatINR(kpis.sales)}</div>
          <div className="kpi-card-meta">
            <span className="kpi-delta-positive">+12.8% vs last month</span>
            <span>{kpis.bills} Bills</span>
          </div>
        </div>

        <div className="card">
          <div className="kpi-card-label">Branch-wise stock</div>
          <div className="kpi-card-value tabular-nums">{formatINR(kpis.stock)}</div>
          <div className="kpi-card-meta">
            <span>{kpis.lowStock} Low Stock Items</span>
          </div>
        </div>

        <div className="card">
          <div className="kpi-card-label">Amount collected</div>
          <div className="kpi-card-value tabular-nums">{formatINR(kpis.collected)}</div>
          <div className="kpi-card-meta">
            <span>Cash + UPI Collected</span>
          </div>
        </div>

        <div className="card">
          <div className="kpi-card-label">Salary payroll</div>
          <div className="kpi-card-value tabular-nums">{formatINR(kpis.salary)}</div>
          <div className="kpi-card-meta">
            <span>{kpis.staffPayroll} Staff Payroll</span>
          </div>
        </div>
      </div>

      {/* Charts Row */}
      <div className="grid-2" style={{ marginBottom: 16 }}>
        <div className="card">
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, marginBottom: 12, flexWrap: 'wrap' }}>
            <h2 className="card-title" style={{ margin: 0 }}>Branch sales &amp; collected</h2>
            <div style={{ display: 'flex', alignItems: 'center', gap: 14, fontSize: 12, color: 'var(--text-secondary)' }}>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                <span style={{ width: 9, height: 9, borderRadius: 2, background: 'var(--chart-1)', display: 'inline-block' }} />
                Sales
              </span>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                <span style={{ width: 9, height: 9, borderRadius: 2, background: 'var(--chart-2)', display: 'inline-block' }} />
                Collected
              </span>
            </div>
          </div>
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
            {filteredBranches.map((branch) => {
              const salesHeight = Math.max(18, Math.round(((branch.sales * factor) / maxBarValue) * 118))
              const amtHeight = Math.max(
                14,
                Math.round(((branch.collectedAmount * factor) / maxBarValue) * 118),
              )

              return (
                <div
                  key={branch.id}
                  style={{
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    flex: 1,
                    gap: 6,
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'flex-end', gap: 5, height: 122 }}>
                    <div
                      title={`Sales: ${formatINR(Math.round(branch.sales * factor))}`}
                      style={{
                        width: 18,
                        height: salesHeight,
                        backgroundColor: 'var(--chart-1)',
                        borderRadius: '2px 2px 0 0',
                        transition: 'height 0.25s ease',
                      }}
                    />
                    <div
                      title={`Collected: ${formatINR(Math.round(branch.collectedAmount * factor))}`}
                      style={{
                        width: 18,
                        height: amtHeight,
                        backgroundColor: 'var(--chart-2)',
                        borderRadius: '2px 2px 0 0',
                        transition: 'height 0.25s ease',
                      }}
                    />
                  </div>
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
            {filteredBranches.map((branch) => (
              <span key={branch.id} style={{ textAlign: 'center', flex: 1 }}>
                {branch.shortName}
              </span>
            ))}
          </div>
        </div>

        <div className="card">
          <h2 className="card-title">Stock split by branch</h2>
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
            <svg width="144" height="144" viewBox="0 0 144 144" aria-label="Stock and salary split">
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

            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {donutSegments.map((seg) => (
                <div
                  key={seg.id}
                  style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13 }}
                >
                  <span
                    style={{
                      width: 10,
                      height: 10,
                      borderRadius: 2,
                      backgroundColor: seg.color,
                      display: 'inline-block',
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

      {/* Overview Table */}
      <div className="card">
        <h2 className="card-title">Branch overview</h2>
        <div className="data-table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Branch Name</th>
                <th>Sales (₹)</th>
                <th>Stock Value (₹)</th>
                <th>Collected Amount (₹)</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {filteredBranches.map((branch) => (
                <tr key={branch.id}>
                  <td style={{ fontWeight: 600 }}>{branch.name}</td>
                  <td className="tabular-nums">{formatINR(Math.round(branch.sales * factor))}</td>
                  <td className="tabular-nums">{formatINR(branch.stockValue)}</td>
                  <td className="tabular-nums">
                    {formatINR(Math.round(branch.collectedAmount * factor))}
                  </td>
                  <td>
                    <span
                      className={`badge ${
                        branch.status === 'Active' ? 'badge-green' : 'badge-amber'
                      }`}
                    >
                      {branch.status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  )
}
