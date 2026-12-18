import { useState, useEffect } from 'react'
import api from '../../services/api'
import DataTable from '../../components/shared/DataTable'
import LoadingSpinner from '../../components/shared/LoadingSpinner'

export default function CustomerPayments() {
  const [payments, setPayments] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    api.get('/payments/my-payments', { params: { limit: 200 } })
      .then(res => setPayments(res.data))
      .catch(() => {})
      .finally(() => setLoading(false))
  }, [])

  const columns = [
    { key: 'receipt_number', label: 'Receipt' },
    { key: 'payment_date', label: 'Date' },
    { key: 'amount', label: 'Amount', render: r => <span className="font-semibold text-green-600">₹{r.amount.toLocaleString('en-IN')}</span> },
    { key: 'payment_method', label: 'Method', render: r => <span className="capitalize">{r.payment_method.replace('_', ' ')}</span> },
    { key: 'remarks', label: 'Remarks' },
  ]

  if (loading) return <LoadingSpinner />

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-slate-900 dark:text-white">My Payments</h1>

      {payments.length > 0 && (
        <div className="grid grid-cols-3 gap-4">
          <div className="card text-center">
            <p className="text-sm text-gray-500">Total Paid</p>
            <p className="text-xl font-bold text-green-600">₹{payments.reduce((s, p) => s + p.amount, 0).toLocaleString('en-IN')}</p>
          </div>
          <div className="card text-center">
            <p className="text-sm text-gray-500">Total Payments</p>
            <p className="text-xl font-bold">{payments.length}</p>
          </div>
          <div className="card text-center">
            <p className="text-sm text-gray-500">Avg Payment</p>
            <p className="text-xl font-bold">₹{(payments.reduce((s, p) => s + p.amount, 0) / payments.length).toFixed(0)}</p>
          </div>
        </div>
      )}

      <DataTable columns={columns} data={payments} searchable />
    </div>
  )
}
