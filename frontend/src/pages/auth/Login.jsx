import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../../contexts/AuthContext'
import api from '../../services/api'
import toast from 'react-hot-toast'

export default function Login() {
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [businessName, setBusinessName] = useState('முத்து செல்வி பால் பண்ணை')
  const { login } = useAuth()
  const navigate = useNavigate()

  useEffect(() => {
    api.get('/settings').then(res => {
      if (res.data?.business_name) setBusinessName(res.data.business_name)
    }).catch(() => {})
  }, [])

  async function handleSubmit(e) {
    e.preventDefault()
    if (!username || !password) {
      toast.error('Please fill in all fields')
      return
    }
    setLoading(true)
    try {
      const data = await login(username, password)
      toast.success('Login successful!')
      navigate(data.role === 'admin' ? '/admin' : '/customer')
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Login failed')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-primary-50 to-milk-50 dark:from-slate-900 dark:to-slate-800 p-4">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <img src="/logo.png" alt="Logo" className="h-20 mx-auto mb-2 rounded-full" />
          <h1 className="text-3xl font-bold text-slate-900 dark:text-white">{businessName}</h1>
          <p className="text-gray-500 mt-2">Sign in to your account</p>
        </div>
        <form onSubmit={handleSubmit} className="card space-y-5">
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Username</label>
            <input
              type="text"
              value={username}
              onChange={e => setUsername(e.target.value)}
              className="input-field"
              placeholder="Enter username"
              autoFocus
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Password</label>
            <input
              type="password"
              value={password}
              onChange={e => setPassword(e.target.value)}
              className="input-field"
              placeholder="Enter password"
            />
          </div>
          <button type="submit" disabled={loading} className="btn-primary w-full py-3 text-lg">
            {loading ? 'Signing in...' : 'Sign In'}
          </button>
          <div className="text-center text-sm text-gray-500 dark:text-gray-400">
            <p>Admin: admin / Admin@123</p>
            <p>Customer: kumar / Customer@123</p>
          </div>
        </form>
      </div>
    </div>
  )
}
