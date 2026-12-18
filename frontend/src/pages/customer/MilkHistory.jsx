import { useState, useEffect } from 'react'
import api from '../../services/api'
import DataTable from '../../components/shared/DataTable'
import LoadingSpinner from '../../components/shared/LoadingSpinner'

export default function CustomerMilkHistory() {
  const [entries, setEntries] = useState([])
  const [loading, setLoading] = useState(true)
  const [startDate, setStartDate] = useState('')
  const [endDate, setEndDate] = useState('')

  useEffect(() => { loadEntries() }, [])

  async function loadEntries() {
    try {
      const params = { limit: 500 }
      if (startDate) params.start_date = startDate
      if (endDate) params.end_date = endDate
      const res = await api.get('/milk-entries/my-entries', { params })
      setEntries(res.data)
    } catch (err) {
      console.error(err)
    } finally {
      setLoading(false)
    }
  }

  const columns = [
    { key: 'entry_date', label: 'Date' },
    { key: 'morning_quantity', label: 'Morning (L)' },
    { key: 'evening_quantity', label: 'Evening (L)' },
    { key: 'extra_quantity', label: 'Extra (L)' },
    { key: 'returned_quantity', label: 'Returned (L)' },
    { key: 'total_quantity', label: 'Total (L)', render: r => <span className="font-semibold">{r.total_quantity.toFixed(2)}</span> },
    { key: 'price_per_liter', label: 'Rate', render: r => `₹${r.price_per_liter}` },
    { key: 'amount', label: 'Amount', render: r => <span className="font-semibold text-primary-600">₹{r.amount.toFixed(2)}</span> },
  ]

  if (loading) return <LoadingSpinner />

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Milk History</h1>

      <div className="card flex flex-wrap gap-4 items-end">
        <div>
          <label className="block text-sm font-medium mb-1">Start Date</label>
          <input type="date" className="input-field" value={startDate} onChange={e => { setStartDate(e.target.value); setLoading(true); setTimeout(loadEntries, 0) }} />
        </div>
        <div>
          <label className="block text-sm font-medium mb-1">End Date</label>
          <input type="date" className="input-field" value={endDate} onChange={e => { setEndDate(e.target.value); setLoading(true); setTimeout(loadEntries, 0) }} />
        </div>
        <button onClick={() => { setStartDate(''); setEndDate(''); setLoading(true); loadEntries() }} className="btn-secondary">Reset</button>
      </div>

      <DataTable columns={columns} data={entries} searchable />

      {entries.length > 0 && (
        <div className="card">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-center">
            <div>
              <p className="text-sm text-gray-500">Total Milk</p>
              <p className="text-xl font-bold text-blue-600">{entries.reduce((s, e) => s + e.total_quantity, 0).toFixed(2)} L</p>
            </div>
            <div>
              <p className="text-sm text-gray-500">Total Amount</p>
              <p className="text-xl font-bold text-green-600">₹{entries.reduce((s, e) => s + e.amount, 0).toFixed(2)}</p>
            </div>
            <div>
              <p className="text-sm text-gray-500">Avg Daily</p>
              <p className="text-xl font-bold">{(entries.reduce((s, e) => s + e.total_quantity, 0) / entries.length).toFixed(2)} L</p>
            </div>
            <div>
              <p className="text-sm text-gray-500">Days</p>
              <p className="text-xl font-bold">{entries.length}</p>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
