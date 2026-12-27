import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import CompanySettings from './components/CompanySettings'
import Customers from './components/Customers'
import DashboardOverview from './components/DashboardOverview'
import Inventory from './components/Inventory'
import Layout from './components/Layout'
import Reports from './components/Reports'
import NewBill from './components/billing/NewBill'
import Quotations from './components/billing/Quotations'
import SalesInvoices from './components/billing/SalesInvoices'
import SalesReturns from './components/billing/SalesReturns'

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<Layout />}>
          <Route index element={<Navigate to="/dashboard" replace />} />
          <Route path="/dashboard" element={<DashboardOverview />} />
          <Route path="/billing" element={<Navigate to="/billing/new-bill" replace />} />
          <Route path="/billing/new-bill" element={<NewBill />} />
          <Route path="/billing/invoices" element={<SalesInvoices />} />
          <Route path="/billing/returns" element={<SalesReturns />} />
          <Route path="/billing/quotations" element={<Quotations />} />
          <Route path="/inventory" element={<Inventory />} />
          <Route path="/customers" element={<Customers />} />
          <Route path="/reports" element={<Reports />} />
          <Route path="/settings" element={<CompanySettings />} />
          <Route path="*" element={<Navigate to="/dashboard" replace />} />
        </Route>
      </Routes>
    </BrowserRouter>
  )
}
