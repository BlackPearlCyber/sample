import { useState, useEffect } from 'react'
import api from '../../services/api'
import LoadingSpinner from '../../components/shared/LoadingSpinner'
import toast from 'react-hot-toast'

export default function CustomerHolidayRequest() {
  const [holidays, setHolidays] = useState([])
  const [loading, setLoading] = useState(true)
  const [form, setForm] = useState({ start_date: '', end_date: '', reason: '' })

  useEffect(() => {
    api.get('/holidays/my-holidays')
      .then(res => setHolidays(res.data))
      .catch(() => {})
      .finally(() => setLoading(false))
  }, [])

  async function handleSubmit(e) {
    e.preventDefault()
    try {
      await api.post('/holidays/request', form)
      toast.success('Holiday request submitted')
      setForm({ start_date: '', end_date: '', reason: '' })
      const res = await api.get('/holidays/my-holidays')
      setHolidays(res.data)
    } catch (err) {
      toast.error('Failed to submit request')
    }
  }

  if (loading) return <LoadingSpinner />

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Holiday Request</h1>

      <form onSubmit={handleSubmit} className="card max-w-lg space-y-4">
        <div>
          <label className="block text-sm font-medium mb-1">Start Date</label>
          <input type="date" className="input-field" value={form.start_date} onChange={e => setForm({...form, start_date: e.target.value})} required />
        </div>
        <div>
          <label className="block text-sm font-medium mb-1">End Date</label>
          <input type="date" className="input-field" value={form.end_date} onChange={e => setForm({...form, end_date: e.target.value})} required />
        </div>
        <div>
          <label className="block text-sm font-medium mb-1">Reason</label>
          <textarea className="input-field" rows="3" value={form.reason} onChange={e => setForm({...form, reason: e.target.value})} placeholder="Enter reason for holiday..." />
        </div>
        <button type="submit" className="btn-primary">Submit Request</button>
      </form>

      <div className="space-y-2">
        <h2 className="text-lg font-semibold text-slate-900 dark:text-white">My Holiday Requests</h2>
        {holidays.map(h => (
          <div key={h.id} className="card flex items-center justify-between">
            <div>
              <p className="font-medium">{h.start_date} to {h.end_date}</p>
              <p className="text-sm text-gray-500">{h.reason}</p>
            </div>
            <span className={`px-3 py-1 text-xs rounded-full capitalize ${
              h.status === 'approved' ? 'bg-green-100 text-green-700' :
              h.status === 'rejected' ? 'bg-red-100 text-red-700' :
              'bg-yellow-100 text-yellow-700'
            }`}>{h.status}</span>
          </div>
        ))}
      </div>
    </div>
  )
}
