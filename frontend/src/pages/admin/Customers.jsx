import { useState, useEffect } from 'react'
import api from '../../services/api'
import DataTable from '../../components/shared/DataTable'
import LoadingSpinner from '../../components/shared/LoadingSpinner'
import toast from 'react-hot-toast'
import { HiPlus, HiPencil, HiTrash, HiX } from 'react-icons/hi'

const initialForm = { name: '', mobile: '', whatsapp: '', address: '', delivery_area: '', milk_type: 'cow', price_per_liter: 60, morning_quantity: 0, evening_quantity: 0, notes: '', username: '', password: '', email: '' }

export default function AdminCustomers() {
  const [customers, setCustomers] = useState([])
  const [loading, setLoading] = useState(true)
  const [showForm, setShowForm] = useState(false)
  const [editing, setEditing] = useState(null)
  const [form, setForm] = useState(initialForm)

  useEffect(() => { loadCustomers() }, [])

  async function loadCustomers() {
    try {
      const res = await api.get('/customers', { params: { limit: 200 } })
      setCustomers(res.data)
    } catch (err) {
      toast.error('Failed to load customers')
    } finally {
      setLoading(false)
    }
  }

  function openCreate() {
    setForm(initialForm)
    setEditing(null)
    setShowForm(true)
  }

  function openEdit(c) {
    setForm({ name: c.name, mobile: c.mobile, whatsapp: c.whatsapp || '', address: c.address || '', delivery_area: c.delivery_area || '', milk_type: c.milk_type, price_per_liter: c.price_per_liter, morning_quantity: c.morning_quantity, evening_quantity: c.evening_quantity, notes: c.notes || '', username: '', password: '', email: '' })
    setEditing(c)
    setShowForm(true)
  }

  async function handleSubmit(e) {
    e.preventDefault()
    try {
      if (editing) {
        await api.put(`/customers/${editing.id}`, form)
        toast.success('Customer updated')
      } else {
        await api.post('/customers', form)
        toast.success('Customer created')
      }
      setShowForm(false)
      loadCustomers()
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Operation failed')
    }
  }

  async function handleToggleActive(c) {
    try {
      await api.put(`/customers/${c.id}`, { is_active: !c.is_active })
      toast.success(c.is_active ? 'Customer disabled' : 'Customer activated')
      loadCustomers()
    } catch (err) {
      toast.error('Operation failed')
    }
  }

  async function handleDelete(id) {
    if (!confirm('Are you sure you want to delete this customer?')) return
    try {
      await api.delete(`/customers/${id}`)
      toast.success('Customer deleted')
      loadCustomers()
    } catch (err) {
      toast.error('Delete failed')
    }
  }

  const columns = [
    { key: 'customer_id', label: 'ID' },
    { key: 'name', label: 'Name' },
    { key: 'mobile', label: 'Mobile' },
    { key: 'delivery_area', label: 'Area' },
    { key: 'milk_type', label: 'Milk Type', render: r => <span className="capitalize">{r.milk_type}</span> },
    { key: 'price_per_liter', label: 'Price/L', render: r => `₹${r.price_per_liter}` },
    { key: 'is_active', label: 'Status', render: r => <span className={`px-2 py-1 text-xs rounded-full ${r.is_active ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>{r.is_active ? 'Active' : 'Inactive'}</span> },
    { key: 'actions', label: 'Actions', render: r => (
      <div className="flex gap-2">
        <button onClick={() => openEdit(r)} className="p-1.5 text-blue-600 hover:bg-blue-50 rounded"><HiPencil /></button>
        <button onClick={() => handleToggleActive(r)} className={`p-1.5 rounded ${r.is_active ? 'text-yellow-600 hover:bg-yellow-50' : 'text-green-600 hover:bg-green-50'}`}>{r.is_active ? 'Disable' : 'Enable'}</button>
        <button onClick={() => handleDelete(r.id)} className="p-1.5 text-red-600 hover:bg-red-50 rounded"><HiTrash /></button>
      </div>
    )},
  ]

  if (loading) return <LoadingSpinner />

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Customers</h1>
        <button onClick={openCreate} className="btn-primary flex items-center gap-2"><HiPlus className="w-5 h-5" /> Add Customer</button>
      </div>

      <DataTable columns={columns} data={customers} searchable />

      {showForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" onClick={() => setShowForm(false)}>
          <div className="bg-white dark:bg-slate-800 rounded-xl shadow-xl w-full max-w-lg max-h-[90vh] overflow-y-auto p-6" onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-xl font-bold text-slate-900 dark:text-white">{editing ? 'Edit Customer' : 'Add Customer'}</h2>
              <button onClick={() => setShowForm(false)} className="p-1 text-gray-500 hover:text-gray-700"><HiX className="w-6 h-6" /></button>
            </div>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="col-span-2"><label className="block text-sm font-medium mb-1">Name</label><input className="input-field" value={form.name} onChange={e => setForm({...form, name: e.target.value})} required /></div>
                {!editing && <div><label className="block text-sm font-medium mb-1">Username</label><input className="input-field" value={form.username} onChange={e => setForm({...form, username: e.target.value})} required /></div>}
                {!editing && <div><label className="block text-sm font-medium mb-1">Password</label><input type="password" className="input-field" value={form.password} onChange={e => setForm({...form, password: e.target.value})} required /></div>}
                <div><label className="block text-sm font-medium mb-1">Mobile</label><input className="input-field" value={form.mobile} onChange={e => setForm({...form, mobile: e.target.value})} required /></div>
                <div><label className="block text-sm font-medium mb-1">WhatsApp</label><input className="input-field" value={form.whatsapp} onChange={e => setForm({...form, whatsapp: e.target.value})} /></div>
                {!editing && <div className="col-span-2"><label className="block text-sm font-medium mb-1">Email</label><input type="email" className="input-field" value={form.email} onChange={e => setForm({...form, email: e.target.value})} placeholder="Optional" /></div>}
                <div className="col-span-2"><label className="block text-sm font-medium mb-1">Address</label><input className="input-field" value={form.address} onChange={e => setForm({...form, address: e.target.value})} /></div>
                <div><label className="block text-sm font-medium mb-1">Delivery Area</label><input className="input-field" value={form.delivery_area} onChange={e => setForm({...form, delivery_area: e.target.value})} /></div>
                <div><label className="block text-sm font-medium mb-1">Milk Type</label><select className="select-field" value={form.milk_type} onChange={e => setForm({...form, milk_type: e.target.value})}><option value="cow">Cow</option><option value="buffalo">Buffalo</option><option value="a2">A2</option><option value="mixed">Mixed</option></select></div>
                <div><label className="block text-sm font-medium mb-1">Price/Liter</label><input type="number" step="0.5" className="input-field" value={form.price_per_liter} onChange={e => setForm({...form, price_per_liter: parseFloat(e.target.value)})} /></div>
                <div><label className="block text-sm font-medium mb-1">Morning Qty (L)</label><input type="number" step="0.5" className="input-field" value={form.morning_quantity} onChange={e => setForm({...form, morning_quantity: parseFloat(e.target.value)})} /></div>
                <div><label className="block text-sm font-medium mb-1">Evening Qty (L)</label><input type="number" step="0.5" className="input-field" value={form.evening_quantity} onChange={e => setForm({...form, evening_quantity: parseFloat(e.target.value)})} /></div>
                <div className="col-span-2"><label className="block text-sm font-medium mb-1">Notes</label><textarea className="input-field" rows="2" value={form.notes} onChange={e => setForm({...form, notes: e.target.value})} /></div>
              </div>
              <div className="flex gap-3 pt-2">
                <button type="submit" className="btn-primary flex-1">{editing ? 'Update' : 'Create'}</button>
                <button type="button" onClick={() => setShowForm(false)} className="btn-secondary flex-1">Cancel</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
