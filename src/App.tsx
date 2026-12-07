import { createBrowserRouter, Navigate, RouterProvider } from 'react-router'
import { RequireAuth } from './auth'
import { AppShell } from './layout/AppShell'
import { HomePage } from './pages/HomePage'
import { InvestPage } from './pages/InvestPage'
import { LedgerPage } from './pages/LedgerPage'
import { MorePage } from './pages/MorePage'
import { SignInPage } from './pages/SignInPage'

const router = createBrowserRouter(
  [
    {
      element: <AppShell />,
      children: [
        { path: '/', element: <HomePage /> },
        { path: '/ledger', element: <LedgerPage /> },
        { path: '/invest', element: <InvestPage /> },
        { path: '/more', element: <MorePage /> },
        { path: '*', element: <Navigate to="/" replace /> },
      ],
    },
  ],
  { basename: import.meta.env.BASE_URL }, // vite.config.ts 의 base (/my-assets-app/)
)

export default function App() {
  return (
    <RequireAuth signIn={<SignInPage />}>
      <RouterProvider router={router} />
    </RequireAuth>
  )
}
