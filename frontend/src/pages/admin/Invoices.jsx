import { useState, useEffect } from 'react'
import api from '../../services/api'
import DataTable from '../../components/shared/DataTable'
import LoadingSpinner from '../../components/shared/LoadingSpinner'
import toast from 'react-hot-toast'
import { HiCash, HiX } from 'react-icons/hi'

const methods = ['cash', 'upi', 'bank_transfer', 'cheque']

export default function AdminInvoices() {
  const [invoices, setInvoices] = useState([])
  const [customers, setCustomers] = useState([])
  const [loading, setLoading] = useState(true)
  const [showGenerate, setShowGenerate] = useState(false)
  const [showMonthly, setShowMonthly] = useState(false)
  const [monthlyForm, setMonthlyForm] = useState({ year: new Date().getFullYear(), month: new Date().getMonth() + 1, gst_applicable: false })
  const [monthlyBusy, setMonthlyBusy] = useState(false)
  const [form, setForm] = useState({ customer_id: '', invoice_type: 'monthly', period_start: '', period_end: '', gst_applicable: false })
  const [settleInvoice, setSettleInvoice] = useState(null)
  const [settleForm, setSettleForm] = useState({ amount: '', payment_date: '', payment_method: 'cash', remarks: '' })

  useEffect(() => { loadData() }, [])

  async function loadData() {
    try {
      const [i, c] = await Promise.all([
        api.get('/invoices', { params: { limit: 200 } }),
        api.get('/customers', { params: { limit: 200 } })
      ])
      setInvoices(i.data)
      setCustomers(c.data)
    } catch (err) {
      toast.error('Failed to load data')
    } finally {
      setLoading(false)
    }
  }

  async function generateInvoice(e) {
    e.preventDefault()
    try {
      await api.post('/invoices/generate', {
        ...form,
        customer_id: parseInt(form.customer_id)
      })
      toast.success('Invoice generated')
      setShowGenerate(false)
      loadData()
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Generation failed')
    }
  }

  async function generateMonthlyInvoices(e) {
    e.preventDefault()
    setMonthlyBusy(true)
    try {
      const res = await api.post('/invoices/generate-monthly', null, {
        params: { year: monthlyForm.year, month: monthlyForm.month, gst_applicable: monthlyForm.gst_applicable }
      })
      toast.success(res.data.message)
      setShowMonthly(false)
      loadData()
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Monthly generation failed')
    } finally {
      setMonthlyBusy(false)
    }
  }

  function openSettle(invoice) {
    setSettleInvoice(invoice)
    setSettleForm({
      amount: invoice.pending_amount,
      payment_date: new Date().toISOString().split('T')[0],
      payment_method: 'cash',
      remarks: '',
    })
  }

  async function handleSettle(e) {
    e.preventDefault()
    if (!settleInvoice) return
    try {
      await api.post('/payments', {
        customer_id: settleInvoice.customer_id,
        invoice_id: settleInvoice.id,
        amount: parseFloat(settleForm.amount),
        payment_date: settleForm.payment_date,
        payment_method: settleForm.payment_method,
        remarks: settleForm.remarks || null,
      })
      toast.success(`Payment recorded for invoice ${settleInvoice.invoice_number}`)
      setSettleInvoice(null)
      loadData()
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Failed to record payment')
    }
  }

  async function downloadPdf(invoiceId) {
    try {
      const res = await api.get(`/invoices/${invoiceId}/pdf`, { responseType: 'blob' })
      const url = window.URL.createObjectURL(new Blob([res.data]))
      const a = document.createElement('a')
      a.href = url
      a.download = `invoice-${invoiceId}.pdf`
      a.click()
      URL.revokeObjectURL(url)
    } catch (err) {
      toast.error('Download failed')
    }
  }

  const columns = [
    { key: 'invoice_number', label: 'Invoice #' },
    { key: 'customer_name', label: 'Customer', render: r => { const c = customers.find(x => x.id === r.customer_id); return c?.name || 'N/A' } },
    { key: 'invoice_type', label: 'Type', render: r => <span className="capitalize">{r.invoice_type}</span> },
    { key: 'period_start', label: 'Period', render: r => `${r.period_start} - ${r.period_end}` },
    { key: 'total_with_gst', label: 'Amount', render: r => `₹${r.total_with_gst.toLocaleString('en-IN')}` },
    { key: 'paid_amount', label: 'Paid', render: r => `₹${r.paid_amount.toLocaleString('en-IN')}` },
    { key: 'pending_amount', label: 'Pending', render: r => <span className={`font-semibold ${r.pending_amount > 0 ? 'text-red-600' : 'text-green-600'}`}>₹{r.pending_amount.toLocaleString('en-IN')}</span> },
    { key: 'status', label: 'Status', render: r => <span className={`px-2 py-1 text-xs rounded-full capitalize ${r.status === 'paid' ? 'bg-green-100 text-green-700' : r.status === 'partial' ? 'bg-yellow-100 text-yellow-700' : 'bg-red-100 text-red-700'}`}>{r.status}</span> },
    { key: 'actions', label: 'Actions', render: r => <div className="flex items-center gap-2">
      {r.pending_amount > 0 && (
        <button onClick={() => openSettle(r)} className="inline-flex items-center gap-1 rounded bg-green-100 px-2.5 py-1 text-xs font-medium text-green-700 hover:bg-green-200">
          <HiCash className="h-3.5 w-3.5" /> Settle
        </button>
      )}
      <button onClick={() => downloadPdf(r.id)} className="text-primary-600 hover:underline text-sm">PDF</button>
    </div> },
  ]

  if (loading) return <LoadingSpinner />

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Invoices</h1>
        <div className="flex gap-2">
          <button onClick={() => setShowMonthly(true)} className="btn-secondary">Generate All Monthly</button>
          <button onClick={() => setShowGenerate(true)} className="btn-primary">Generate Invoice</button>
        </div>
      </div>

      <DataTable columns={columns} data={invoices} searchable />

      {showMonthly && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" onClick={() => setShowMonthly(false)}>
          <div className="bg-white dark:bg-slate-800 rounded-xl shadow-xl w-full max-w-md p-6" onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-xl font-bold">Generate All Monthly Invoices</h2>
              <button onClick={() => setShowMonthly(false)}><HiX className="w-6 h-6" /></button>
            </div>
            <form onSubmit={generateMonthlyInvoices} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium mb-1">Year</label>
                  <input type="number" min="2020" max="2100" className="input-field" value={monthlyForm.year} onChange={e => setMonthlyForm({...monthlyForm, year: parseInt(e.target.value)})} required />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">Month</label>
                  <select className="select-field" value={monthlyForm.month} onChange={e => setMonthlyForm({...monthlyForm, month: parseInt(e.target.value)})}>
                    {Array.from({ length: 12 }, (_, i) => (
                      <option key={i + 1} value={i + 1}>{new Date(2000, i).toLocaleString('en', { month: 'long' })}</option>
                    ))}
                  </select>
                </div>
              </div>
              <label className="flex items-center gap-2">
                <input type="checkbox" checked={monthlyForm.gst_applicable} onChange={e => setMonthlyForm({...monthlyForm, gst_applicable: e.target.checked})} className="rounded" />
                <span className="text-sm">Apply GST</span>
              </label>
              <button type="submit" disabled={monthlyBusy} className="btn-primary w-full">
                {monthlyBusy ? 'Generating...' : 'Generate All Monthly'}
              </button>
            </form>
          </div>
        </div>
      )}

      {showGenerate && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" onClick={() => setShowGenerate(false)}>
          <div className="bg-white dark:bg-slate-800 rounded-xl shadow-xl w-full max-w-md p-6" onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-xl font-bold">Generate Invoice</h2>
              <button onClick={() => setShowGenerate(false)}><HiX className="w-6 h-6" /></button>
            </div>
            <form onSubmit={generateInvoice} className="space-y-4">
              <div>
                <label className="block text-sm font-medium mb-1">Customer</label>
                <select className="select-field" value={form.customer_id} onChange={e => setForm({...form, customer_id: e.target.value})} required>
                  <option value="">Select</option>
                  {customers.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Invoice Type</label>
                <select className="select-field" value={form.invoice_type} onChange={e => setForm({...form, invoice_type: e.target.value})}>
                  <option value="daily">Daily</option>
                  <option value="weekly">Weekly</option>
                  <option value="monthly">Monthly</option>
                  <option value="yearly">Yearly</option>
                </select>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium mb-1">Start Date</label>
                  <input type="date" className="input-field" value={form.period_start} onChange={e => setForm({...form, period_start: e.target.value})} required />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">End Date</label>
                  <input type="date" className="input-field" value={form.period_end} onChange={e => setForm({...form, period_end: e.target.value})} required />
                </div>
              </div>
              <label className="flex items-center gap-2">
                <input type="checkbox" checked={form.gst_applicable} onChange={e => setForm({...form, gst_applicable: e.target.checked})} className="rounded" />
                <span className="text-sm">Apply GST</span>
              </label>
              <button type="submit" className="btn-primary w-full">Generate</button>
            </form>
          </div>
        </div>
      )}

      {settleInvoice && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" onClick={() => setSettleInvoice(null)}>
          <div className="bg-white dark:bg-slate-800 rounded-xl shadow-xl w-full max-w-md p-6" onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-xl font-bold">
                Settle Invoice <span className="text-sm font-normal text-gray-500">{settleInvoice.invoice_number}</span>
              </h2>
              <button onClick={() => setSettleInvoice(null)}><HiX className="w-6 h-6" /></button>
            </div>
            <form onSubmit={handleSettle} className="space-y-4">
              <div>
                <label className="block text-sm font-medium mb-1">Customer</label>
                <input className="input-field bg-gray-50 dark:bg-slate-700" value={customers.find(c => c.id === settleInvoice.customer_id)?.name || ''} disabled />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Pending Amount (₹)</label>
                <input className="input-field bg-gray-50 dark:bg-slate-700" value={`₹${settleInvoice.pending_amount.toLocaleString('en-IN')}`} disabled />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Amount (₹)</label>
                <input type="number" step="0.01" min="0" max={settleInvoice.pending_amount} className="input-field" value={settleForm.amount} onChange={e => setSettleForm({...settleForm, amount: e.target.value})} required />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Date</label>
                <input type="date" className="input-field" value={settleForm.payment_date} onChange={e => setSettleForm({...settleForm, payment_date: e.target.value})} required />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Method</label>
                <select className="select-field" value={settleForm.payment_method} onChange={e => setSettleForm({...settleForm, payment_method: e.target.value})}>
                  {methods.map(m => <option key={m} value={m}>{m.replace('_', ' ').toUpperCase()}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Remarks</label>
                <textarea className="input-field" rows="2" value={settleForm.remarks} onChange={e => setSettleForm({...settleForm, remarks: e.target.value})} />
              </div>
              <button type="submit" className="btn-primary w-full">Record Payment</button>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
