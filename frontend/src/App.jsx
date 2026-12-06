import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import ApprovalInbox from './components/ApprovalInbox'
import Attendance from './components/Attendance'
import BranchManagement from './components/BranchManagement'
import CompanySettings from './components/CompanySettings'
import DashboardOverview from './components/DashboardOverview'
import Layout from './components/Layout'
import LoginLogs from './components/LoginLogs'
import Messages from './components/Messages'
import Reports from './components/Reports'
import SalaryStatement from './components/SalaryStatement'
import UserCreation from './components/UserCreation'

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<Layout />}>
          <Route index element={<Navigate to="/dashboard" replace />} />
          <Route path="/dashboard" element={<DashboardOverview />} />
          <Route path="/branches" element={<BranchManagement />} />
          <Route path="/users" element={<UserCreation />} />
          <Route path="/attendance" element={<Attendance />} />
          <Route path="/approvals" element={<ApprovalInbox />} />
          <Route path="/messages" element={<Messages />} />
          <Route path="/salary" element={<SalaryStatement />} />
          <Route path="/reports" element={<Reports />} />
          <Route path="/settings" element={<CompanySettings />} />
          <Route path="/logs" element={<LoginLogs />} />
          <Route path="*" element={<Navigate to="/dashboard" replace />} />
        </Route>
      </Routes>
    </BrowserRouter>
  )
}
