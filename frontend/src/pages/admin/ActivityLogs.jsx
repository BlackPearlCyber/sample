import { useState, useEffect } from 'react'
import api from '../../services/api'
import LoadingSpinner from '../../components/shared/LoadingSpinner'

export default function AdminActivityLogs() {
  const [logs, setLogs] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    api.get('/activity-logs', { params: { limit: 200 } })
      .then(res => setLogs(res.data))
      .catch(() => {})
      .finally(() => setLoading(false))
  }, [])

  if (loading) return <LoadingSpinner />

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Activity Logs</h1>

      <div className="card overflow-x-auto">
        <table className="w-full">
          <thead>
            <tr className="border-b border-gray-200 dark:border-slate-700">
              <th className="table-header">Date/Time</th>
              <th className="table-header">Action</th>
              <th className="table-header">Resource</th>
              <th className="table-header">Details</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100 dark:divide-slate-700">
            {logs.map(log => (
              <tr key={log.id} className="hover:bg-gray-50 dark:hover:bg-slate-700/50">
                <td className="table-cell text-xs">{new Date(log.created_at).toLocaleString()}</td>
                <td className="table-cell"><span className="capitalize px-2 py-1 text-xs rounded-full bg-gray-100 dark:bg-slate-700">{log.action.replace(/_/g, ' ')}</span></td>
                <td className="table-cell text-xs">{log.resource_type} #{log.resource_id}</td>
                <td className="table-cell text-xs text-gray-500">{log.details || '-'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
