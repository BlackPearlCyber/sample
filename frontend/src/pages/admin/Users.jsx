import { useEffect, useState } from 'react'
import api from '../../services/api'
import DataTable from '../../components/shared/DataTable'
import LoadingSpinner from '../../components/shared/LoadingSpinner'
import toast from 'react-hot-toast'
import { HiPlus, HiPencil, HiCog, HiX } from 'react-icons/hi'

const initialForm = { email: '', username: '', password: '', role: 'customer', customer_id: '' }

export default function AdminUsers() {
  const [users, setUsers] = useState([])
  const [customers, setCustomers] = useState([])
  const [loading, setLoading] = useState(true)
  const [showForm, setShowForm] = useState(false)
  const [showPasswordForm, setShowPasswordForm] = useState(false)
  const [editing, setEditing] = useState(null)
  const [passwordUser, setPasswordUser] = useState(null)
  const [form, setForm] = useState(initialForm)
  const [password, setPassword] = useState('')

  useEffect(() => { loadData() }, [])

  async function loadData() {
    try {
      const [usersRes, customersRes] = await Promise.all([
        api.get('/users'),
        api.get('/customers', { params: { limit: 200 } }),
      ])
      setUsers(usersRes.data)
      setCustomers(customersRes.data)
    } catch (err) {
      toast.error('Failed to load users')
    } finally {
      setLoading(false)
    }
  }

  function openCreate() {
    setEditing(null)
    setForm(initialForm)
    setShowForm(true)
  }

  function openEdit(user) {
    setEditing(user)
    setForm({
      email: user.email,
      username: user.username,
      password: '',
      role: user.role,
      customer_id: user.customer_id || '',
    })
    setShowForm(true)
  }

  function openPasswordReset(user) {
    setPasswordUser(user)
    setPassword('')
    setShowPasswordForm(true)
  }

  async function handleSubmit(e) {
    e.preventDefault()
    const payload = {
      email: form.email,
      username: form.username,
      role: form.role,
      customer_id: form.role === 'customer' && form.customer_id ? Number(form.customer_id) : null,
    }
    try {
      if (editing) {
        await api.put(`/users/${editing.id}`, payload)
        toast.success('User updated')
      } else {
        await api.post('/users', { ...payload, password: form.password })
        toast.success('User created')
      }
      setShowForm(false)
      loadData()
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Operation failed')
    }
  }

  async function handleToggleActive(user) {
    try {
      await api.put(`/users/${user.id}`, { is_active: !user.is_active })
      toast.success(user.is_active ? 'User deactivated' : 'User activated')
      loadData()
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Operation failed')
    }
  }

  async function handlePasswordReset(e) {
    e.preventDefault()
    try {
      await api.put(`/users/${passwordUser.id}/password`, { new_password: password })
      toast.success('Password reset')
      setShowPasswordForm(false)
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Reset failed')
    }
  }

  const columns = [
    { key: 'username', label: 'Username' },
    { key: 'email', label: 'Email' },
    { key: 'role', label: 'Role', render: row => <span className="capitalize">{row.role}</span> },
    { key: 'customer_name', label: 'Linked Customer', render: row => row.customer_name || '-' },
    { key: 'is_active', label: 'Status', render: row => <span className={`px-2 py-1 text-xs rounded-full ${row.is_active ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>{row.is_active ? 'Active' : 'Inactive'}</span> },
    { key: 'actions', label: 'Actions', render: row => (
      <div className="flex gap-2">
        <button onClick={() => openEdit(row)} className="p-1.5 text-blue-600 hover:bg-blue-50 rounded" title="Edit"><HiPencil /></button>
        <button onClick={() => openPasswordReset(row)} className="p-1.5 text-purple-600 hover:bg-purple-50 rounded" title="Reset Password"><HiCog /></button>
        <button onClick={() => handleToggleActive(row)} className={`p-1.5 rounded ${row.is_active ? 'text-yellow-600 hover:bg-yellow-50' : 'text-green-600 hover:bg-green-50'}`}>{row.is_active ? 'Disable' : 'Enable'}</button>
      </div>
    ) },
  ]

  if (loading) return <LoadingSpinner />

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white">User Management</h1>
        <button onClick={openCreate} className="btn-primary flex items-center gap-2"><HiPlus className="w-5 h-5" /> Add User</button>
      </div>

      <DataTable columns={columns} data={users} searchable />

      {showForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" onClick={() => setShowForm(false)}>
          <div className="bg-white dark:bg-slate-800 rounded-xl shadow-xl w-full max-w-lg max-h-[90vh] overflow-y-auto p-6" onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-xl font-bold text-slate-900 dark:text-white">{editing ? 'Edit User' : 'Add User'}</h2>
              <button onClick={() => setShowForm(false)} className="p-1 text-gray-500 hover:text-gray-700"><HiX className="w-6 h-6" /></button>
            </div>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium mb-1">Email</label>
                <input type="email" className="input-field" value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} required />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Username</label>
                <input className="input-field" value={form.username} onChange={e => setForm({ ...form, username: e.target.value })} required />
              </div>
              {!editing && (
                <div>
                  <label className="block text-sm font-medium mb-1">Password</label>
                  <input type="password" className="input-field" value={form.password} onChange={e => setForm({ ...form, password: e.target.value })} required />
                </div>
              )}
              <div>
                <label className="block text-sm font-medium mb-1">Role</label>
                <select className="select-field" value={form.role} onChange={e => setForm({ ...form, role: e.target.value, customer_id: e.target.value === 'customer' ? form.customer_id : '' })}>
                  <option value="customer">Customer</option>
                  <option value="admin">Admin</option>
                </select>
              </div>
              {form.role === 'customer' && (
                <div>
                  <label className="block text-sm font-medium mb-1">Linked Customer</label>
                  <select className="select-field" value={form.customer_id} onChange={e => setForm({ ...form, customer_id: e.target.value })}>
                    <option value="">None</option>
                    {customers.map(customer => <option key={customer.id} value={customer.id}>{customer.name}</option>)}
                  </select>
                </div>
              )}
              <div className="flex gap-3 pt-2">
                <button type="submit" className="btn-primary flex-1">{editing ? 'Update' : 'Create'}</button>
                <button type="button" onClick={() => setShowForm(false)} className="btn-secondary flex-1">Cancel</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showPasswordForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" onClick={() => setShowPasswordForm(false)}>
          <div className="bg-white dark:bg-slate-800 rounded-xl shadow-xl w-full max-w-md p-6" onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-xl font-bold text-slate-900 dark:text-white">Reset Password</h2>
              <button onClick={() => setShowPasswordForm(false)} className="p-1 text-gray-500 hover:text-gray-700"><HiX className="w-6 h-6" /></button>
            </div>
            <form onSubmit={handlePasswordReset} className="space-y-4">
              <p className="text-sm text-gray-500">Set a new password for <span className="font-medium text-slate-900 dark:text-white">{passwordUser?.username}</span>.</p>
              <div>
                <label className="block text-sm font-medium mb-1">New Password</label>
                <input type="password" className="input-field" value={password} onChange={e => setPassword(e.target.value)} required />
              </div>
              <div className="flex gap-3 pt-2">
                <button type="submit" className="btn-primary flex-1">Reset Password</button>
                <button type="button" onClick={() => setShowPasswordForm(false)} className="btn-secondary flex-1">Cancel</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
