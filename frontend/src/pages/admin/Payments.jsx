import { useState, useEffect } from 'react'
import api from '../../services/api'
import DataTable from '../../components/shared/DataTable'
import LoadingSpinner from '../../components/shared/LoadingSpinner'
import toast from 'react-hot-toast'
import { HiPlus, HiX } from 'react-icons/hi'

const methods = ['cash', 'upi', 'bank_transfer', 'cheque']

export default function AdminPayments() {
  const [payments, setPayments] = useState([])
  const [customers, setCustomers] = useState([])
  const [invoices, setInvoices] = useState([])
  const [selectedCustomerInvoices, setSelectedCustomerInvoices] = useState([])
  const [loading, setLoading] = useState(true)
  const [showForm, setShowForm] = useState(false)
  const [form, setForm] = useState({ customer_id: '', invoice_id: '', amount: '', payment_date: new Date().toISOString().split('T')[0], payment_method: 'cash', remarks: '' })

  useEffect(() => { loadData() }, [])

  async function loadData() {
    try {
      const [p, c, i] = await Promise.all([
        api.get('/payments', { params: { limit: 200 } }),
        api.get('/customers', { params: { limit: 200 } }),
        api.get('/invoices', { params: { limit: 500 } })
      ])
      setPayments(p.data)
      setCustomers(c.data)
      setInvoices(i.data)
    } catch (err) {
      toast.error('Failed to load data')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    if (form.customer_id) {
      setSelectedCustomerInvoices(invoices.filter(inv => inv.customer_id === parseInt(form.customer_id) && inv.pending_amount > 0))
    } else {
      setSelectedCustomerInvoices([])
    }
  }, [form.customer_id, invoices])

  async function handleSubmit(e) {
    e.preventDefault()
    try {
      await api.post('/payments', { ...form, amount: parseFloat(form.amount), customer_id: parseInt(form.customer_id), invoice_id: parseInt(form.invoice_id) })
      toast.success('Payment recorded')
      setShowForm(false)
      loadData()
    } catch (err) {
      toast.error('Failed to record payment')
    }
  }

  const columns = [
    { key: 'receipt_number', label: 'Receipt' },
    { key: 'customer_name', label: 'Customer', render: r => { const c = customers.find(x => x.id === r.customer_id); return c?.name || 'N/A' } },
    { key: 'amount', label: 'Amount', render: r => `₹${r.amount.toLocaleString('en-IN')}` },
    { key: 'payment_date', label: 'Date' },
    { key: 'payment_method', label: 'Method', render: r => <span className="capitalize">{r.payment_method.replace('_', ' ')}</span> },
    { key: 'remarks', label: 'Remarks' },
  ]

  if (loading) return <LoadingSpinner />

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Payments</h1>
        <button onClick={() => setShowForm(true)} className="btn-primary flex items-center gap-2"><HiPlus /> Record Payment</button>
      </div>

      <DataTable columns={columns} data={payments} searchable />

      {showForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" onClick={() => setShowForm(false)}>
          <div className="bg-white dark:bg-slate-800 rounded-xl shadow-xl w-full max-w-md p-6" onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-xl font-bold">Record Payment</h2>
              <button onClick={() => setShowForm(false)} className="p-1 text-gray-500 hover:text-gray-700"><HiX className="w-6 h-6" /></button>
            </div>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium mb-1">Customer</label>
                <select className="select-field" value={form.customer_id} onChange={e => setForm({...form, customer_id: e.target.value})} required>
                  <option value="">Select Customer</option>
                  {customers.map(c => <option key={c.id} value={c.id}>{c.name} ({c.customer_id})</option>)}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Invoice</label>
                <select className="select-field" value={form.invoice_id} onChange={e => setForm({...form, invoice_id: e.target.value})} required>
                  <option value="">Select Invoice</option>
                  {selectedCustomerInvoices.map(inv => (
                    <option key={inv.id} value={inv.id}>
                      {inv.invoice_number} — ₹{inv.pending_amount.toLocaleString('en-IN')} pending
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Amount (₹)</label>
                <input type="number" step="0.01" min="0" className="input-field" value={form.amount} onChange={e => setForm({...form, amount: e.target.value})} required />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Date</label>
                <input type="date" className="input-field" value={form.payment_date} onChange={e => setForm({...form, payment_date: e.target.value})} required />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Method</label>
                <select className="select-field" value={form.payment_method} onChange={e => setForm({...form, payment_method: e.target.value})}>
                  {methods.map(m => <option key={m} value={m}>{m.replace('_', ' ').toUpperCase()}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Remarks</label>
                <textarea className="input-field" rows="2" value={form.remarks} onChange={e => setForm({...form, remarks: e.target.value})} />
              </div>
              <button type="submit" className="btn-primary w-full">Record Payment</button>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
