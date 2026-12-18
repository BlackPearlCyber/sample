import { useState } from 'react'
import api from '../../services/api'
import toast from 'react-hot-toast'
import { HiDownload, HiDocumentReport } from 'react-icons/hi'
import DataTable from '../../components/shared/DataTable'

export default function AdminReports() {
  const [reportType, setReportType] = useState('daily')
  const [startDate, setStartDate] = useState(new Date().toISOString().split('T')[0])
  const [endDate, setEndDate] = useState(new Date().toISOString().split('T')[0])
  const [reportData, setReportData] = useState(null)
  const [loading, setLoading] = useState(false)

  async function generateReport() {
    setLoading(true)
    try {
      const res = await api.post('/reports/generate', { report_type: reportType, start_date: startDate, end_date: endDate })
      setReportData(res.data)
    } catch (err) {
      toast.error('Failed to generate report')
    } finally {
      setLoading(false)
    }
  }

  async function exportExcel() {
    try {
      const res = await api.get('/reports/export/excel', {
        params: { start_date: startDate, end_date: endDate },
        responseType: 'blob'
      })
      const url = window.URL.createObjectURL(new Blob([res.data]))
      const a = document.createElement('a')
      a.href = url
      a.download = `milk_report_${startDate}_${endDate}.xlsx`
      a.click()
      URL.revokeObjectURL(url)
      toast.success('Excel exported')
    } catch (err) {
      toast.error('Export failed')
    }
  }

  const columns = [
    { key: 'date', label: 'Date' },
    { key: 'morning', label: 'Morning' },
    { key: 'evening', label: 'Evening' },
    { key: 'extra', label: 'Extra' },
    { key: 'returned', label: 'Returned' },
    { key: 'total', label: 'Total (L)' },
    { key: 'amount', label: 'Amount', render: r => `₹${r.amount.toFixed(2)}` },
  ]

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Reports</h1>

      <div className="card">
        <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
          <div>
            <label className="block text-sm font-medium mb-1">Report Type</label>
            <select className="select-field" value={reportType} onChange={e => setReportType(e.target.value)}>
              <option value="daily">Daily</option>
              <option value="weekly">Weekly</option>
              <option value="monthly">Monthly</option>
              <option value="yearly">Yearly</option>
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">Start Date</label>
            <input type="date" className="input-field" value={startDate} onChange={e => setStartDate(e.target.value)} />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">End Date</label>
            <input type="date" className="input-field" value={endDate} onChange={e => setEndDate(e.target.value)} />
          </div>
          <div className="flex items-end gap-2">
            <button onClick={generateReport} disabled={loading} className="btn-primary flex-1 flex items-center justify-center gap-2">
              <HiDocumentReport /> {loading ? 'Generating...' : 'Generate'}
            </button>
            <button onClick={exportExcel} className="btn-secondary p-2" title="Export Excel">
              <HiDownload className="w-5 h-5" />
            </button>
          </div>
        </div>
      </div>

      {reportData && (
        <div className="space-y-4">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <div className="card text-center">
              <p className="text-sm text-gray-500">Total Milk</p>
              <p className="text-xl font-bold">{reportData.total_milk_delivered.toFixed(2)} L</p>
            </div>
            <div className="card text-center">
              <p className="text-sm text-gray-500">Total Amount</p>
              <p className="text-xl font-bold text-primary-600">₹{reportData.total_amount.toFixed(2)}</p>
            </div>
            <div className="card text-center">
              <p className="text-sm text-gray-500">Payments Received</p>
              <p className="text-xl font-bold text-green-600">₹{reportData.total_payments_received.toFixed(2)}</p>
            </div>
            <div className="card text-center">
              <p className="text-sm text-gray-500">Net Profit</p>
              <p className={`text-xl font-bold ${reportData.net_profit >= 0 ? 'text-green-600' : 'text-red-600'}`}>₹{reportData.net_profit.toFixed(2)}</p>
            </div>
          </div>

          <DataTable columns={columns} data={reportData.entries || []} pageSize={20} />
        </div>
      )}
    </div>
  )
}
