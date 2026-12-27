export function round2(n) {
  return Number((Number(n) || 0).toFixed(2))
}

export function getPaidAmount(bill) {
  const total = Number(bill?.totalAmount || 0)
  if (bill?.paidAmount !== undefined && bill?.paidAmount !== null) {
    return Number(bill.paidAmount)
  }
  return String(bill?.status).toLowerCase() === 'paid' ? total : 0
}

export function computeBillSummary(cart, billType = 'GST', taxMode = 'INTRA') {
  let grossAmount = 0
  let discountAmount = 0
  let subtotal = 0
  let gstAmount = 0

  const computedItems = cart.map((it) => {
    const qty = Number(it.qty || 0)
    const rate = Number(it.rate || 0)
    const discPct = Number(it.discountPct || 0)
    const gross = round2(qty * rate)
    const disc = round2((gross * discPct) / 100)
    const taxable = round2(gross - disc)
    const effGstPct = billType === 'GST' ? Number(it.gstPct || 0) : 0
    const tax = round2((taxable * effGstPct) / 100)
    const total = round2(taxable + tax)

    grossAmount += gross
    discountAmount += disc
    subtotal += taxable
    gstAmount += tax

    return {
      ...it,
      grossAmount: gross,
      discountAmount: disc,
      taxableAmount: taxable,
      effGstPct,
      taxAmount: tax,
      totalAmount: total,
    }
  })

  grossAmount = round2(grossAmount)
  discountAmount = round2(discountAmount)
  subtotal = round2(subtotal)
  gstAmount = round2(gstAmount)

  const cgstAmount = billType === 'GST' && taxMode === 'INTRA' ? round2(gstAmount / 2) : 0
  const sgstAmount = billType === 'GST' && taxMode === 'INTRA' ? round2(gstAmount - cgstAmount) : 0
  const igstAmount = billType === 'GST' && taxMode === 'INTER' ? gstAmount : 0
  const totalAmount = round2(subtotal + gstAmount)

  return {
    computedItems,
    grossAmount,
    discountAmount,
    subtotal,
    cgstAmount,
    sgstAmount,
    igstAmount,
    gstAmount,
    totalAmount,
  }
}

export function downloadTextFile(filename, lines) {
  const blob = new Blob([lines.filter(Boolean).join('\n')], {
    type: 'text/plain;charset=utf-8',
  })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  a.click()
  URL.revokeObjectURL(url)
}

export function downloadInvoiceTxt(bill, settings) {
  const paid = getPaidAmount(bill)
  const due = Math.max(0, round2(Number(bill.totalAmount || 0) - paid))
  const billId = bill.billNo || bill.id
  const lines = [
    settings.companyName || 'POS Billing Inc',
    settings.registeredAddress || '',
    settings.gstNumber ? `GSTIN: ${settings.gstNumber}` : '',
    '--------------------------------------------------',
    `INVOICE: ${billId}`,
    `DATE: ${bill.date}`,
    `TYPE: ${bill.billType || 'GST'}     PAYMENT: ${bill.paymentMode || '-'}`,
    `CUSTOMER: ${bill.customer || bill.customerName || 'Walk-in Customer'}`,
    bill.customerPhone ? `PHONE: ${bill.customerPhone}` : '',
    bill.customerGstin ? `GSTIN: ${bill.customerGstin}` : '',
    bill.deliveryRequired && bill.deliveryAddress ? `DELIVERY TO: ${bill.deliveryAddress}` : '',
    `STATUS: ${bill.status}`,
    '--------------------------------------------------',
    ...(Array.isArray(bill.items) && bill.items.length > 0
      ? bill.items.map(
          (it) =>
            `${it.name} | ${it.qty} ${it.unit || 'Pcs'} x Rs.${Number(it.rate).toFixed(2)} | Disc ${it.discountPct || 0}% | GST ${it.effGstPct ?? it.gstPct ?? 0}% = Rs.${Number(it.totalAmount).toFixed(2)}`,
        )
      : [bill.productSummary || 'Consolidated invoice line']),
    '--------------------------------------------------',
    `Taxable Subtotal: Rs.${Number(bill.subtotal ?? bill.totalAmount ?? 0).toFixed(2)}`,
    Number(bill.discountAmount || 0) > 0
      ? `Discount: -Rs.${Number(bill.discountAmount).toFixed(2)}`
      : '',
    Number(bill.igstAmount || 0) > 0
      ? `IGST: Rs.${Number(bill.igstAmount).toFixed(2)}`
      : Number(bill.gstAmount || 0) > 0
        ? `CGST: Rs.${Number(bill.cgstAmount || 0).toFixed(2)} | SGST: Rs.${Number(bill.sgstAmount || 0).toFixed(2)}`
        : '',
    `Grand Total: Rs.${Number(bill.totalAmount || 0).toFixed(2)}`,
    `Paid: Rs.${paid.toFixed(2)}   Balance Due: Rs.${due.toFixed(2)}`,
    settings.invoiceFooter ? `\n${settings.invoiceFooter}` : '',
  ]
  downloadTextFile(`${billId}.txt`, lines)
}

