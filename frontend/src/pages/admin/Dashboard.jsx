import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import api from '../../services/api'
import StatCard from '../../components/shared/StatCard'
import LoadingSpinner from '../../components/shared/LoadingSpinner'
import { Chart as ChartJS, CategoryScale, LinearScale, PointElement, LineElement, BarElement, ArcElement, Title, Tooltip, Legend } from 'chart.js'
import { Line, Bar, Doughnut } from 'react-chartjs-2'
import { HiUsers, HiCash, HiChartBar, HiExclamation, HiTrendingUp, HiCollection, HiCalendar, HiShoppingBag, HiPlus } from 'react-icons/hi'

ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, BarElement, ArcElement, Title, Tooltip, Legend)

export default function AdminDashboard() {
  const [stats, setStats] = useState(null)
  const [dailySales, setDailySales] = useState([])
  const [monthlyRevenue, setMonthlyRevenue] = useState([])
  const [pendingCollection, setPendingCollection] = useState([])
  const [customerGrowth, setCustomerGrowth] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    loadData()
  }, [])

  async function loadData() {
    try {
      const [s, ds, mr, pc, cg] = await Promise.all([
        api.get('/dashboard/admin'),
        api.get('/dashboard/charts', { params: { chart_type: 'daily_milk_sales' } }),
        api.get('/dashboard/charts', { params: { chart_type: 'monthly_revenue' } }),
        api.get('/dashboard/charts', { params: { chart_type: 'pending_collection' } }),
        api.get('/dashboard/charts', { params: { chart_type: 'customer_growth' } }),
      ])
      setStats(s.data)
      setDailySales(ds.data)
      setMonthlyRevenue(mr.data)
      setPendingCollection(pc.data)
      setCustomerGrowth(cg.data)
    } catch (err) {
      console.error('Failed to load dashboard', err)
    } finally {
      setLoading(false)
    }
  }

  if (loading) return <LoadingSpinner size="lg" />

  const salesChart = {
    labels: dailySales.map(d => d.date.slice(5)),
    datasets: [{
      label: 'Milk (Liters)',
      data: dailySales.map(d => d.value),
      borderColor: '#3b82f6',
      backgroundColor: 'rgba(59, 130, 246, 0.1)',
      fill: true,
      tension: 0.4,
    }]
  }

  const revenueChart = {
    labels: monthlyRevenue.map(d => d.date),
    datasets: [{
      label: 'Revenue (₹)',
      data: monthlyRevenue.map(d => d.value),
      backgroundColor: 'rgba(34, 197, 94, 0.8)',
      borderRadius: 6,
    }]
  }

  const pendingChart = {
    labels: pendingCollection.map(d => d.label),
    datasets: [{
      data: pendingCollection.map(d => d.value),
      backgroundColor: ['#ef4444', '#f59e0b', '#3b82f6', '#8b5cf6', '#10b981', '#ec4899', '#14b8a6'],
    }]
  }

  const growthChart = {
    labels: customerGrowth.map(d => d.date),
    datasets: [{
      label: 'Customers',
      data: customerGrowth.map(d => d.value),
      borderColor: '#8b5cf6',
      backgroundColor: 'rgba(139, 92, 246, 0.1)',
      fill: true,
      tension: 0.4,
    }]
  }

  const chartOptions = {
    responsive: true,
    plugins: { legend: { display: false } },
    scales: {
      y: { beginAtZero: true, grid: { color: 'rgba(0,0,0,0.05)' } },
      x: { grid: { display: false } }
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Dashboard</h1>
          <p className="text-sm text-gray-500">{new Date().toLocaleDateString('en-IN', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}</p>
        </div>
        <Link to="/admin/customers" className="btn-primary flex items-center gap-2">
          <HiPlus className="w-5 h-5" />
          <span>Add Customer</span>
        </Link>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard title="Today's Milk" value={`${stats.today_milk_delivered.toFixed(1)} L`} icon={HiChartBar} color="blue" />
        <StatCard title="Today's Income" value={stats.today_income} icon={HiCash} color="green" prefix="₹" />
        <StatCard title="Monthly Income" value={stats.monthly_income} icon={HiTrendingUp} color="primary" prefix="₹" />
        <StatCard title="Pending Amount" value={stats.monthly_pending} icon={HiExclamation} color="red" prefix="₹" />
        <StatCard title="Total Customers" value={stats.total_customers} icon={HiUsers} color="purple" />
        <StatCard title="Active Customers" value={stats.active_customers} icon={HiCollection} color="green" />
        <StatCard title="New This Month" value={stats.new_customers_this_month} icon={HiCalendar} color="blue" />
        <StatCard title="Monthly Expenses" value={stats.monthly_expenses} icon={HiShoppingBag} color="yellow" prefix="₹" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="card">
          <h3 className="text-lg font-semibold text-slate-900 dark:text-white mb-4">Daily Milk Sales (30 days)</h3>
          <Line data={salesChart} options={chartOptions} />
        </div>
        <div className="card">
          <h3 className="text-lg font-semibold text-slate-900 dark:text-white mb-4">Monthly Revenue</h3>
          <Bar data={revenueChart} options={chartOptions} />
        </div>
        <div className="card">
          <h3 className="text-lg font-semibold text-slate-900 dark:text-white mb-4">Pending Collection</h3>
          <Doughnut data={pendingChart} options={{ responsive: true, plugins: { legend: { position: 'bottom', labels: { font: { size: 10 } } } } }} />
        </div>
        <div className="card">
          <h3 className="text-lg font-semibold text-slate-900 dark:text-white mb-4">Customer Growth</h3>
          <Line data={growthChart} options={chartOptions} />
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="card">
          <h3 className="text-lg font-semibold text-slate-900 dark:text-white mb-4">Recent Payments</h3>
          <div className="space-y-3">
            {stats.recent_payments.map(p => (
              <div key={p.id} className="flex items-center justify-between p-3 bg-gray-50 dark:bg-slate-700/50 rounded-lg">
                <div>
                  <p className="text-sm font-medium text-slate-900 dark:text-white">{p.customer_name}</p>
                  <p className="text-xs text-gray-500">{p.method} • {p.date}</p>
                </div>
                <p className="text-sm font-semibold text-green-600">₹{p.amount.toLocaleString('en-IN')}</p>
              </div>
            ))}
          </div>
        </div>
        <div className="card">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-semibold text-slate-900 dark:text-white">Pending Customers</h3>
            <Link to="/admin/customers" className="text-sm text-primary-600 hover:underline">View All</Link>
          </div>
          <div className="space-y-3">
            {stats.pending_customers.map(c => (
              <div key={c.id} className="flex items-center justify-between p-3 bg-gray-50 dark:bg-slate-700/50 rounded-lg">
                <div>
                  <p className="text-sm font-medium text-slate-900 dark:text-white">{c.name}</p>
                  <p className="text-xs text-gray-500">{c.customer_id} • {c.mobile}</p>
                </div>
                <Link to={`/admin/payments?customer=${c.id}`} className="text-xs text-primary-600 hover:underline">Record Payment</Link>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
