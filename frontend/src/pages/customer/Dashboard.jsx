import { useState, useEffect } from 'react'
import api from '../../services/api'
import StatCard from '../../components/shared/StatCard'
import LoadingSpinner from '../../components/shared/LoadingSpinner'
import { HiChartBar, HiCash, HiExclamation, HiCheck, HiUser } from 'react-icons/hi'

export default function CustomerDashboard() {
  const [stats, setStats] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    api.get('/dashboard/customer')
      .then(res => setStats(res.data))
      .catch(() => {})
      .finally(() => setLoading(false))
  }, [])

  if (loading) return <LoadingSpinner />

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white">My Dashboard</h1>
        <p className="text-sm text-gray-500">{new Date().toLocaleDateString('en-IN', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        <StatCard title="Today's Milk" value={`${stats.today_milk.toFixed(2)} L`} icon={HiChartBar} color="blue" />
        <StatCard title="Monthly Milk" value={`${stats.monthly_milk.toFixed(2)} L`} icon={HiChartBar} color="green" />
        <StatCard title="Current Bill" value={stats.current_bill} icon={HiCash} color="primary" prefix="₹" />
        <StatCard title="Pending Amount" value={stats.pending_amount} icon={HiExclamation} color="red" prefix="₹" />
        <StatCard title="Price Per Liter" value={`₹${stats.current_price_per_liter}`} icon={HiUser} color="purple" />
        <StatCard
          title="Delivery Status"
          value={stats.delivery_status === 'active' ? 'Active' : 'Inactive'}
          icon={HiCheck}
          color={stats.delivery_status === 'active' ? 'green' : 'red'}
        />
      </div>

      {stats.last_payment && (
        <div className="card">
          <h3 className="text-lg font-semibold text-slate-900 dark:text-white mb-3">Last Payment</h3>
          <div className="flex items-center justify-between p-4 bg-gray-50 dark:bg-slate-700/50 rounded-lg">
            <div>
              <p className="text-sm text-gray-500">Amount</p>
              <p className="text-xl font-bold text-green-600">₹{stats.last_payment.amount.toLocaleString('en-IN')}</p>
            </div>
            <div className="text-right">
              <p className="text-sm text-gray-500">{stats.last_payment.date}</p>
              <p className="text-sm capitalize text-gray-600 dark:text-gray-400">{stats.last_payment.method.replace('_', ' ')}</p>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