export function downloadReturnTxt(ret, settings) {
  const lines = [
    settings.companyName || 'POS Billing Inc',
    settings.registeredAddress || '',
    settings.gstNumber ? `GSTIN: ${settings.gstNumber}` : '',
    '--------------------------------------------------',
    `SALES RETURN / CREDIT NOTE: ${ret.returnId}`,
    `REF INVOICE: ${ret.billNo || '-'}     DATE: ${ret.date}`,
    `CUSTOMER: ${ret.customerName || 'Walk-in Customer'}`,
    ret.customerGstin ? `GSTIN: ${ret.customerGstin}` : '',
    `REASON: ${ret.reason}     MODE: ${ret.refundMode || '-'}`,
    `STATUS: ${ret.status}     RESTOCK: ${ret.restock ? 'Yes' : 'No'}`,
    '--------------------------------------------------',
    ...(Array.isArray(ret.items) && ret.items.length > 0
      ? ret.items.map(
          (it) =>
            `${it.name} | ${it.qty} ${it.unit || 'Pcs'} x Rs.${Number(it.rate).toFixed(2)} | GST ${it.gstPct || 0}% = Rs.${Number(it.totalAmount).toFixed(2)}`,
        )
      : [`${ret.productName} | Qty ${ret.qty}`]),
    '--------------------------------------------------',
    `Subtotal: Rs.${Number(ret.subtotal ?? ret.refundAmount ?? 0).toFixed(2)}`,
    `GST: Rs.${Number(ret.gstAmount || 0).toFixed(2)}`,
    `Refund / Credit Total: Rs.${Number(ret.refundAmount || 0).toFixed(2)}`,
    ret.notes ? `Notes: ${ret.notes}` : '',
  ]
  downloadTextFile(`${ret.returnId}.txt`, lines)
}

export function downloadQuotationTxt(quote, settings) {
  const lines = [
    settings.companyName || 'POS Billing Inc',
    settings.registeredAddress || '',
    settings.gstNumber ? `GSTIN: ${settings.gstNumber}` : '',
    '--------------------------------------------------',
    `QUOTATION / ESTIMATE: ${quote.id}`,
    `DATE: ${quote.date}     VALID UNTIL: ${quote.validUntil}`,
    `CUSTOMER: ${quote.customerName}`,
    quote.customerPhone ? `PHONE: ${quote.customerPhone}` : '',
    quote.customerGstin ? `GSTIN: ${quote.customerGstin}` : '',
    `STATUS: ${quote.status}`,
    '--------------------------------------------------',
    ...(quote.items || []).map((it) => {
      const taxable = it.qty * it.rate * (1 - (it.discountPct || 0) / 100)
      const total = taxable * (1 + (it.gstPct || 0) / 100)
      return `${it.name} | ${it.qty} ${it.unit || 'Pcs'} x Rs.${Number(it.rate).toFixed(2)} | Disc ${it.discountPct || 0}% | GST ${it.gstPct || 0}% = Rs.${total.toFixed(2)}`
    }),
    '--------------------------------------------------',
    `Subtotal: Rs.${Number(quote.subtotal || 0).toFixed(2)}`,
    `GST: Rs.${Number(quote.gstAmount || 0).toFixed(2)}`,
    `Grand Total: Rs.${Number(quote.totalAmount || 0).toFixed(2)}`,
    quote.notes ? `Notes: ${quote.notes}` : '',
  ]
  downloadTextFile(`${quote.id}.txt`, lines)
}
