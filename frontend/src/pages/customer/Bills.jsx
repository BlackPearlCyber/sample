import { useState, useEffect } from 'react'
import api from '../../services/api'
import LoadingSpinner from '../../components/shared/LoadingSpinner'
import StatCard from '../../components/shared/StatCard'
import toast from 'react-hot-toast'
import { HiDownload, HiCash, HiX, HiDocumentReport, HiCheckCircle, HiClock, HiExclamationCircle, HiFilter } from 'react-icons/hi'

export default function CustomerBills() {
  const [invoices, setInvoices] = useState([])
  const [loading, setLoading] = useState(true)
  const [payNowInvoice, setPayNowInvoice] = useState(null)
  const [paymentInfo, setPaymentInfo] = useState(null)
  const [businessName, setBusinessName] = useState('முத்து செல்வி பால் பண்ணை')
  const [filterStatus, setFilterStatus] = useState('all')
  const [selectedIds, setSelectedIds] = useState(new Set())
  const [downloadingBulk, setDownloadingBulk] = useState(false)

  useEffect(() => {
    api.get('/settings').then(res => {
      if (res.data?.business_name) setBusinessName(res.data.business_name)
    }).catch(() => {})
    api.get('/invoices/my-invoices')
      .then(res => setInvoices(res.data))
      .catch(() => toast.error('Failed to load'))
      .finally(() => setLoading(false))
  }, [])

  const filteredInvoices = invoices.filter(inv => {
    if (filterStatus === 'all') return true
    return inv.status === filterStatus
  })

  function toggleSelect(id) {
    setSelectedIds(prev => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  function toggleSelectAll() {
    const currentFilteredIds = filteredInvoices.map(i => i.id)
    const allSelected = currentFilteredIds.every(id => selectedIds.has(id))
    if (allSelected) {
      setSelectedIds(prev => {
        const next = new Set(prev)
        currentFilteredIds.forEach(id => next.delete(id))
        return next
      })
    } else {
      setSelectedIds(prev => {
        const next = new Set(prev)
        currentFilteredIds.forEach(id => next.add(id))
        return next
      })
    }
  }

  async function downloadSelected() {
    if (selectedIds.size === 0) return
    setDownloadingBulk(true)
    try {
      const res = await api.post('/invoices/bulk-pdf', { invoice_ids: Array.from(selectedIds) }, { responseType: 'blob' })
      const url = window.URL.createObjectURL(new Blob([res.data]))
      const a = document.createElement('a')
      a.href = url
      a.download = 'Invoices_Combined.pdf'
      a.click()
      URL.revokeObjectURL(url)
    } catch (err) {
      toast.error('Download failed')
    } finally {
      setDownloadingBulk(false)
    }
  }

  async function openPayNow(invoice) {
    setPayNowInvoice(invoice)
    try {
      const res = await api.get('/settings')
      setPaymentInfo(res.data)
    } catch {
      setPaymentInfo(null)
    }
  }

  function filenameFromHeaders(res) {
    const cd = res.headers?.['content-disposition']
    if (cd) {
      const m = cd.match(/filename\*?=(?:UTF-8'')?["']?([^"'\s;]+)/i)
      if (m) return m[1]
    }
    return null
  }

  async function downloadPdf(inv) {
    try {
      const res = await api.get(`/invoices/${inv.id}/pdf`, { responseType: 'blob' })
      const url = window.URL.createObjectURL(new Blob([res.data]))
      const a = document.createElement('a')
      a.href = url
      a.download = filenameFromHeaders(res) || `Invoice_${inv.invoice_number}.pdf`
      a.click()
      URL.revokeObjectURL(url)
    } catch (err) {
      toast.error('Download failed')
    }
  }

  const totalAmount = invoices.reduce((s, i) => s + i.total_with_gst, 0)
  const totalPaid = invoices.reduce((s, i) => s + i.paid_amount, 0)
  const totalPending = invoices.reduce((s, i) => s + i.pending_amount, 0)
  const paidCount = invoices.filter(i => i.status === 'paid').length

  const statusStyles = {
    paid: 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400',
    partial: 'bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-400',
    pending: 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400',
  }

  const filterTabs = [
    { key: 'all', label: 'All', color: 'slate' },
    { key: 'pending', label: 'Pending', color: 'red' },
    { key: 'partial', label: 'Partial', color: 'yellow' },
    { key: 'paid', label: 'Settled', color: 'green' },
  ]

  if (loading) return <LoadingSpinner />

  return (
    <div className="space-y-6">
      <div>
        <div className="flex items-center gap-3">
          <img src="/logo.png" alt="Logo" className="h-10 w-10 object-cover rounded-full" />
          <div>
            <h1 className="text-2xl font-bold text-slate-900 dark:text-white">{businessName}</h1>
            <p className="text-sm text-gray-500 dark:text-gray-400">View and manage your invoices</p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard title="Total Bills" value={invoices.length} icon={HiDocumentReport} color="primary" />
        <StatCard title="Total Amount" value={totalAmount} icon={HiCash} color="purple" prefix="₹" />
        <StatCard title="Total Paid" value={totalPaid} icon={HiCheckCircle} color="green" prefix="₹" />
        <StatCard title="Pending" value={totalPending} icon={HiExclamationCircle} color="red" prefix="₹" />
      </div>

      <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3">
        <div className="flex items-center gap-1.5 bg-gray-100 dark:bg-slate-800 rounded-lg p-1">
          <HiFilter className="w-4 h-4 text-gray-400 ml-1.5" />
          {filterTabs.map(tab => (
            <button
              key={tab.key}
              onClick={() => { setFilterStatus(tab.key); setSelectedIds(new Set()) }}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors ${
                filterStatus === tab.key
                  ? tab.key === 'all' ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-sm'
                    : tab.key === 'pending' ? 'bg-red-500 text-white shadow-sm'
                    : tab.key === 'partial' ? 'bg-yellow-500 text-white shadow-sm'
                    : 'bg-green-500 text-white shadow-sm'
                  : 'text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-300'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {selectedIds.size > 0 && (
          <div className="flex items-center gap-2 ml-auto">
            <span className="text-sm text-gray-500 dark:text-gray-400">
              {selectedIds.size} selected
            </span>
            <button
              onClick={downloadSelected}
              disabled={downloadingBulk}
              className="inline-flex items-center gap-1.5 rounded-lg bg-primary-600 px-4 py-2 text-sm font-medium text-white hover:bg-primary-700 transition-colors shadow-sm disabled:opacity-50"
            >
              <HiDownload className="h-4 w-4" />
              {downloadingBulk ? 'Downloading...' : 'Download Selected'}
            </button>
            <button
              onClick={() => setSelectedIds(new Set())}
              className="text-sm text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-300"
            >
              Clear
            </button>
          </div>
        )}
      </div>

      {invoices.length === 0 ? (
        <div className="card flex flex-col items-center justify-center py-16 text-center">
          <HiDocumentReport className="w-16 h-16 text-gray-300 dark:text-gray-600 mb-4" />
          <p className="text-lg font-medium text-gray-500 dark:text-gray-400">No bills found</p>
          <p className="text-sm text-gray-400 dark:text-gray-500 mt-1">Your invoices will appear here once generated</p>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <label className="flex items-center gap-1.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={filteredInvoices.length > 0 && filteredInvoices.every(i => selectedIds.has(i.id))}
                  onChange={toggleSelectAll}
                  className="rounded border-gray-300 dark:border-slate-600 text-primary-600 focus:ring-primary-500"
                />
                <span className="text-sm text-gray-500 dark:text-gray-400">Select all</span>
              </label>
            </div>
            <p className="text-sm text-gray-500 dark:text-gray-400">
              {filteredInvoices.length} of {invoices.length} invoice{invoices.length !== 1 && 's'} · {paidCount} paid
            </p>
          </div>

          {filteredInvoices.length === 0 ? (
            <div className="card flex flex-col items-center justify-center py-12 text-center">
              <HiFilter className="w-12 h-12 text-gray-300 dark:text-gray-600 mb-3" />
              <p className="text-base font-medium text-gray-500 dark:text-gray-400">
                No {filterStatus !== 'all' ? filterStatus : ''} invoices
              </p>
              <button
                onClick={() => setFilterStatus('all')}
                className="text-sm text-primary-600 hover:text-primary-700 mt-1"
              >
                Clear filter
              </button>
            </div>
          ) : (
            filteredInvoices.map(inv => (
              <div key={inv.id} className="card hover:shadow-md transition-shadow">
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                  <div className="flex items-start gap-3 flex-1 min-w-0">
                    <div className="pt-1">
                      <input
                        type="checkbox"
                        checked={selectedIds.has(inv.id)}
                        onChange={() => toggleSelect(inv.id)}
                        className="rounded border-gray-300 dark:border-slate-600 text-primary-600 focus:ring-primary-500"
                      />
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-3 flex-wrap">
                        <h3 className="text-lg font-semibold text-slate-900 dark:text-white capitalize">{inv.invoice_type} Bill</h3>
                        <span className={`px-2.5 py-0.5 text-xs font-medium rounded-full capitalize ${statusStyles[inv.status] || 'bg-gray-100 text-gray-700'}`}>
                          {inv.status}
                        </span>
                      </div>
                      <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">{inv.invoice_number}</p>
                      <p className="text-xs text-gray-400 dark:text-gray-500 mt-0.5">
                        <HiClock className="inline w-3.5 h-3.5 mr-1" />
                        {inv.period_start} to {inv.period_end}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3 sm:gap-6 ml-8 lg:ml-0">
                    <div className="text-left sm:text-right">
                      <p className="text-xl font-bold text-slate-900 dark:text-white">₹{inv.total_with_gst.toLocaleString('en-IN')}</p>
                      <div className="flex items-center gap-2 text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                        <span>Paid: <span className="font-medium text-green-600 dark:text-green-400">₹{inv.paid_amount.toLocaleString('en-IN')}</span></span>
                        <span className="text-gray-300 dark:text-gray-600">|</span>
                        <span>Pending: <span className="font-medium text-red-600 dark:text-red-400">₹{inv.pending_amount.toLocaleString('en-IN')}</span></span>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      {inv.pending_amount > 0 && (
                        <button
                          onClick={() => openPayNow(inv)}
                          className="inline-flex items-center gap-1.5 rounded-lg bg-green-600 px-4 py-2 text-sm font-medium text-white hover:bg-green-700 transition-colors shadow-sm"
                        >
                          <HiCash className="h-4 w-4" /> Pay Now
                        </button>
                      )}
                      <button
                        onClick={() => downloadPdf(inv)}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-gray-300 dark:border-slate-600 px-3 py-2 text-sm font-medium text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-slate-700 transition-colors"
                        title="Download PDF"
                      >
                        <HiDownload className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                </div>

                <div className="mt-4 w-full bg-gray-100 dark:bg-slate-700 rounded-full h-2 overflow-hidden">
                  <div
                    className="h-full rounded-full transition-all duration-500"
                    style={{
                      width: `${Math.min((inv.paid_amount / inv.total_with_gst) * 100, 100)}%`,
                      background: inv.status === 'paid' ? '#16a34a' : inv.status === 'partial' ? '#ca8a04' : '#dc2626',
                    }}
                  />
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {payNowInvoice && paymentInfo && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" onClick={() => { setPayNowInvoice(null); setPaymentInfo(null) }}>
          <div className="bg-white dark:bg-slate-800 rounded-2xl shadow-2xl w-full max-w-md p-0 overflow-hidden" onClick={e => e.stopPropagation()}>
            <div className="bg-primary-600 px-6 py-4">
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-bold text-white">Pay Now</h2>
                <button onClick={() => { setPayNowInvoice(null); setPaymentInfo(null) }} className="text-white/80 hover:text-white transition-colors">
                  <HiX className="w-5 h-5" />
                </button>
              </div>
            </div>

            <div className="p-6 space-y-6">
              <div className="bg-gray-50 dark:bg-slate-700/50 rounded-xl px-4 py-3 flex items-center justify-between">
                <div>
                  <p className="text-xs text-gray-500 dark:text-gray-400">Invoice</p>
                  <p className="text-sm font-semibold text-slate-900 dark:text-white">{payNowInvoice.invoice_number}</p>
                </div>
                <div className="text-right">
                  <p className="text-xs text-gray-500 dark:text-gray-400">Pending Amount</p>
                  <p className="text-xl font-bold text-red-600">₹{payNowInvoice.pending_amount.toLocaleString('en-IN')}</p>
                </div>
              </div>

              {paymentInfo.upi_id || paymentInfo.bank_name || paymentInfo.bank_account ? (
                <div className="space-y-3">
                  <p className="text-sm font-medium text-slate-900 dark:text-white">Bank Details</p>
                  <div className="rounded-xl border border-gray-200 dark:border-slate-700 divide-y divide-gray-200 dark:divide-slate-700">
                    {paymentInfo.upi_id && (
                      <div className="flex items-center justify-between px-4 py-3">
                        <span className="text-sm text-gray-500">UPI ID</span>
                        <span className="text-sm font-semibold text-slate-900 dark:text-white font-mono">{paymentInfo.upi_id}</span>
                      </div>
                    )}
                    {paymentInfo.bank_name && (
                      <div className="flex items-center justify-between px-4 py-3">
                        <span className="text-sm text-gray-500">Bank</span>
                        <span className="text-sm font-semibold text-slate-900 dark:text-white">{paymentInfo.bank_name}</span>
                      </div>
                    )}
                    {paymentInfo.bank_account && (
                      <div className="flex items-center justify-between px-4 py-3">
                        <span className="text-sm text-gray-500">Account No.</span>
                        <span className="text-sm font-semibold text-slate-900 dark:text-white font-mono">{paymentInfo.bank_account}</span>
                      </div>
                    )}
                    {paymentInfo.bank_ifsc && (
                      <div className="flex items-center justify-between px-4 py-3">
                        <span className="text-sm text-gray-500">IFSC Code</span>
                        <span className="text-sm font-semibold text-slate-900 dark:text-white font-mono">{paymentInfo.bank_ifsc}</span>
                      </div>
                    )}
                  </div>
                </div>
              ) : (
                <div className="bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-800 rounded-xl px-4 py-3 text-center">
                  <p className="text-sm text-yellow-700 dark:text-yellow-400">No payment details configured yet. Contact the admin.</p>
                </div>
              )}

              <div className="bg-blue-50 dark:bg-blue-900/20 rounded-xl px-4 py-3">
                <p className="text-xs text-blue-700 dark:text-blue-400 text-center">
                  After making the payment, the admin will update the records.
                </p>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
