import { useState, useEffect } from 'react'
import api from '../../services/api'
import LoadingSpinner from '../../components/shared/LoadingSpinner'
import toast from 'react-hot-toast'

export default function CustomerExtraMilk() {
  const [requests, setRequests] = useState([])
  const [loading, setLoading] = useState(true)
  const [form, setForm] = useState({ request_date: new Date().toISOString().split('T')[0], quantity: '', reason: '' })

  useEffect(() => {
    api.get('/extra-requests/my-requests')
      .then(res => setRequests(res.data))
      .catch(() => {})
      .finally(() => setLoading(false))
  }, [])

  async function handleSubmit(e) {
    e.preventDefault()
    try {
      await api.post('/extra-requests/request', {
        ...form,
        quantity: parseFloat(form.quantity),
        customer_id: 0
      })
      toast.success('Extra milk request submitted')
      setForm({ request_date: new Date().toISOString().split('T')[0], quantity: '', reason: '' })
      const res = await api.get('/extra-requests/my-requests')
      setRequests(res.data)
    } catch (err) {
      toast.error('Failed to submit')
    }
  }

  if (loading) return <LoadingSpinner />

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Extra Milk Request</h1>

      <form onSubmit={handleSubmit} className="card max-w-lg space-y-4">
        <div>
          <label className="block text-sm font-medium mb-1">Date</label>
          <input type="date" className="input-field" value={form.request_date} onChange={e => setForm({...form, request_date: e.target.value})} required />
        </div>
        <div>
          <label className="block text-sm font-medium mb-1">Quantity (Liters)</label>
          <input type="number" step="0.5" min="0.5" className="input-field" value={form.quantity} onChange={e => setForm({...form, quantity: e.target.value})} required />
        </div>
        <div>
          <label className="block text-sm font-medium mb-1">Reason</label>
          <textarea className="input-field" rows="3" value={form.reason} onChange={e => setForm({...form, reason: e.target.value})} placeholder="Why do you need extra milk?" />
        </div>
        <button type="submit" className="btn-primary">Submit Request</button>
      </form>

      <div className="space-y-2">
        <h2 className="text-lg font-semibold text-slate-900 dark:text-white">My Requests</h2>
        {requests.map(r => (
          <div key={r.id} className="card flex items-center justify-between">
            <div>
              <p className="font-medium">{r.request_date} - {r.quantity}L</p>
              <p className="text-sm text-gray-500">{r.reason}</p>
            </div>
            <span className={`px-3 py-1 text-xs rounded-full capitalize ${
              r.status === 'approved' ? 'bg-green-100 text-green-700' :
              r.status === 'rejected' ? 'bg-red-100 text-red-700' :
              'bg-yellow-100 text-yellow-700'
            }`}>{r.status}</span>
          </div>
        ))}
      </div>
    </div>
  )
}
