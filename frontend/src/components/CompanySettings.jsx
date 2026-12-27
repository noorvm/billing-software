import { useRef, useState } from 'react'
import { useBilling } from '../context/useBilling'
import { UploadCloudIcon } from './Icons'

export default function CompanySettings() {
  const {
    settings,
    products,
    customers,
    salesBills,
    productReturns,
    quotations,
    updateSettings,
  } = useBilling()
  const fileInputRef = useRef(null)

  const [form, setForm] = useState({
    companyName: settings.companyName,
    ownerName: settings.ownerName,
    registeredAddress: settings.registeredAddress,
    contactEmail: settings.contactEmail,
    contactPhone: settings.contactPhone || '',
    gstNumber: settings.gstNumber || '',
    storeUpiId: settings.storeUpiId || '',
    invoicePrefix: settings.invoicePrefix || 'INV-2026-',
    invoiceFooter: settings.invoiceFooter || '',
    twoFactorEnabled: settings.twoFactorEnabled,
    logoPreviewUrl: settings.logoPreviewUrl,
  })
  const [notice, setNotice] = useState('')
  const [updateStatus, setUpdateStatus] = useState('')

  const handleSave = (e) => {
    e.preventDefault()
    updateSettings(form)
    setNotice('Store profile, invoice defaults, and security settings saved.')
  }

  const handleLogoChange = (e) => {
    const file = e.target.files?.[0]
    if (!file) return
    const previewUrl = URL.createObjectURL(file)
    setForm((f) => ({ ...f, logoPreviewUrl: previewUrl }))
    setNotice(`Selected logo file: ${file.name}`)
  }

  const handleManualBackup = () => {
    const payload = {
      exportedAt: new Date().toISOString(),
      store: form.companyName,
      owner: form.ownerName,
      products,
      customers,
      salesBills,
      productReturns,
      quotations,
      settings: form,
    }
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = 'pos-store-backup.json'
    link.click()
    URL.revokeObjectURL(url)
    setNotice('Full store backup downloaded (pos-store-backup.json).')
  }

  const handleToggleAutoBackup = () => {
    const next =
      settings.autoBackupSchedule === 'Daily at 02:00 AM'
        ? 'Weekly on Sunday 03:00 AM'
        : 'Daily at 02:00 AM'
    updateSettings({ autoBackupSchedule: next })
    setNotice(`Auto-backup schedule set to ${next}.`)
  }

  const handleCheckUpdates = () => {
    setUpdateStatus(`Up to date (v${settings.version})`)
  }

  return (
    <section>
      <div className="page-header">
        <div>
          <div className="page-kicker">STORE /</div>
          <h1 className="page-title">Store &amp; Billing Settings</h1>
        </div>
      </div>

      {notice && (
        <div className="notice-banner">
          <span>{notice}</span>
          <button
            type="button"
            className="btn btn-outline"
            style={{ padding: '2px 8px', fontSize: 12 }}
            onClick={() => setNotice('')}
          >
            Dismiss
          </button>
        </div>
      )}

      <div className="grid-settings">
        {/* Store & Invoice Profile */}
        <form className="card" onSubmit={handleSave}>
          <h2 className="card-title" style={{ fontSize: 15 }}>
            Store Profile &amp; Invoice Defaults
          </h2>

          <div className="grid-2">
            <div className="form-group">
              <label className="form-label" htmlFor="company-name">
                Store / Business Name
              </label>
              <input
                id="company-name"
                type="text"
                className="form-input"
                value={form.companyName}
                onChange={(e) => setForm((f) => ({ ...f, companyName: e.target.value }))}
              />
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="owner-name">
                Owner Name
              </label>
              <input
                id="owner-name"
                type="text"
                className="form-input"
                value={form.ownerName}
                onChange={(e) => setForm((f) => ({ ...f, ownerName: e.target.value }))}
              />
            </div>
          </div>

          <div className="form-group">
            <span className="form-label">Store Logo</span>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              style={{ display: 'none' }}
              onChange={handleLogoChange}
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              style={{
                border: '1.5px dashed var(--border-strong)',
                background: 'var(--surface-sunken)',
                borderRadius: 8,
                padding: '20px 16px',
                cursor: 'pointer',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 6,
                color: 'var(--text-muted)',
              }}
            >
              {form.logoPreviewUrl ? (
                <img
                  src={form.logoPreviewUrl}
                  alt="Store logo preview"
                  style={{ maxHeight: 54, objectFit: 'contain', borderRadius: 4 }}
                />
              ) : (
                <>
                  <UploadCloudIcon size={24} />
                  <span style={{ fontSize: 12.5, fontWeight: 500 }}>Upload Store Logo</span>
                </>
              )}
            </button>
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="company-address">
              Store Address
            </label>
            <input
              id="company-address"
              type="text"
              className="form-input"
              value={form.registeredAddress}
              onChange={(e) => setForm((f) => ({ ...f, registeredAddress: e.target.value }))}
            />
          </div>

          <div className="grid-2">
            <div className="form-group">
              <label className="form-label" htmlFor="company-email">
                Contact Email
              </label>
              <input
                id="company-email"
                type="email"
                className="form-input"
                value={form.contactEmail}
                onChange={(e) => setForm((f) => ({ ...f, contactEmail: e.target.value }))}
              />
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="company-phone">
                Contact Phone
              </label>
              <input
                id="company-phone"
                type="text"
                className="form-input"
                value={form.contactPhone}
                onChange={(e) => setForm((f) => ({ ...f, contactPhone: e.target.value }))}
              />
            </div>
          </div>

          <div className="grid-2">
            <div className="form-group">
              <label className="form-label" htmlFor="store-gstin">
                Store GSTIN
              </label>
              <input
                id="store-gstin"
                type="text"
                className="form-input"
                value={form.gstNumber}
                onChange={(e) =>
                  setForm((f) => ({ ...f, gstNumber: e.target.value.toUpperCase() }))
                }
              />
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="store-upi">
                UPI ID (printed on invoices)
              </label>
              <input
                id="store-upi"
                type="text"
                className="form-input"
                value={form.storeUpiId}
                onChange={(e) => setForm((f) => ({ ...f, storeUpiId: e.target.value }))}
              />
            </div>
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="invoice-prefix">
              Invoice Number Prefix
            </label>
            <input
              id="invoice-prefix"
              type="text"
              className="form-input"
              value={form.invoicePrefix}
              onChange={(e) => setForm((f) => ({ ...f, invoicePrefix: e.target.value }))}
            />
          </div>

          <div className="form-group" style={{ marginBottom: 16 }}>
            <label className="form-label" htmlFor="invoice-footer">
              Invoice Footer Note
            </label>
            <input
              id="invoice-footer"
              type="text"
              className="form-input"
              value={form.invoiceFooter}
              onChange={(e) => setForm((f) => ({ ...f, invoiceFooter: e.target.value }))}
            />
          </div>

          <button type="submit" className="btn btn-primary btn-full">
            Save Store Settings
          </button>
        </form>

        {/* Right Column */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div className="card">
            <h2 className="card-title" style={{ fontSize: 15 }}>
              Backup &amp; Security
            </h2>

            <div style={{ fontSize: 12.5, color: 'var(--text-secondary)', marginBottom: 12 }}>
              Exports {products.length} products, {customers.length} customers,{' '}
              {salesBills.length} invoices, {productReturns.length} returns, and{' '}
              {quotations.length} quotations.
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginBottom: 14 }}>
              <button
                type="button"
                className="btn btn-outline btn-full"
                onClick={handleManualBackup}
              >
                Download Store Backup (JSON)
              </button>
              <button
                type="button"
                className="btn btn-outline btn-full"
                onClick={handleToggleAutoBackup}
              >
                Auto-Backup: {settings.autoBackupSchedule}
              </button>
            </div>

            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 12,
                paddingTop: 6,
              }}
            >
              <span style={{ fontSize: 13.5, fontWeight: 600 }}>
                Two-Factor Authentication
              </span>
              <label className="toggle-switch" aria-label="Toggle two-factor authentication">
                <input
                  type="checkbox"
                  checked={form.twoFactorEnabled}
                  onChange={(e) => {
                    const checked = e.target.checked
                    setForm((f) => ({ ...f, twoFactorEnabled: checked }))
                    updateSettings({ twoFactorEnabled: checked })
                  }}
                />
                <span className="toggle-slider" />
              </label>
            </div>
          </div>

          <div className="card">
            <h2 className="card-title" style={{ fontSize: 15 }}>
              System Info
            </h2>

            <div style={{ fontSize: 13.5, color: 'var(--text-secondary)', marginBottom: 10 }}>
              Mode: <strong>Single-Owner POS</strong>
              <br />
              Version: <strong>v{settings.version}</strong>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
              <span style={{ fontSize: 13, color: 'var(--text-secondary)' }}>Check for updates</span>
              <button
                type="button"
                className="btn btn-outline"
                style={{ padding: '4px 12px', fontSize: 12.5 }}
                onClick={handleCheckUpdates}
              >
                Check
              </button>
            </div>

            {updateStatus && (
              <div style={{ marginTop: 10, fontSize: 12.5, color: 'var(--green-text)', fontWeight: 600 }}>
                {updateStatus}
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  )
}
