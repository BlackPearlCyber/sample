import { useState, useEffect } from 'react'
import api from '../../services/api'
import LoadingSpinner from '../../components/shared/LoadingSpinner'
import toast from 'react-hot-toast'

export default function CustomerProfile() {
  const [profile, setProfile] = useState(null)
  const [loading, setLoading] = useState(true)
  const [passwords, setPasswords] = useState({ current_password: '', new_password: '' })

  useEffect(() => {
    api.get('/customers/customer/my-profile')
      .then(res => setProfile(res.data))
      .catch(() => toast.error('Failed to load profile'))
      .finally(() => setLoading(false))
  }, [])

  async function handlePasswordChange(e) {
    e.preventDefault()
    try {
      await api.put('/auth/change-password', passwords)
      toast.success('Password changed')
      setPasswords({ current_password: '', new_password: '' })
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Failed to change password')
    }
  }

  if (loading) return <LoadingSpinner />

  return (
    <div className="space-y-6 max-w-2xl">
      <h1 className="text-2xl font-bold text-slate-900 dark:text-white">My Profile</h1>

      {profile && (
        <div className="card space-y-4">
          <div className="flex items-center gap-4">
            <div className="w-20 h-20 rounded-full bg-primary-600 flex items-center justify-center text-3xl text-white font-bold">
              {profile.name.charAt(0)}
            </div>
            <div>
              <h2 className="text-xl font-bold text-slate-900 dark:text-white">{profile.name}</h2>
              <p className="text-sm text-gray-500">{profile.customer_id}</p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <p className="text-sm text-gray-500">Mobile</p>
              <p className="font-medium">{profile.mobile}</p>
            </div>
            <div>
              <p className="text-sm text-gray-500">WhatsApp</p>
              <p className="font-medium">{profile.whatsapp || '-'}</p>
            </div>
            <div className="col-span-2">
              <p className="text-sm text-gray-500">Address</p>
              <p className="font-medium">{profile.address || '-'}</p>
            </div>
            <div>
              <p className="text-sm text-gray-500">Delivery Area</p>
              <p className="font-medium">{profile.delivery_area || '-'}</p>
            </div>
            <div>
              <p className="text-sm text-gray-500">Milk Type</p>
              <p className="font-medium capitalize">{profile.milk_type}</p>
            </div>
            <div>
              <p className="text-sm text-gray-500">Price Per Liter</p>
              <p className="font-medium text-primary-600">₹{profile.price_per_liter}</p>
            </div>
            <div>
              <p className="text-sm text-gray-500">Morning Quantity</p>
              <p className="font-medium">{profile.morning_quantity} L</p>
            </div>
            <div>
              <p className="text-sm text-gray-500">Evening Quantity</p>
              <p className="font-medium">{profile.evening_quantity} L</p>
            </div>
          </div>
        </div>
      )}

      <div className="card">
        <h2 className="text-lg font-semibold text-slate-900 dark:text-white mb-4">Change Password</h2>
        <form onSubmit={handlePasswordChange} className="space-y-4 max-w-sm">
          <div>
            <label className="block text-sm font-medium mb-1">Current Password</label>
            <input type="password" className="input-field" value={passwords.current_password} onChange={e => setPasswords({...passwords, current_password: e.target.value})} required />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">New Password</label>
            <input type="password" className="input-field" value={passwords.new_password} onChange={e => setPasswords({...passwords, new_password: e.target.value})} required />
          </div>
          <button type="submit" className="btn-primary">Change Password</button>
        </form>
      </div>
    </div>
  )
}
