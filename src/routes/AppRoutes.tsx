import { Navigate, Outlet, Route, Routes } from 'react-router-dom'
import { AppShell } from '@/components/layout/AppShell'
import { useAuth } from '@/context/AuthContext'
// import { AuditLogPage } from '@/pages/AuditLogPage'
// import { ClaimsPage } from '@/pages/ClaimsPage'
import { CouriersPage } from '@/pages/CouriersPage'
import { CustomersPage } from '@/pages/CustomersPage'
import { DashboardPage } from '@/pages/DashboardPage'
import { DispatchPage } from '@/pages/DispatchPage'
// import { FaqPage } from '@/pages/FaqPage'
import { FleetPage } from '@/pages/FleetPage'
import { LoginPage } from '@/pages/LoginPage'
import { OrdersPage } from '@/pages/OrdersPage'
import { PartnersPage } from '@/pages/PartnersPage'
import { PayoutsPage } from '@/pages/PayoutsPage'
// import { ReferralsPage } from '@/pages/ReferralsPage'
import { RegisterPage } from '@/pages/RegisterPage'
// import { SettingsPage } from '@/pages/SettingsPage'
// import { SupportPage } from '@/pages/SupportPage'
import { ZonesPage } from '@/pages/ZonesPage'

function RequireAuth() {
  const { user, loading } = useAuth()
  if (loading) {
    return (
      <div className="flex h-screen items-center justify-center bg-white text-sm text-[#6a625a]">
        Loading Ghost Couriers Dispatch...
      </div>
    )
  }
  if (!user) return <Navigate to="/login" replace />
  return <Outlet />
}

export function AppRoutes() {
  const { user } = useAuth()

  return (
    <Routes>
      <Route
        path="/login"
        element={user ? <Navigate to="/dashboard" replace /> : <LoginPage />}
      />
      <Route
        path="/register"
        element={user ? <Navigate to="/dashboard" replace /> : <RegisterPage />}
      />

      <Route element={<RequireAuth />}>
        <Route element={<AppShell />}>
          <Route index element={<Navigate to="/dashboard" replace />} />
          <Route path="/dashboard" element={<DashboardPage />} />
          <Route path="/orders" element={<OrdersPage />} />
          <Route path="/dispatch" element={<DispatchPage />} />
          <Route path="/couriers" element={<CouriersPage />} />
          <Route path="/partners" element={<PartnersPage />} />
          <Route path="/customers" element={<CustomersPage />} />
          <Route path="/zones" element={<ZonesPage />} />
          <Route path="/fleet" element={<FleetPage />} />
          <Route path="/payouts" element={<PayoutsPage />} />
          {/* <Route path="/claims" element={<ClaimsPage />} /> */}
          {/* <Route path="/referrals" element={<ReferralsPage />} /> */}
          {/* <Route path="/faq" element={<FaqPage />} /> */}
          {/* <Route path="/support" element={<SupportPage />} /> */}
          {/* <Route path="/settings" element={<SettingsPage />} /> */}
          {/* <Route path="/logs" element={<AuditLogPage />} /> */}
          <Route path="*" element={<Navigate to="/dashboard" replace />} />
        </Route>
      </Route>
    </Routes>
  )
}
