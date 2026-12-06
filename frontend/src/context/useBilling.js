import { createContext, useContext } from 'react'

export const BillingContext = createContext(null)

export function useBilling() {
  const ctx = useContext(BillingContext)
  if (!ctx) {
    throw new Error('useBilling must be used within a BillingProvider')
  }
  return ctx
}
