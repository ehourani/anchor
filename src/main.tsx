import { lazy, StrictMode, Suspense } from 'react'
import { createRoot } from 'react-dom/client'
import { QueryClientProvider } from '@tanstack/react-query'
import { queryClient } from '@/lib/queryClient'
import { AuthProvider } from '@/features/auth/AuthProvider'
import App from './App'
import './index.css'

// The clinician concept mock lives at /clinician, outside AuthProvider and the
// query client: it's sample data only and has no path to anyone's account.
// (Production needs the matching rewrite in vercel.json.)
const ClinicianDashboard = lazy(
  () => import('@/features/clinician/ClinicianDashboard'),
)
const isClinicianMock = /^\/clinician\/?$/.test(window.location.pathname)

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    {isClinicianMock ? (
      <Suspense fallback={null}>
        <ClinicianDashboard />
      </Suspense>
    ) : (
      <QueryClientProvider client={queryClient}>
        <AuthProvider>
          <App />
        </AuthProvider>
      </QueryClientProvider>
    )}
  </StrictMode>,
)
