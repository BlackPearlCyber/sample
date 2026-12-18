import { useState, useEffect } from 'react'
import api from '../../services/api'
import DataTable from '../../components/shared/DataTable'
import LoadingSpinner from '../../components/shared/LoadingSpinner'
import StatCard from '../../components/shared/StatCard'
import toast from 'react-hot-toast'
import { HiPlus, HiX, HiShoppingBag } from 'react-icons/hi'

const categories = ['cow_feed', 'medicine', 'electricity', 'transport', 'salary', 'maintenance', 'other']

export default function AdminExpenses() {
  const [expenses, setExpenses] = useState([])
  const [loading, setLoading] = useState(true)
  const [showForm, setShowForm] = useState(false)
  const [form, setForm] = useState({ category: 'other', amount: '', expense_date: new Date().toISOString().split('T')[0], description: '' })
  const [total, setTotal] = useState(0)

  useEffect(() => { loadData() }, [])

  async function loadData() {
    try {
      const res = await api.get('/expenses', { params: { limit: 500 } })
      setExpenses(res.data)
      setTotal(res.data.reduce((s, e) => s + e.amount, 0))
    } catch (err) {
      toast.error('Failed to load expenses')
    } finally {
      setLoading(false)
    }
  }

  async function handleSubmit(e) {
    e.preventDefault()
    try {
      await api.post('/expenses', { ...form, amount: parseFloat(form.amount) })
      toast.success('Expense recorded')
      setShowForm(false)
      loadData()
    } catch (err) {
      toast.error('Failed to record expense')
    }
  }

  const columns = [
    { key: 'category', label: 'Category', render: r => <span className="capitalize px-2 py-1 rounded-full text-xs bg-gray-100 dark:bg-slate-700">{r.category.replace('_', ' ')}</span> },
    { key: 'amount', label: 'Amount', render: r => <span className="font-semibold text-red-600">₹{r.amount.toLocaleString('en-IN')}</span> },
    { key: 'expense_date', label: 'Date' },
    { key: 'description', label: 'Description' },
  ]

  if (loading) return <LoadingSpinner />

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Expenses</h1>
        <button onClick={() => setShowForm(true)} className="btn-primary flex items-center gap-2"><HiPlus /> Add Expense</button>
      </div>

      <StatCard title="Total Expenses" value={total} icon={HiShoppingBag} color="red" prefix="₹" />

      <DataTable columns={columns} data={expenses} searchable />

      {showForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" onClick={() => setShowForm(false)}>
          <div className="bg-white dark:bg-slate-800 rounded-xl shadow-xl w-full max-w-md p-6" onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-xl font-bold">Add Expense</h2>
              <button onClick={() => setShowForm(false)} className="p-1 text-gray-500"><HiX className="w-6 h-6" /></button>
            </div>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium mb-1">Category</label>
                <select className="select-field" value={form.category} onChange={e => setForm({...form, category: e.target.value})}>
                  {categories.map(c => <option key={c} value={c}>{c.replace('_', ' ').toUpperCase()}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Amount (₹)</label>
                <input type="number" step="0.01" min="0" className="input-field" value={form.amount} onChange={e => setForm({...form, amount: e.target.value})} required />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Date</label>
                <input type="date" className="input-field" value={form.expense_date} onChange={e => setForm({...form, expense_date: e.target.value})} required />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Description</label>
                <textarea className="input-field" rows="2" value={form.description} onChange={e => setForm({...form, description: e.target.value})} />
              </div>
              <button type="submit" className="btn-primary w-full">Add Expense</button>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
