import { useState, useEffect } from 'react'
import api from '../../services/api'
import LoadingSpinner from '../../components/shared/LoadingSpinner'
import toast from 'react-hot-toast'

export default function AdminSettings() {
  const [settings, setSettings] = useState(null)
  const [loading, setLoading] = useState(true)
  const [form, setForm] = useState({})

  useEffect(() => { loadSettings() }, [])

  async function loadSettings() {
    try {
      const res = await api.get('/settings')
      setSettings(res.data)
      setForm(res.data)
    } catch (err) {
      toast.error('Failed to load settings')
    } finally {
      setLoading(false)
    }
  }

  async function handleSubmit(e) {
    e.preventDefault()
    try {
      await api.put('/settings', form)
      toast.success('Settings updated')
      loadSettings()
    } catch (err) {
      toast.error('Failed to update')
    }
  }

  if (loading) return <LoadingSpinner />

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Super Admin Settings</h1>

      <form onSubmit={handleSubmit} className="card space-y-6 max-w-2xl">
        <div>
          <h2 className="text-lg font-semibold text-slate-900 dark:text-white mb-4">Business Information</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="col-span-2">
              <label className="block text-sm font-medium mb-1">Business Name</label>
              <input className="input-field" value={form.business_name || ''} onChange={e => setForm({...form, business_name: e.target.value})} />
            </div>
            <div className="col-span-2">
              <label className="block text-sm font-medium mb-1">Address</label>
              <textarea className="input-field" rows="2" value={form.address || ''} onChange={e => setForm({...form, address: e.target.value})} />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Phone</label>
              <input className="input-field" value={form.phone || ''} onChange={e => setForm({...form, phone: e.target.value})} />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Email</label>
              <input type="email" className="input-field" value={form.email || ''} onChange={e => setForm({...form, email: e.target.value})} />
            </div>
          </div>
        </div>

        <div>
          <h2 className="text-lg font-semibold text-slate-900 dark:text-white mb-4">Payment Details</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium mb-1">UPI ID</label>
              <input className="input-field" value={form.upi_id || ''} onChange={e => setForm({...form, upi_id: e.target.value})} />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Bank Name</label>
              <input className="input-field" value={form.bank_name || ''} onChange={e => setForm({...form, bank_name: e.target.value})} />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Account Number</label>
              <input className="input-field" value={form.bank_account || ''} onChange={e => setForm({...form, bank_account: e.target.value})} />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">IFSC Code</label>
              <input className="input-field" value={form.bank_ifsc || ''} onChange={e => setForm({...form, bank_ifsc: e.target.value})} />
            </div>
          </div>
        </div>

        <div>
          <h2 className="text-lg font-semibold text-slate-900 dark:text-white mb-4">Tax Settings</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="flex items-center gap-2">
                <input type="checkbox" checked={form.gst_enabled || false} onChange={e => setForm({...form, gst_enabled: e.target.checked})} className="rounded" />
                <span className="text-sm">Enable GST</span>
              </label>
            </div>
            {form.gst_enabled && (
              <>
                <div>
                  <label className="block text-sm font-medium mb-1">GST Number</label>
                  <input className="input-field" value={form.gst_number || ''} onChange={e => setForm({...form, gst_number: e.target.value})} />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">GST Percentage</label>
                  <input type="number" step="0.5" className="input-field" value={form.gst_percentage || 0} onChange={e => setForm({...form, gst_percentage: parseFloat(e.target.value)})} />
                </div>
              </>
            )}
          </div>
        </div>

        <div>
          <h2 className="text-lg font-semibold text-slate-900 dark:text-white mb-4">Invoice Settings</h2>
          <div>
            <label className="block text-sm font-medium mb-1">Invoice Footer</label>
            <textarea className="input-field" rows="3" value={form.invoice_footer || ''} onChange={e => setForm({...form, invoice_footer: e.target.value})} />
          </div>
        </div>

        <button type="submit" className="btn-primary">Save Settings</button>
      </form>
    </div>
  )
}
