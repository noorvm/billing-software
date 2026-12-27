import { NavLink } from 'react-router-dom'
import { DocumentIcon, ReceiptIcon, ReturnIcon, ShoppingCartIcon } from '../Icons'

const BILLING_TABS = [
  { to: '/billing/new-bill', label: 'New Bill / POS', Icon: ShoppingCartIcon },
  { to: '/billing/invoices', label: 'Sales Invoices', Icon: ReceiptIcon },
  { to: '/billing/returns', label: 'Sales Return', Icon: ReturnIcon },
  { to: '/billing/quotations', label: 'Quotations', Icon: DocumentIcon },
]

export default function BillingTabs() {
  return (
    <nav className="tabs-bar bl-tabs" aria-label="Billing sections">
      {BILLING_TABS.map(({ to, label, Icon }) => (
        <NavLink
          key={to}
          to={to}
          className={({ isActive }) => `tab-btn bl-tab-link ${isActive ? 'active' : ''}`}
        >
          <Icon size={15} />
          <span>{label}</span>
        </NavLink>
      ))}
    </nav>
  )
}
