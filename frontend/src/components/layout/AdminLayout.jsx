import { useState, useEffect } from 'react'
import { Outlet, Link, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../../contexts/AuthContext'
import { useTheme } from '../../contexts/ThemeContext'
import api from '../../services/api'
import { HiMenu, HiX, HiHome, HiUsers, HiCalendar, HiCash, HiChartBar, HiDocumentReport, HiCog, HiBell, HiLogout, HiSun, HiMoon, HiClipboardList, HiShoppingBag, HiExclamation, HiCollection, HiUser } from 'react-icons/hi'

const sidebarLinks = [
  { path: '/admin', icon: HiHome, label: 'Dashboard' },
  { path: '/admin/customers', icon: HiUsers, label: 'Customers' },
  { path: '/admin/milk-entry', icon: HiClipboardList, label: 'Milk Entry' },
  { path: '/admin/payments', icon: HiCash, label: 'Payments' },
  { path: '/admin/expenses', icon: HiShoppingBag, label: 'Expenses' },
  { path: '/admin/invoices', icon: HiDocumentReport, label: 'Invoices' },
  { path: '/admin/holidays', icon: HiCalendar, label: 'Holidays' },
  { path: '/admin/extra-requests', icon: HiExclamation, label: 'Extra Milk' },
  { path: '/admin/reports', icon: HiChartBar, label: 'Reports' },
  { path: '/admin/users', icon: HiUser, label: 'Users' },
  { path: '/admin/notifications', icon: HiBell, label: 'Notifications' },
  { path: '/admin/settings', icon: HiCog, label: 'Settings' },
  { path: '/admin/activity-logs', icon: HiCollection, label: 'Activity Logs' },
]

export default function AdminLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [businessName, setBusinessName] = useState('முத்து செல்வி பால் பண்ணை')
  const { user, logout } = useAuth()
  const { dark, toggleTheme } = useTheme()
  const location = useLocation()
  const navigate = useNavigate()

  useEffect(() => {
    api.get('/settings').then(res => {
      if (res.data?.business_name) setBusinessName(res.data.business_name)
    }).catch(() => {})
  }, [])

  function handleLogout() {
    logout()
    navigate('/login')
  }

  return (
    <div className="flex h-screen overflow-hidden bg-gray-50 dark:bg-slate-900">
      <aside className={`fixed inset-y-0 left-0 z-50 w-64 bg-white dark:bg-slate-800 border-r border-gray-200 dark:border-slate-700 transform transition-transform duration-300 lg:translate-x-0 lg:static lg:inset-auto ${sidebarOpen ? 'translate-x-0' : '-translate-x-full'}`}>
        <div className="flex items-center justify-between h-16 px-6 border-b border-gray-200 dark:border-slate-700">
          <Link to="/admin" className="flex items-center gap-2">
            <img src="/logo.png" alt="Logo" className="h-8 w-8 object-cover rounded-full" />
            <span className="text-sm leading-tight font-bold text-slate-900 dark:text-white break-words">{businessName}</span>
          </Link>
          <button onClick={() => setSidebarOpen(false)} className="lg:hidden text-gray-500 hover:text-gray-700 dark:text-gray-400">
            <HiX className="w-6 h-6" />
          </button>
        </div>
        <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
          {sidebarLinks.map(link => {
            const Icon = link.icon
            const isActive = location.pathname === link.path
            return (
              <Link key={link.path} to={link.path} className={`sidebar-link ${isActive ? 'active' : ''}`} onClick={() => setSidebarOpen(false)}>
                <Icon className="w-5 h-5" />
                <span>{link.label}</span>
              </Link>
            )
          })}
        </nav>
      </aside>

      {sidebarOpen && <div className="fixed inset-0 z-40 bg-black/50 lg:hidden" onClick={() => setSidebarOpen(false)} />}

      <div className="flex flex-col flex-1 w-0">
        <header className="flex items-center justify-between h-16 px-4 lg:px-6 bg-white dark:bg-slate-800 border-b border-gray-200 dark:border-slate-700">
          <button onClick={() => setSidebarOpen(true)} className="lg:hidden text-gray-500 hover:text-gray-700 dark:text-gray-400">
            <HiMenu className="w-6 h-6" />
          </button>
          <div className="flex items-center gap-4 ml-auto">
            <button onClick={toggleTheme} className="p-2 rounded-lg text-gray-500 hover:bg-gray-100 dark:hover:bg-slate-700">
              {dark ? <HiSun className="w-5 h-5" /> : <HiMoon className="w-5 h-5" />}
            </button>
            <Link to="/admin/notifications" className="relative p-2 rounded-lg text-gray-500 hover:bg-gray-100 dark:hover:bg-slate-700">
              <HiBell className="w-5 h-5" />
            </Link>
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-full bg-primary-600 flex items-center justify-center text-white text-sm font-medium">
                {user?.username?.charAt(0).toUpperCase()}
              </div>
              <div className="hidden sm:block">
                <p className="text-sm font-medium text-slate-900 dark:text-white">Admin</p>
                <p className="text-xs text-gray-500">{user?.username}</p>
              </div>
            </div>
            <button onClick={handleLogout} className="p-2 rounded-lg text-gray-500 hover:bg-gray-100 dark:hover:bg-slate-700" title="Logout">
              <HiLogout className="w-5 h-5" />
            </button>
          </div>
        </header>
        <main className="flex-1 overflow-y-auto p-4 lg:p-6">
          <Outlet />
        </main>
      </div>
    </div>
  )
}
