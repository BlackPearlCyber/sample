import { useState, useEffect } from 'react'
import api from '../../services/api'
import LoadingSpinner from '../../components/shared/LoadingSpinner'
import { HiCheck } from 'react-icons/hi'

export default function CustomerNotifications() {
  const [notifications, setNotifications] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    api.get('/notifications', { params: { limit: 100 } })
      .then(res => setNotifications(res.data))
      .catch(() => {})
      .finally(() => setLoading(false))
  }, [])

  async function markRead(id) {
    try {
      await api.put(`/notifications/${id}/read`)
      setNotifications(prev => prev.map(n => n.id === id ? { ...n, is_read: true } : n))
    } catch (err) { console.error(err) }
  }

  async function markAllRead() {
    try {
      await api.put('/notifications/read-all')
      setNotifications(prev => prev.map(n => ({ ...n, is_read: true })))
    } catch (err) { console.error(err) }
  }

  if (loading) return <LoadingSpinner />

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Notifications</h1>
        <button onClick={markAllRead} className="btn-secondary text-sm">Mark All Read</button>
      </div>

      <div className="space-y-2">
        {notifications.map(n => (
          <div key={n.id} className={`card flex items-start justify-between gap-4 ${!n.is_read ? 'border-l-4 border-l-primary-500' : ''}`}>
            <div className="flex-1">
              <p className="font-medium text-slate-900 dark:text-white">{n.title}</p>
              <p className="text-sm text-gray-500 mt-1">{n.message}</p>
              <p className="text-xs text-gray-400 mt-2">{new Date(n.created_at).toLocaleString()}</p>
            </div>
            {!n.is_read && (
              <button onClick={() => markRead(n.id)} className="p-2 text-primary-600 hover:bg-primary-50 rounded-lg">
                <HiCheck className="w-5 h-5" />
              </button>
            )}
          </div>
        ))}
        {notifications.length === 0 && (
          <div className="card text-center text-gray-400 py-8">No notifications</div>
        )}
      </div>
    </div>
  )
}
