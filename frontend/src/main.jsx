import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'
import { BillingProvider } from './context/BillingContext.jsx'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <BillingProvider>
      <App />
    </BillingProvider>
  </StrictMode>,
)
