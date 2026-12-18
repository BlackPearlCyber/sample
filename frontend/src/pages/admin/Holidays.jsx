import { useState, useEffect } from 'react'
import api from '../../services/api'
import LoadingSpinner from '../../components/shared/LoadingSpinner'
import toast from 'react-hot-toast'

export default function AdminHolidays() {
  const [holidays, setHolidays] = useState([])
  const [customers, setCustomers] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    Promise.all([
      api.get('/holidays', { params: { limit: 200 } }),
      api.get('/customers', { params: { limit: 200 } })
    ]).then(([h, c]) => {
      setHolidays(h.data)
      setCustomers(c.data)
    }).catch(() => toast.error('Failed to load')).finally(() => setLoading(false))
  }, [])

  async function handleApprove(id) {
    try {
      await api.put(`/holidays/${id}/approve`)
      toast.success('Holiday approved')
      const res = await api.get('/holidays', { params: { limit: 200 } })
      setHolidays(res.data)
    } catch (err) { toast.error('Failed') }
  }

  async function handleReject(id) {
    try {
      await api.put(`/holidays/${id}/reject`)
      toast.success('Holiday rejected')
      const res = await api.get('/holidays', { params: { limit: 200 } })
      setHolidays(res.data)
    } catch (err) { toast.error('Failed') }
  }

  function getCustomerName(id) {
    const c = customers.find(x => x.id === id)
    return c?.name || 'N/A'
  }

  if (loading) return <LoadingSpinner />

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Holiday Management</h1>

      <div className="card overflow-x-auto">
        <table className="w-full">
          <thead>
            <tr className="border-b border-gray-200 dark:border-slate-700">
              <th className="table-header">Customer</th>
              <th className="table-header">Start Date</th>
              <th className="table-header">End Date</th>
              <th className="table-header">Reason</th>
              <th className="table-header">Status</th>
              <th className="table-header">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100 dark:divide-slate-700">
            {holidays.map(h => (
              <tr key={h.id} className="hover:bg-gray-50 dark:hover:bg-slate-700/50">
                <td className="table-cell font-medium">{getCustomerName(h.customer_id)}</td>
                <td className="table-cell">{h.start_date}</td>
                <td className="table-cell">{h.end_date}</td>
                <td className="table-cell">{h.reason || '-'}</td>
                <td className="table-cell">
                  <span className={`px-2 py-1 text-xs rounded-full capitalize ${
                    h.status === 'approved' ? 'bg-green-100 text-green-700' :
                    h.status === 'rejected' ? 'bg-red-100 text-red-700' :
                    'bg-yellow-100 text-yellow-700'
                  }`}>{h.status}</span>
                </td>
                <td className="table-cell">
                  {h.status === 'pending' && (
                    <div className="flex gap-2">
                      <button onClick={() => handleApprove(h.id)} className="btn-success text-xs py-1 px-3">Approve</button>
                      <button onClick={() => handleReject(h.id)} className="btn-danger text-xs py-1 px-3">Reject</button>
                    </div>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
