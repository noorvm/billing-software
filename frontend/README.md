# Billing Admin Portal (React + Vite)

Admin dashboard and multi-branch POS billing management web application.

## Getting Started

```bash
npm install
npm run dev
```

## Structure

- `src/App.jsx` — Application routing only
- `src/components/` — Individual page sections and layout components:
  - `Layout.jsx` & `Sidebar.jsx`
  - `DashboardOverview.jsx`
  - `BranchManagement.jsx`
  - `UserCreation.jsx`
  - `ApprovalInbox.jsx`
  - `SalaryStatement.jsx`
  - `CompanySettings.jsx`
  - `Icons.jsx`
- `src/context/BillingContext.jsx` — Shared reactive state across sections
- `src/data/mockData.js` — Initial seed data for branches, users, approvals, salary, and settings
