import { useEffect } from 'react'
import { createBrowserRouter, Navigate, RouterProvider } from 'react-router'
import { RequireAuth, useAuth } from './auth'
import { AppShell } from './layout/AppShell'
import { AccountPage } from './pages/AccountPage'
import { AlertsPage } from './pages/AlertsPage'
import { CategoriesPage } from './pages/settings/CategoriesPage'
import { PaymentMethodsPage } from './pages/settings/PaymentMethodsPage'
import { TagsPage } from './pages/settings/TagsPage'
import { AssetsPage } from './pages/AssetsPage'
import { HoldingPage } from './pages/HoldingPage'
import { HomePage } from './pages/HomePage'
import { InvestPage } from './pages/InvestPage'
import { LedgerPage } from './pages/LedgerPage'
import { MorePage } from './pages/MorePage'
import { SignInPage } from './pages/SignInPage'
import { TransactionPage } from './pages/TransactionPage'
import { queryClient } from './queries'

const router = createBrowserRouter(
  [
    {
      element: <AppShell />,
      children: [
        { path: '/', element: <HomePage /> },
        { path: '/ledger', element: <LedgerPage /> },
        { path: '/ledger/:transactionId', element: <TransactionPage /> },
        { path: '/invest', element: <InvestPage /> },
        { path: '/invest/:holdingId', element: <HoldingPage /> },
        { path: '/more', element: <MorePage /> },
        { path: '/alerts', element: <AlertsPage /> },
        { path: '/settings/categories', element: <CategoriesPage /> },
        { path: '/settings/payment-methods', element: <PaymentMethodsPage /> },
        { path: '/settings/tags', element: <TagsPage /> },
        { path: '/assets', element: <AssetsPage /> },
        { path: '/accounts/:accountId', element: <AccountPage /> },
        { path: '*', element: <Navigate to="/" replace /> },
      ],
    },
  ],
  { basename: import.meta.env.BASE_URL }, // vite.config.ts 의 base (/my-assets-app/)
)

export default function App() {
  const { status } = useAuth()

  // 로그아웃하면 불러온 자산 데이터를 메모리에서 지움
  useEffect(() => {
    if (status === 'signedOut') queryClient.clear()
  }, [status])

  return (
    <RequireAuth signIn={<SignInPage />}>
      <RouterProvider router={router} />
    </RequireAuth>
  )
}
