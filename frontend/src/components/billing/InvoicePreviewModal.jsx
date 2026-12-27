import { formatINR } from '../../data/mockData'
import { CloseIcon, DownloadIcon, PrinterIcon } from '../Icons'
import { downloadInvoiceTxt, getPaidAmount, round2 } from './billingUtils'

export default function InvoicePreviewModal({
  bill,
  settings,
  onClose,
  primaryActionLabel = 'Close',
  onPrimaryAction,
}) {
  if (!bill) return null

  const paid = getPaidAmount(bill)
  const due = Math.max(0, round2(Number(bill.totalAmount || 0) - paid))
  const billNo = bill.billNo || bill.id
  const customerName = bill.customer || bill.customerName || 'Walk-in Customer'
  const statusBadge =
    bill.status === 'Paid'
      ? 'badge-green'
      : bill.status === 'Partial'
        ? 'badge-amber'
        : 'badge-red'

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-card bl-modal-wide" onClick={(e) => e.stopPropagation()}>
        <div className="bl-modal-head">
          <div>
            <h3 className="bl-modal-title">
              {bill.billType === 'Retail' ? 'Retail Bill' : 'Tax Invoice'} — {billNo}
            </h3>
            <div className="bl-cell-sub">{bill.date}</div>
          </div>
          <button
            type="button"
            className="bl-icon-btn"
            onClick={onClose}
            aria-label="Close invoice preview"
          >
            <CloseIcon size={16} />
          </button>
        </div>

        <div className="bl-modal-body">
          <div className="bl-invoice-doc bl-printable-area">
            <div className="bl-invoice-head">
              <div>
                <div className="bl-invoice-brand">{settings.companyName || 'POS Billing Inc'}</div>
                <div style={{ fontSize: 12, color: 'var(--text-secondary)', maxWidth: 340 }}>
                  {settings.registeredAddress}
                </div>
                {settings.gstNumber && (
                  <div style={{ fontSize: 12, fontWeight: 600, marginTop: 3 }}>
                    GSTIN: {settings.gstNumber}
                  </div>
                )}
              </div>
              <div style={{ textAlign: 'right' }}>
                <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--text-muted)' }}>
                  {bill.billType === 'Retail' ? 'RETAIL BILL' : 'TAX INVOICE'}
                </div>
                <div style={{ fontFamily: 'var(--font-display)', fontSize: 17, fontWeight: 700 }}>
                  {billNo}
                </div>
                <div style={{ fontSize: 12, color: 'var(--text-secondary)', marginTop: 2 }}>
                  Date: {bill.date}
                </div>
                <div style={{ marginTop: 6 }}>
                  <span className={`badge ${statusBadge}`}>{bill.status}</span>
                </div>
              </div>
            </div>

            <div className="bl-invoice-meta-grid">
              <div className="bl-invoice-meta-box">
                <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-muted)', marginBottom: 4 }}>
                  BILL TO
                </div>
                <div style={{ fontWeight: 700, fontSize: 13.5 }}>{customerName}</div>
                {bill.customerPhone && (
                  <div style={{ color: 'var(--text-secondary)' }}>{bill.customerPhone}</div>
                )}
                {bill.customerGstin && (
                  <div style={{ fontWeight: 600, marginTop: 2 }}>GSTIN: {bill.customerGstin}</div>
                )}
                {bill.deliveryRequired && bill.deliveryAddress && (
                  <div style={{ marginTop: 4, color: 'var(--text-secondary)' }}>
                    <strong>Delivery:</strong> {bill.deliveryAddress}
                    {bill.deliveryPhone ? ` (${bill.deliveryPhone})` : ''}
                  </div>
                )}
              </div>

              <div className="bl-invoice-meta-box">
                <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-muted)', marginBottom: 4 }}>
                  PAYMENT DETAILS
                </div>
                <div>
                  <strong>Payment Mode:</strong> {bill.paymentMode}
                </div>
                <div>
                  <strong>Supply Type:</strong>{' '}
                  {bill.billType === 'Retail'
                    ? 'Non-GST Retail'
                    : bill.taxMode === 'INTER'
                      ? 'Inter-state (IGST)'
                      : 'Intra-state (CGST + SGST)'}
                </div>
              </div>
            </div>

            <div className="data-table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Item</th>
                    <th>HSN</th>
                    <th className="bl-num">Qty</th>
                    <th className="bl-num">Rate</th>
                    <th className="bl-num">Disc %</th>
                    <th className="bl-num">GST %</th>
                    <th className="bl-num">Total</th>
                  </tr>
                </thead>
                <tbody>
                  {Array.isArray(bill.items) && bill.items.length > 0 ? (
                    bill.items.map((it, idx) => (
                      <tr key={`${it.productId || it.name}-${idx}`}>
                        <td style={{ fontWeight: 600 }}>{it.name}</td>
                        <td style={{ color: 'var(--text-muted)' }}>{it.hsnCode || '—'}</td>
                        <td className="bl-num">
                          {it.qty} {it.unit || 'Pcs'}
                        </td>
                        <td className="bl-num">{formatINR(it.rate)}</td>
                        <td className="bl-num">{it.discountPct || 0}%</td>
                        <td className="bl-num">{it.effGstPct ?? it.gstPct ?? 0}%</td>
                        <td className="bl-num" style={{ fontWeight: 700 }}>
                          {formatINR(it.totalAmount)}
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan={6} style={{ fontWeight: 600 }}>
                        {bill.productSummary || 'Consolidated invoice items'}
                      </td>
                      <td className="bl-num" style={{ fontWeight: 700 }}>
                        {formatINR(bill.totalAmount)}
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            <div className="bl-invoice-totals">
              {Number(bill.discountAmount || 0) > 0 && (
                <div className="bl-sum-row">
                  <span>Discount</span>
                  <strong>- {formatINR(bill.discountAmount)}</strong>
                </div>
              )}
              <div className="bl-sum-row">
                <span>Taxable Subtotal</span>
                <strong>{formatINR(bill.subtotal ?? bill.totalAmount)}</strong>
              </div>
              {Number(bill.igstAmount || 0) > 0 ? (
                <div className="bl-sum-row">
                  <span>IGST</span>
                  <strong>{formatINR(bill.igstAmount)}</strong>
                </div>
              ) : (
                Number(bill.gstAmount || 0) > 0 && (
                  <>
                    <div className="bl-sum-row">
                      <span>CGST</span>
                      <strong>{formatINR(bill.cgstAmount || 0)}</strong>
                    </div>
                    <div className="bl-sum-row">
                      <span>SGST</span>
                      <strong>{formatINR(bill.sgstAmount || 0)}</strong>
                    </div>
                  </>
                )
              )}
              <div className="bl-sum-row bl-sum-total">
                <span>Grand Total</span>
                <strong>{formatINR(bill.totalAmount)}</strong>
              </div>
              <div className="bl-sum-row">
                <span>Amount Paid</span>
                <strong>{formatINR(paid)}</strong>
              </div>
              {due > 0 && (
                <div className="bl-sum-row bl-sum-due">
                  <span>Balance Due</span>
                  <span>{formatINR(due)}</span>
                </div>
              )}
            </div>

            <div className="bl-invoice-footer">
              <span>{settings.invoiceFooter || 'Thank you for your business.'}</span>
              {settings.storeUpiId && <span>UPI: {settings.storeUpiId}</span>}
            </div>
          </div>
        </div>

        <div className="bl-modal-foot">
          <button
            type="button"
            className="btn btn-outline"
            onClick={() => downloadInvoiceTxt(bill, settings)}
          >
            <DownloadIcon size={15} />
            <span>Download</span>
          </button>
          <button type="button" className="btn btn-outline" onClick={() => window.print()}>
            <PrinterIcon size={15} />
            <span>Print</span>
          </button>
          <button
            type="button"
            className="btn btn-primary"
            onClick={onPrimaryAction || onClose}
          >
            {primaryActionLabel}
          </button>
        </div>
      </div>
    </div>
  )
}
