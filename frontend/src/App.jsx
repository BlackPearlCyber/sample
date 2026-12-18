import { Routes, Route, Navigate } from 'react-router-dom'
import { useAuth } from './contexts/AuthContext'
import Login from './pages/auth/Login'
import AdminLayout from './components/layout/AdminLayout'
import CustomerLayout from './components/layout/CustomerLayout'
import AdminDashboard from './pages/admin/Dashboard'
import AdminCustomers from './pages/admin/Customers'
import AdminMilkEntry from './pages/admin/MilkEntry'
import AdminPayments from './pages/admin/Payments'
import AdminExpenses from './pages/admin/Expenses'
import AdminInvoices from './pages/admin/Invoices'
import AdminHolidays from './pages/admin/Holidays'
import AdminExtraRequests from './pages/admin/ExtraRequests'
import AdminReports from './pages/admin/Reports'
import AdminSettings from './pages/admin/Settings'
import AdminNotifications from './pages/admin/Notifications'
import AdminActivityLogs from './pages/admin/ActivityLogs'
import AdminUsers from './pages/admin/Users'
import CustomerDashboard from './pages/customer/Dashboard'
import CustomerMilkHistory from './pages/customer/MilkHistory'
import CustomerBills from './pages/customer/Bills'
import CustomerPayments from './pages/customer/Payments'
import CustomerHolidayRequest from './pages/customer/HolidayRequest'
import CustomerExtraMilk from './pages/customer/ExtraMilk'
import CustomerNotifications from './pages/customer/Notifications'
import CustomerProfile from './pages/customer/Profile'

function ProtectedRoute({ children, role }) {
  const { user, loading } = useAuth()
  if (loading) return <div className="flex items-center justify-center min-h-screen"><div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div></div>
  if (!user) return <Navigate to="/login" />
  if (role && user.role !== role) return <Navigate to={user.role === 'admin' ? '/admin' : '/customer'} />
  return children
}

export default function App() {
  const { user, loading } = useAuth()

  if (loading) {
    return <div className="flex items-center justify-center min-h-screen"><div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div></div>
  }

  return (
    <Routes>
      <Route path="/login" element={user ? <Navigate to={user.role === 'admin' ? '/admin' : '/customer'} /> : <Login />} />
      <Route path="/admin" element={<ProtectedRoute role="admin"><AdminLayout /></ProtectedRoute>}>
        <Route index element={<AdminDashboard />} />
        <Route path="customers" element={<AdminCustomers />} />
        <Route path="milk-entry" element={<AdminMilkEntry />} />
        <Route path="payments" element={<AdminPayments />} />
        <Route path="expenses" element={<AdminExpenses />} />
        <Route path="invoices" element={<AdminInvoices />} />
        <Route path="holidays" element={<AdminHolidays />} />
        <Route path="extra-requests" element={<AdminExtraRequests />} />
        <Route path="reports" element={<AdminReports />} />
        <Route path="settings" element={<AdminSettings />} />
        <Route path="users" element={<AdminUsers />} />
        <Route path="notifications" element={<AdminNotifications />} />
        <Route path="activity-logs" element={<AdminActivityLogs />} />
      </Route>
      <Route path="/customer" element={<ProtectedRoute role="customer"><CustomerLayout /></ProtectedRoute>}>
        <Route index element={<CustomerDashboard />} />
        <Route path="milk-history" element={<CustomerMilkHistory />} />
        <Route path="bills" element={<CustomerBills />} />
        <Route path="payments" element={<CustomerPayments />} />
        <Route path="holiday" element={<CustomerHolidayRequest />} />
        <Route path="extra-milk" element={<CustomerExtraMilk />} />
        <Route path="notifications" element={<CustomerNotifications />} />
        <Route path="profile" element={<CustomerProfile />} />
      </Route>
      <Route path="*" element={<Navigate to="/login" />} />
    </Routes>
  )
}
