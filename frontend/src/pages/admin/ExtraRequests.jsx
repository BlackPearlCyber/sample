import { useState, useEffect } from 'react'
import api from '../../services/api'
import LoadingSpinner from '../../components/shared/LoadingSpinner'
import toast from 'react-hot-toast'

export default function AdminExtraRequests() {
  const [requests, setRequests] = useState([])
  const [customers, setCustomers] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    Promise.all([
      api.get('/extra-requests', { params: { limit: 200 } }),
      api.get('/customers', { params: { limit: 200 } })
    ]).then(([r, c]) => {
      setRequests(r.data)
      setCustomers(c.data)
    }).catch(() => toast.error('Failed to load')).finally(() => setLoading(false))
  }, [])

  async function handleApprove(id) {
    try {
      await api.put(`/extra-requests/${id}/approve`)
      toast.success('Request approved - extra milk added')
      const res = await api.get('/extra-requests', { params: { limit: 200 } })
      setRequests(res.data)
    } catch (err) { toast.error('Failed') }
  }

  async function handleReject(id) {
    try {
      await api.put(`/extra-requests/${id}/reject`)
      toast.success('Request rejected')
      const res = await api.get('/extra-requests', { params: { limit: 200 } })
      setRequests(res.data)
    } catch (err) { toast.error('Failed') }
  }

  function getCustomerName(id) {
    const c = customers.find(x => x.id === id)
    return c?.name || 'N/A'
  }

  if (loading) return <LoadingSpinner />

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Extra Milk Requests</h1>

      <div className="card overflow-x-auto">
        <table className="w-full">
          <thead>
            <tr className="border-b border-gray-200 dark:border-slate-700">
              <th className="table-header">Customer</th>
              <th className="table-header">Date</th>
              <th className="table-header">Quantity (L)</th>
              <th className="table-header">Reason</th>
              <th className="table-header">Status</th>
              <th className="table-header">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100 dark:divide-slate-700">
            {requests.map(r => (
              <tr key={r.id} className="hover:bg-gray-50 dark:hover:bg-slate-700/50">
                <td className="table-cell font-medium">{getCustomerName(r.customer_id)}</td>
                <td className="table-cell">{r.request_date}</td>
                <td className="table-cell font-semibold">{r.quantity}</td>
                <td className="table-cell">{r.reason || '-'}</td>
                <td className="table-cell">
                  <span className={`px-2 py-1 text-xs rounded-full capitalize ${
                    r.status === 'approved' ? 'bg-green-100 text-green-700' :
                    r.status === 'rejected' ? 'bg-red-100 text-red-700' :
                    'bg-yellow-100 text-yellow-700'
                  }`}>{r.status}</span>
                </td>
                <td className="table-cell">
                  {r.status === 'pending' && (
                    <div className="flex gap-2">
                      <button onClick={() => handleApprove(r.id)} className="btn-success text-xs py-1 px-3">Approve</button>
                      <button onClick={() => handleReject(r.id)} className="btn-danger text-xs py-1 px-3">Reject</button>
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
