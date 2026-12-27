import { useState } from 'react'
import {
  initialCustomers,
  initialProductReturns,
  initialProductSales,
  initialProducts,
  initialQuotations,
  initialSalesBills,
  initialSettings,
} from '../data/mockData'
import { BillingContext } from './useBilling'

export function BillingProvider({ children }) {
  const [products, setProducts] = useState(initialProducts)
  const [customers, setCustomers] = useState(initialCustomers)
  const [salesBills, setSalesBills] = useState(initialSalesBills)
  const [productSales, setProductSales] = useState(initialProductSales)
  const [productReturns, setProductReturns] = useState(initialProductReturns)
  const [quotations, setQuotations] = useState(initialQuotations)
  const [settings, setSettings] = useState(initialSettings)

  const updateSettings = (patch) => {
    setSettings((prev) => ({ ...prev, ...patch }))
  }

  /* ----------------------------------------------------------------------
   * Inventory / Products
   * -------------------------------------------------------------------- */
  const addProduct = (payload) => {
    const cleanName = String(payload.name || '').trim()
    if (!cleanName) return { ok: false, error: 'Product name is required.' }
    const sku =
      String(payload.id || '').trim().toUpperCase() ||
      `PRD-${1007 + products.length}`
    if (products.some((p) => p.id.toLowerCase() === sku.toLowerCase())) {
      return { ok: false, error: `SKU "${sku}" already exists.` }
    }

    const newProduct = {
      id: sku,
      name: cleanName,
      category: String(payload.category || 'General').trim() || 'General',
      brand: String(payload.brand || 'Generic').trim() || 'Generic',
      modelNo: String(payload.modelNo || '').trim(),
      serialNo: String(payload.serialNo || `LOT-${Date.now().toString().slice(-6)}`).trim(),
      barcode: String(payload.barcode || '').trim(),
      unit: String(payload.unit || 'Pcs').trim() || 'Pcs',
      qty: Math.max(0, Number(payload.qty) || 0),
      lowStockThreshold: Math.max(0, Number(payload.lowStockThreshold) || 5),
      hsnCode: String(payload.hsnCode || '').trim(),
      gstPct: Math.max(0, Number(payload.gstPct) || 0),
      purchasedPrice: Math.max(0, Number(payload.purchasedPrice) || 0),
      sellPrice: Math.max(0, Number(payload.sellPrice) || 0),
      mrp: Math.max(0, Number(payload.mrp) || Number(payload.sellPrice) || 0),
    }

    setProducts((prev) => [newProduct, ...prev])
    return { ok: true, product: newProduct }
  }

  const updateProduct = (id, patch) => {
    setProducts((prev) =>
      prev.map((prod) => (prod.id === id ? { ...prod, ...patch } : prod)),
    )
  }

  const adjustProductStock = (id, mode, amount) => {
    const qtyVal = Number(amount)
    if (!Number.isFinite(qtyVal) || qtyVal < 0) return
    setProducts((prev) =>
      prev.map((prod) => {
        if (prod.id !== id) return prod
        if (mode === 'set') return { ...prod, qty: Math.max(0, Math.floor(qtyVal)) }
        if (mode === 'subtract') {
          return { ...prod, qty: Math.max(0, Number(prod.qty) - Math.floor(qtyVal)) }
        }
        return { ...prod, qty: Number(prod.qty) + Math.floor(qtyVal) }
      }),
    )
  }

  const deleteProduct = (id) => {
    setProducts((prev) => prev.filter((prod) => prod.id !== id))
  }

  /* ----------------------------------------------------------------------
   * Customers
   * -------------------------------------------------------------------- */
  const addCustomer = (payload) => {
    const cleanName = String(payload.name || '').trim()
    if (!cleanName) return { ok: false, error: 'Customer name is required.' }
    const newCustomer = {
      id: `cust-${Date.now()}`,
      name: cleanName,
      phone: String(payload.phone || '').trim(),
      email: String(payload.email || '').trim(),
      state: String(payload.state || 'Kerala').trim() || 'Kerala',
      address: String(payload.address || '').trim(),
      customerType: payload.customerType === 'B2B' ? 'B2B' : 'B2C',
      gstin: String(payload.gstin || '').trim().toUpperCase(),
      creditLimit: Math.max(0, Number(payload.creditLimit) || 0),
      outstanding: Math.max(0, Number(payload.outstanding) || 0),
    }
    setCustomers((prev) => [newCustomer, ...prev])
    return { ok: true, customer: newCustomer }
  }

  const updateCustomer = (id, patch) => {
    setCustomers((prev) =>
      prev.map((c) => (c.id === id ? { ...c, ...patch } : c)),
    )
  }

  const settleCustomerDue = (id, amount) => {
    const pay = Number(amount)
    if (!Number.isFinite(pay) || pay <= 0) return
    setCustomers((prev) =>
      prev.map((c) =>
        c.id === id
          ? { ...c, outstanding: Math.max(0, Number((c.outstanding - pay).toFixed(2))) }
          : c,
      ),
    )
  }

  const deleteCustomer = (id) => {
    setCustomers((prev) => prev.filter((c) => c.id !== id))
  }

  /* ----------------------------------------------------------------------
   * Billing, Invoices, Returns & Quotations
   * -------------------------------------------------------------------- */
  const createSalesBill = (payload) => {
    const today = payload.date || new Date().toISOString().slice(0, 10)
    const month = today.slice(0, 7)
    const numericSeq = 1045 + salesBills.length
    const billNo = `${settings.invoicePrefix || 'INV-2026-'}${numericSeq}`
    const items = Array.isArray(payload.items) ? payload.items : []
    const totalAmount = Number(Number(payload.totalAmount || 0).toFixed(2))
    const paidAmount = Math.min(
      totalAmount,
      Math.max(0, Number(Number(payload.paidAmount ?? totalAmount).toFixed(2))),
    )
    const status =
      paidAmount >= totalAmount - 0.01
        ? 'Paid'
        : paidAmount > 0.01
          ? 'Partial'
          : 'Unpaid'

    const productSummary =
      items.length > 0
        ? items.map((it) => `${it.name} (${it.qty}x)`).join(', ')
        : 'Custom bill'
    const itemsCount = items.reduce((sum, it) => sum + Number(it.qty || 0), 0)

    const newBill = {
      id: `bill-${Date.now()}`,
      billNo,
      date: today,
      month,
      billType: payload.billType || 'GST',
      taxMode: payload.taxMode || 'INTRA',
      customerId: payload.customerId || '',
      customer:
        String(payload.customerName || 'Walk-in Customer').trim() ||
        'Walk-in Customer',
      customerPhone: payload.customerPhone || '',
      customerGstin: payload.customerGstin || '',
      productSummary,
      itemsCount,
      paymentMode: payload.paymentMethod || 'Cash',
      subtotal: Number(Number(payload.subtotal || 0).toFixed(2)),
      discountAmount: Number(Number(payload.discountAmount || 0).toFixed(2)),
      cgstAmount: Number(Number(payload.cgstAmount || 0).toFixed(2)),
      sgstAmount: Number(Number(payload.sgstAmount || 0).toFixed(2)),
      igstAmount: Number(Number(payload.igstAmount || 0).toFixed(2)),
      gstAmount: Number(Number(payload.gstAmount || 0).toFixed(2)),
      totalAmount,
      paidAmount,
      deliveryRequired: Boolean(payload.deliveryRequired),
      deliveryAddress: payload.deliveryRequired
        ? String(payload.deliveryAddress || '').trim()
        : '',
      deliveryPhone: payload.deliveryRequired
        ? String(payload.deliveryPhone || payload.customerPhone || '').trim()
        : '',
      items,
      notes: payload.notes || '',
      status,
    }

    setSalesBills((prev) => [newBill, ...prev])

    if (items.length > 0) {
      setProducts((prev) =>
        prev.map((prod) => {
          const soldQty = items
            .filter((it) => it.productId === prod.id)
            .reduce((sum, it) => sum + Number(it.qty || 0), 0)
          if (!soldQty) return prod
          return { ...prod, qty: Math.max(0, Number(prod.qty) - soldQty) }
        }),
      )

      setProductSales((prev) => {
        const next = [...prev]
        items.forEach((it) => {
          const idx = next.findIndex(
            (row) => row.sku === it.productId && row.month === month,
          )
          const lineRev = Number((Number(it.qty || 0) * Number(it.rate || 0)).toFixed(2))
          if (idx !== -1) {
            next[idx] = {
              ...next[idx],
              unitsSold: next[idx].unitsSold + Number(it.qty || 0),
              revenue: Number((next[idx].revenue + lineRev).toFixed(2)),
            }
          } else {
            const matchedProd = products.find((p) => p.id === it.productId)
            next.unshift({
              id: `ps-${Date.now()}-${it.productId}`,
              sku: it.productId,
              productName: it.name,
              category: matchedProd?.category || 'General',
              month,
              unitsSold: Number(it.qty || 0),
              unitPrice: Number(it.rate || 0),
              revenue: lineRev,
            })
          }
        })
        return next
      })
    }

    const balanceDue = Math.max(0, Number((totalAmount - paidAmount).toFixed(2)))
    if (newBill.customerId && balanceDue > 0) {
      setCustomers((prev) =>
        prev.map((c) =>
          c.id === newBill.customerId
            ? { ...c, outstanding: Number((c.outstanding + balanceDue).toFixed(2)) }
            : c,
        ),
      )
    }

    if (payload.sourceQuotationId) {
      setQuotations((prev) =>
        prev.map((q) =>
          q.id === payload.sourceQuotationId
            ? { ...q, status: 'Converted', convertedInvoiceNo: billNo }
            : q,
        ),
      )
    }

    return newBill
  }

  const recordInvoicePayment = ({ invoiceId, amount, paymentMethod = 'UPI' }) => {
    const bill = salesBills.find((b) => b.id === invoiceId || b.billNo === invoiceId)
    const payAmt = Number(amount)
    if (!bill || !Number.isFinite(payAmt) || payAmt <= 0) return null

    const total = Number(bill.totalAmount || 0)
    const prevPaid = Number(
      bill.paidAmount ?? (String(bill.status).toLowerCase() === 'paid' ? total : 0),
    )
    const appliedAmt = Math.min(payAmt, Math.max(0, Number((total - prevPaid).toFixed(2))))
    const nextPaid = Math.min(total, Number((prevPaid + appliedAmt).toFixed(2)))
    const nextStatus = nextPaid >= total - 0.01 ? 'Paid' : 'Partial'

    setSalesBills((prev) =>
      prev.map((b) =>
        b.id === bill.id
          ? { ...b, paidAmount: nextPaid, status: nextStatus, paymentMode: paymentMethod }
          : b,
      ),
    )

    if (bill.customerId && appliedAmt > 0) {
      setCustomers((prev) =>
        prev.map((c) =>
          c.id === bill.customerId
            ? { ...c, outstanding: Math.max(0, Number((c.outstanding - appliedAmt).toFixed(2))) }
            : c,
        ),
      )
    }

    return { status: nextStatus, paidAmount: nextPaid, amount: appliedAmt }
  }

  const addSalesReturn = (payload) => {
    const today = payload.date || new Date().toISOString().slice(0, 10)
    const month = today.slice(0, 7)
    const returnId = `CN-2026-${String(304 + productReturns.length).padStart(4, '0')}`
    const items = Array.isArray(payload.items) ? payload.items : []
    const totalQty = items.reduce((sum, it) => sum + Number(it.qty || 0), 0)
    const productName =
      items.length > 0 ? items.map((it) => it.name).join(', ') : 'Returned Item'
    const totalAmount = Number(Number(payload.totalAmount || 0).toFixed(2))
    const status = payload.refundMode === 'Credit Note' ? 'Issued' : 'Refunded'

    const newReturn = {
      id: `ret-${Date.now()}`,
      returnId,
      billNo: payload.invoiceNo || '-',
      date: today,
      month,
      customerName:
        String(payload.customerName || 'Walk-in Customer').trim() ||
        'Walk-in Customer',
      customerGstin: payload.customerGstin || '',
      productName,
      qty: totalQty || 1,
      refundAmount: totalAmount,
      subtotal: Number(Number(payload.subtotal || 0).toFixed(2)),
      gstAmount: Number(Number(payload.gstAmount || 0).toFixed(2)),
      refundMode: payload.refundMode || 'Credit Note',
      restock: Boolean(payload.restock),
      reason: payload.reason || 'Defective / Damaged',
      notes: payload.notes || '',
      items,
      status,
    }

    setProductReturns((prev) => [newReturn, ...prev])

    if (newReturn.restock && items.length > 0) {
      setProducts((prev) =>
        prev.map((prod) => {
          const backQty = items
            .filter((it) => it.productId === prod.id)
            .reduce((sum, it) => sum + Number(it.qty || 0), 0)
          if (!backQty) return prod
          return { ...prod, qty: Number(prod.qty) + backQty }
        }),
      )
    }

    return newReturn
  }

  const updateReturnStatus = (id, status) => {
    setProductReturns((prev) =>
      prev.map((item) => (item.id === id ? { ...item, status } : item)),
    )
  }

  const addQuotation = (payload) => {
    const today = payload.date || new Date().toISOString().slice(0, 10)
    const id = `QTN-2026-${String(201 + quotations.length).padStart(4, '0')}`
    const newQuote = {
      id,
      date: today,
      validUntil: payload.validUntil || today,
      customerId: payload.customerId || '',
      customerName: String(payload.customerName || 'Walk-in Customer').trim(),
      customerPhone: payload.customerPhone || '',
      customerGstin: payload.customerGstin || '',
      taxMode: payload.taxMode || 'INTRA',
      items: Array.isArray(payload.items) ? payload.items : [],
      subtotal: Number(Number(payload.subtotal || 0).toFixed(2)),
      gstAmount: Number(Number(payload.gstAmount || 0).toFixed(2)),
      totalAmount: Number(Number(payload.totalAmount || 0).toFixed(2)),
      notes: payload.notes || '',
      status: payload.status || 'Draft',
      convertedInvoiceNo: '',
    }
    setQuotations((prev) => [newQuote, ...prev])
    return newQuote
  }

  const updateQuotationStatus = (id, status) => {
    setQuotations((prev) =>
      prev.map((q) => (q.id === id ? { ...q, status } : q)),
    )
  }

  const deleteQuotation = (id) => {
    setQuotations((prev) => prev.filter((q) => q.id !== id))
  }

  return (
    <BillingContext.Provider
      value={{
        products,
        customers,
        salesBills,
        productSales,
        productReturns,
        quotations,
        settings,
        updateSettings,
        addProduct,
        updateProduct,
        adjustProductStock,
        deleteProduct,
        addCustomer,
        updateCustomer,
        settleCustomerDue,
        deleteCustomer,
        createSalesBill,
        recordInvoicePayment,
        addSalesReturn,
        updateReturnStatus,
        addQuotation,
        updateQuotationStatus,
        deleteQuotation,
      }}
    >
      {children}
    </BillingContext.Provider>
  )
}
