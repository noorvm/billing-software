import { useRef, useState } from 'react'
import { useBilling } from '../context/useBilling'
import { UploadCloudIcon } from './Icons'

export default function CompanySettings() {
  const { settings, branches, users, updateSettings } = useBilling()
  const fileInputRef = useRef(null)

  const [form, setForm] = useState({
    companyName: settings.companyName,
    registeredAddress: settings.registeredAddress,
    contactEmail: settings.contactEmail,
    twoFactorEnabled: settings.twoFactorEnabled,
    logoPreviewUrl: settings.logoPreviewUrl,
  })
  const [notice, setNotice] = useState('')
  const [updateStatus, setUpdateStatus] = useState('')

  const handleSave = (e) => {
    e.preventDefault()
    updateSettings(form)
    setNotice('Company profile & security settings saved.')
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
      company: form.companyName,
      branchesCount: branches.length,
      usersCount: users.length,
      branches,
      users,
    }
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = 'pos-billing-backup.json'
    link.click()
    URL.revokeObjectURL(url)
    setNotice('Manual backup downloaded (pos-billing-backup.json).')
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
          <div className="page-kicker">ADMIN /</div>
          <h1 className="page-title">Company &amp; System Settings</h1>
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
        {/* Company Profile */}
        <form className="card" onSubmit={handleSave}>
          <h2 className="card-title" style={{ fontSize: 15 }}>
            Company Profile
          </h2>

          <div className="form-group">
            <label className="form-label" htmlFor="company-name">
              Company Name
            </label>
            <input
              id="company-name"
              type="text"
              className="form-input"
              placeholder="e.g., POS Billing Inc"
              value={form.companyName}
              onChange={(e) => setForm((f) => ({ ...f, companyName: e.target.value }))}
            />
          </div>

          <div className="form-group">
            <span className="form-label">Logo Upload</span>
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
                padding: '22px 16px',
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
                  alt="Company logo preview"
                  style={{ maxHeight: 54, objectFit: 'contain', borderRadius: 4 }}
                />
              ) : (
                <>
                  <UploadCloudIcon size={24} />
                  <span style={{ fontSize: 12.5, fontWeight: 500 }}>Logo Upload</span>
                </>
              )}
            </button>
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="company-address">
              Registered Address
            </label>
            <input
              id="company-address"
              type="text"
              className="form-input"
              value={form.registeredAddress}
              onChange={(e) => setForm((f) => ({ ...f, registeredAddress: e.target.value }))}
            />
          </div>

          <div className="form-group" style={{ marginBottom: 16 }}>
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

          <button type="submit" className="btn btn-primary btn-full">
            Save Settings
          </button>
        </form>

        {/* Right Column */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div className="card">
            <h2 className="card-title" style={{ fontSize: 15 }}>
              Backup &amp; Security
            </h2>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginBottom: 14 }}>
              <button
                type="button"
                className="btn btn-outline btn-full"
                onClick={handleManualBackup}
              >
                Manual Backup Download
              </button>
              <button
                type="button"
                className="btn btn-outline btn-full"
                onClick={handleToggleAutoBackup}
              >
                Configure Auto-Backup ({settings.autoBackupSchedule})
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
              System Updates
            </h2>

            <div style={{ fontSize: 13.5, color: 'var(--text-secondary)', marginBottom: 10 }}>
              Current Version: <strong>{settings.version}</strong>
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
