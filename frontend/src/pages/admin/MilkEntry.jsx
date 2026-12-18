import { useEffect, useMemo, useState } from 'react'
import api from '../../services/api'
import LoadingSpinner from '../../components/shared/LoadingSpinner'
import StatCard from '../../components/shared/StatCard'
import toast from 'react-hot-toast'
import {
  HiCalendar,
  HiCash,
  HiChartBar,
  HiChevronLeft,
  HiChevronRight,
  HiDocumentReport,
  HiDownload,
  HiExclamation,
  HiSearch,
  HiUsers,
} from 'react-icons/hi'

function toDateInputValue(value) {
  return new Date(value).toISOString().split('T')[0]
}

function shiftDate(dateString, days) {
  const date = new Date(dateString)
  date.setDate(date.getDate() + days)
  return toDateInputValue(date)
}

function formatLongDate(dateString) {
  return new Date(dateString).toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  })
}

function numberValue(value) {
  const parsed = Number.parseFloat(value)
  return Number.isFinite(parsed) ? parsed : 0
}

function createDraft(customer, entry) {
  return {
    id: entry?.id || null,
    customer_id: customer.id,
    morning_quantity: entry?.morning_quantity ?? customer.morning_quantity ?? 0,
    evening_quantity: entry?.evening_quantity ?? customer.evening_quantity ?? 0,
    extra_quantity: entry?.extra_quantity ?? 0,
    returned_quantity: entry?.returned_quantity ?? 0,
    notes: entry?.notes || '',
  }
}

function getDraftTotals(draft, rate) {
  const total = draft.morning_quantity + draft.evening_quantity + draft.extra_quantity - draft.returned_quantity
  return {
    total,
    amount: total * rate,
  }
}

function isDirtyDraft(draft, baseDraft) {
  return (
    draft.morning_quantity !== baseDraft.morning_quantity ||
    draft.evening_quantity !== baseDraft.evening_quantity ||
    draft.extra_quantity !== baseDraft.extra_quantity ||
    draft.returned_quantity !== baseDraft.returned_quantity ||
    draft.notes !== baseDraft.notes
  )
}

export default function AdminMilkEntry() {
  const [customers, setCustomers] = useState([])
  const [entries, setEntries] = useState({})
  const [draftEntries, setDraftEntries] = useState({})
  const [selectedDate, setSelectedDate] = useState(toDateInputValue(new Date()))
  const [searchTerm, setSearchTerm] = useState('')
  const [loading, setLoading] = useState(true)
  const [savingAll, setSavingAll] = useState(false)
  const [rowSaving, setRowSaving] = useState({})
  const [dailyNote, setDailyNote] = useState('')

  useEffect(() => {
    loadCustomers()
  }, [])

  useEffect(() => {
    if (customers.length) {
      loadEntries()
      setDailyNote(localStorage.getItem(getNoteKey(selectedDate)) || '')
    }
  }, [selectedDate, customers])

  function getNoteKey(date) {
    return `milk-entry-note:${date}`
  }

  async function loadCustomers() {
    try {
      const res = await api.get('/customers', { params: { limit: 200 } })
      setCustomers(res.data.filter(customer => customer.is_active))
    } catch (err) {
      toast.error('Failed to load customers')
    } finally {
      setLoading(false)
    }
  }

  async function loadEntries() {
    try {
      const res = await api.get('/milk-entries', {
        params: { start_date: selectedDate, end_date: selectedDate, limit: 500 },
      })
      const entryMap = {}
      res.data.forEach(entry => {
        entryMap[entry.customer_id] = entry
      })
      setEntries(entryMap)

      const nextDrafts = {}
      customers.forEach(customer => {
        nextDrafts[customer.id] = createDraft(customer, entryMap[customer.id])
      })
      setDraftEntries(nextDrafts)
    } catch (err) {
      toast.error('Failed to load milk entries')
    }
  }

  const filteredCustomers = useMemo(() => {
    const term = searchTerm.trim().toLowerCase()
    if (!term) return customers
    return customers.filter(customer => (
      customer.name.toLowerCase().includes(term) ||
      customer.mobile.toLowerCase().includes(term) ||
      customer.customer_id.toLowerCase().includes(term)
    ))
  }, [customers, searchTerm])

  const summary = useMemo(() => {
    return filteredCustomers.reduce((acc, customer) => {
      const draft = draftEntries[customer.id] || createDraft(customer, entries[customer.id])
      const baseDraft = createDraft(customer, entries[customer.id])
      const { total, amount } = getDraftTotals(draft, customer.price_per_liter)
      acc.totalMilk += total
      acc.totalAmount += amount
      if (isDirtyDraft(draft, baseDraft)) {
        acc.unsavedRows += 1
        acc.unsavedAmount += amount
      }
      if (entries[customer.id]) {
        acc.savedRows += 1
      }
      return acc
    }, {
      totalMilk: 0,
      totalAmount: 0,
      unsavedRows: 0,
      unsavedAmount: 0,
      savedRows: 0,
    })
  }, [draftEntries, entries, filteredCustomers])

  function updateDraft(customerId, field, value) {
    setDraftEntries(current => {
      const existing = current[customerId]
      if (!existing) return current
      return {
        ...current,
        [customerId]: {
          ...existing,
          [field]: field === 'notes' ? value : numberValue(value),
        },
      }
    })
  }

  function resetDraft(customer) {
    setDraftEntries(current => ({
      ...current,
      [customer.id]: createDraft(customer, entries[customer.id]),
    }))
  }

  async function saveCustomerEntry(customer) {
    const draft = draftEntries[customer.id]
    if (!draft) return

    const payload = {
      customer_id: customer.id,
      entry_date: selectedDate,
      morning_quantity: draft.morning_quantity,
      evening_quantity: draft.evening_quantity,
      extra_quantity: draft.extra_quantity,
      returned_quantity: draft.returned_quantity,
      notes: draft.notes || null,
    }

    setRowSaving(current => ({ ...current, [customer.id]: true }))
    try {
      if (draft.id) {
        await api.put(`/milk-entries/${draft.id}`, payload)
      } else {
        await api.post('/milk-entries/create', payload)
      }
      await loadEntries()
      toast.success(`Saved ${customer.name}`)
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Failed to save entry')
    } finally {
      setRowSaving(current => ({ ...current, [customer.id]: false }))
    }
  }

  async function saveAllEntries() {
    setSavingAll(true)
    try {
      for (const customer of filteredCustomers) {
        const draft = draftEntries[customer.id]
        const baseDraft = createDraft(customer, entries[customer.id])
        if (!draft || !isDirtyDraft(draft, baseDraft)) continue

        const payload = {
          customer_id: customer.id,
          entry_date: selectedDate,
          morning_quantity: draft.morning_quantity,
          evening_quantity: draft.evening_quantity,
          extra_quantity: draft.extra_quantity,
          returned_quantity: draft.returned_quantity,
          notes: draft.notes || null,
        }

        if (draft.id) {
          await api.put(`/milk-entries/${draft.id}`, payload)
        } else {
          await api.post('/milk-entries/create', payload)
        }
      }
      await loadEntries()
      toast.success('Milk entries saved')
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Failed to save entries')
    } finally {
      setSavingAll(false)
    }
  }

  function exportCsv() {
    const rows = filteredCustomers.map(customer => {
      const draft = draftEntries[customer.id] || createDraft(customer, entries[customer.id])
      const totals = getDraftTotals(draft, customer.price_per_liter)
      return [
        customer.customer_id,
        customer.name,
        customer.mobile,
        draft.morning_quantity,
        draft.evening_quantity,
        draft.extra_quantity,
        draft.returned_quantity,
        totals.total.toFixed(2),
        customer.price_per_liter,
        totals.amount.toFixed(2),
      ]
    })

    const csv = [
      ['Customer ID', 'Name', 'Mobile', 'Morning', 'Evening', 'Extra', 'Return', 'Total', 'Rate', 'Amount'].join(','),
      ...rows.map(row => row.join(',')),
    ].join('\n')

    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `milk-entry-${selectedDate}.csv`
    link.click()
    URL.revokeObjectURL(url)
  }

  function saveDailyNote() {
    localStorage.setItem(getNoteKey(selectedDate), dailyNote)
    toast.success('Note saved for this day')
  }

  if (loading) return <LoadingSpinner />

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 xl:flex-row xl:items-start xl:justify-between">
        <div>
          <div className="flex items-center gap-3">
            <div className="rounded-xl bg-primary-100 p-3 text-primary-600 dark:bg-primary-900/30 dark:text-primary-400">
              <HiDocumentReport className="h-6 w-6" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Daily Milk Entry</h1>
              <p className="text-sm text-gray-500 dark:text-gray-400">Record milk distribution for a selected day with draft editing and one-click save.</p>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 self-start xl:justify-end">
          <div className="flex items-center gap-2 rounded-xl border border-gray-200 bg-white px-3 py-2 shadow-sm dark:border-slate-700 dark:bg-slate-800">
            <HiCalendar className="h-5 w-5 text-gray-400" />
            <input type="date" value={selectedDate} onChange={e => setSelectedDate(e.target.value)} className="bg-transparent text-sm font-medium text-slate-900 outline-none dark:text-white" />
          </div>
          <button onClick={() => setSelectedDate(shiftDate(selectedDate, -1))} className="btn-secondary p-3"><HiChevronLeft className="h-5 w-5" /></button>
          <button onClick={() => setSelectedDate(shiftDate(selectedDate, 1))} className="btn-secondary p-3"><HiChevronRight className="h-5 w-5" /></button>
          <button onClick={() => setSelectedDate(toDateInputValue(new Date()))} className="btn-primary">Today</button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard title="Total Milk (L)" value={summary.totalMilk.toFixed(2)} subtitle={formatLongDate(selectedDate)} icon={HiChartBar} color="blue" />
        <StatCard title="Total Amount" value={summary.totalAmount.toFixed(2)} prefix="₹" subtitle="Current day value" icon={HiCash} color="green" />
        <StatCard title="Customers in View" value={filteredCustomers.length} subtitle={`${summary.savedRows} already saved`} icon={HiUsers} color="yellow" />
        <StatCard title="Unsaved Drafts" value={summary.unsavedRows} subtitle={`₹${summary.unsavedAmount.toFixed(2)} pending save`} icon={HiExclamation} color="purple" />
      </div>

      <div className="card space-y-4">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="relative max-w-md flex-1">
            <HiSearch className="absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-gray-400" />
            <input
              type="text"
              value={searchTerm}
              onChange={e => setSearchTerm(e.target.value)}
              placeholder="Search by customer name, mobile, or ID"
              className="input-field pl-10"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button onClick={exportCsv} className="btn-secondary flex items-center gap-2"><HiDownload className="h-5 w-5" /> Export</button>
            <button onClick={saveAllEntries} disabled={savingAll} className="btn-primary">
              {savingAll ? 'Saving...' : 'Save All'}
            </button>
          </div>
        </div>

        <div className="hidden xl:block overflow-x-auto">
          <table className="w-full min-w-[1100px]">
            <thead>
              <tr className="border-b border-gray-200 dark:border-slate-700">
                <th className="table-header text-left">Customer</th>
                <th className="table-header text-left">Phone</th>
                <th className="table-header text-left">Morning</th>
                <th className="table-header text-left">Evening</th>
                <th className="table-header text-left">Extra</th>
                <th className="table-header text-left">Return</th>
                <th className="table-header text-left">Total</th>
                <th className="table-header text-left">Rate</th>
                <th className="table-header text-left">Amount</th>
                <th className="table-header text-left">Status</th>
                <th className="table-header text-left">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 dark:divide-slate-700">
              {filteredCustomers.map(customer => {
                const draft = draftEntries[customer.id] || createDraft(customer, entries[customer.id])
                const baseDraft = createDraft(customer, entries[customer.id])
                const { total, amount } = getDraftTotals(draft, customer.price_per_liter)
                const dirty = isDirtyDraft(draft, baseDraft)
                const saved = Boolean(entries[customer.id]) && !dirty

                return (
                  <tr key={customer.id} className="hover:bg-gray-50 dark:hover:bg-slate-700/40">
                    <td className="table-cell">
                      <div>
                        <p className="font-medium text-slate-900 dark:text-white">{customer.name}</p>
                        <p className="text-xs text-gray-500">{customer.customer_id}</p>
                      </div>
                    </td>
                    <td className="table-cell">{customer.mobile}</td>
                    <td className="table-cell"><input type="number" step="0.5" className="input-field w-24 text-center" value={draft.morning_quantity} onChange={e => updateDraft(customer.id, 'morning_quantity', e.target.value)} /></td>
                    <td className="table-cell"><input type="number" step="0.5" className="input-field w-24 text-center" value={draft.evening_quantity} onChange={e => updateDraft(customer.id, 'evening_quantity', e.target.value)} /></td>
                    <td className="table-cell"><input type="number" step="0.5" className="input-field w-24 text-center" value={draft.extra_quantity} onChange={e => updateDraft(customer.id, 'extra_quantity', e.target.value)} /></td>
                    <td className="table-cell"><input type="number" step="0.25" className="input-field w-24 text-center" value={draft.returned_quantity} onChange={e => updateDraft(customer.id, 'returned_quantity', e.target.value)} /></td>
                    <td className="table-cell font-semibold">{total.toFixed(2)} L</td>
                    <td className="table-cell">₹{customer.price_per_liter}</td>
                    <td className="table-cell font-semibold text-primary-600">₹{amount.toFixed(2)}</td>
                    <td className="table-cell">
                      <span className={`rounded-full px-2 py-1 text-xs font-medium ${saved ? 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400' : dirty ? 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400' : 'bg-slate-100 text-slate-600 dark:bg-slate-700 dark:text-slate-300'}`}>
                        {saved ? 'Saved' : dirty ? 'Draft' : 'New'}
                      </span>
                    </td>
                    <td className="table-cell">
                      <div className="flex gap-2">
                        <button onClick={() => saveCustomerEntry(customer)} disabled={rowSaving[customer.id]} className="rounded-lg bg-primary-600 px-3 py-2 text-xs font-medium text-white hover:bg-primary-700 disabled:opacity-50">
                          {rowSaving[customer.id] ? 'Saving...' : 'Save'}
                        </button>
                        <button onClick={() => resetDraft(customer)} className="btn-secondary px-3 py-2 text-xs">Reset</button>
                      </div>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>

        <div className="space-y-4 xl:hidden">
          {filteredCustomers.map(customer => {
            const draft = draftEntries[customer.id] || createDraft(customer, entries[customer.id])
            const baseDraft = createDraft(customer, entries[customer.id])
            const { total, amount } = getDraftTotals(draft, customer.price_per_liter)
            const dirty = isDirtyDraft(draft, baseDraft)
            const saved = Boolean(entries[customer.id]) && !dirty

            return (
              <div key={customer.id} className="rounded-2xl border border-gray-200 bg-white p-4 dark:border-slate-700 dark:bg-slate-800">
                <div className="mb-4 flex items-start justify-between gap-3">
                  <div>
                    <p className="font-semibold text-slate-900 dark:text-white">{customer.name}</p>
                    <p className="text-xs text-gray-500">{customer.mobile}</p>
                  </div>
                  <span className={`rounded-full px-2 py-1 text-xs font-medium ${saved ? 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400' : dirty ? 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400' : 'bg-slate-100 text-slate-600 dark:bg-slate-700 dark:text-slate-300'}`}>
                    {saved ? 'Saved' : dirty ? 'Draft' : 'New'}
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div><label className="mb-1 block text-xs text-gray-500">Morning (L)</label><input type="number" step="0.5" className="input-field" value={draft.morning_quantity} onChange={e => updateDraft(customer.id, 'morning_quantity', e.target.value)} /></div>
                  <div><label className="mb-1 block text-xs text-gray-500">Evening (L)</label><input type="number" step="0.5" className="input-field" value={draft.evening_quantity} onChange={e => updateDraft(customer.id, 'evening_quantity', e.target.value)} /></div>
                  <div><label className="mb-1 block text-xs text-gray-500">Extra (L)</label><input type="number" step="0.5" className="input-field" value={draft.extra_quantity} onChange={e => updateDraft(customer.id, 'extra_quantity', e.target.value)} /></div>
                  <div><label className="mb-1 block text-xs text-gray-500">Return (L)</label><input type="number" step="0.25" className="input-field" value={draft.returned_quantity} onChange={e => updateDraft(customer.id, 'returned_quantity', e.target.value)} /></div>
                </div>

                <div className="mt-4 grid grid-cols-3 gap-3 rounded-xl bg-gray-50 p-3 text-center dark:bg-slate-900/60">
                  <div>
                    <p className="text-xs text-gray-500">Total</p>
                    <p className="font-semibold text-slate-900 dark:text-white">{total.toFixed(2)} L</p>
                  </div>
                  <div>
                    <p className="text-xs text-gray-500">Rate</p>
                    <p className="font-semibold text-slate-900 dark:text-white">₹{customer.price_per_liter}</p>
                  </div>
                  <div>
                    <p className="text-xs text-gray-500">Amount</p>
                    <p className="font-semibold text-primary-600">₹{amount.toFixed(2)}</p>
                  </div>
                </div>

                <div className="mt-4 flex gap-2">
                  <button onClick={() => saveCustomerEntry(customer)} disabled={rowSaving[customer.id]} className="btn-primary flex-1">{rowSaving[customer.id] ? 'Saving...' : 'Save Entry'}</button>
                  <button onClick={() => resetDraft(customer)} className="btn-secondary flex-1">Reset</button>
                </div>
              </div>
            )
          })}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-4">
        <div className="card xl:col-span-1">
          <h3 className="mb-4 text-lg font-semibold text-slate-900 dark:text-white">Day Summary</h3>
          <div className="space-y-2 text-sm text-gray-600 dark:text-gray-300">
            <div className="flex justify-between"><span>Date</span><span className="font-medium">{formatLongDate(selectedDate)}</span></div>
            <div className="flex justify-between"><span>Total Milk</span><span className="font-medium">{summary.totalMilk.toFixed(2)} L</span></div>
            <div className="flex justify-between"><span>Total Amount</span><span className="font-medium text-primary-600">₹{summary.totalAmount.toFixed(2)}</span></div>
            <div className="flex justify-between"><span>Visible Customers</span><span className="font-medium">{filteredCustomers.length}</span></div>
          </div>
        </div>

        <div className="card xl:col-span-1">
          <h3 className="mb-4 text-lg font-semibold text-slate-900 dark:text-white">Entry Status</h3>
          <div className="space-y-2 text-sm text-gray-600 dark:text-gray-300">
            <div className="flex justify-between"><span>Saved Rows</span><span className="font-medium text-green-600">{summary.savedRows}</span></div>
            <div className="flex justify-between"><span>Unsaved Rows</span><span className="font-medium text-amber-600">{summary.unsavedRows}</span></div>
            <div className="flex justify-between"><span>Unsaved Amount</span><span className="font-medium text-amber-600">₹{summary.unsavedAmount.toFixed(2)}</span></div>
          </div>
        </div>

        <div className="card xl:col-span-1">
          <h3 className="mb-4 text-lg font-semibold text-slate-900 dark:text-white">Quick Actions</h3>
          <div className="space-y-3">
            <button onClick={saveAllEntries} disabled={savingAll} className="btn-primary w-full">{savingAll ? 'Saving...' : 'Save All Entries'}</button>
            <button onClick={() => loadEntries()} className="btn-secondary w-full">Reset Drafts</button>
            <button onClick={exportCsv} className="w-full rounded-lg bg-green-600 px-4 py-2 font-medium text-white transition-colors hover:bg-green-700">Export Day Report</button>
          </div>
        </div>

        <div className="card xl:col-span-1">
          <h3 className="mb-4 text-lg font-semibold text-slate-900 dark:text-white">Daily Notes</h3>
          <textarea
            rows="5"
            value={dailyNote}
            onChange={e => setDailyNote(e.target.value)}
            placeholder="Add note for this day..."
            className="input-field"
          />
          <button onClick={saveDailyNote} className="btn-primary mt-3 w-full">Save Note</button>
        </div>
      </div>
    </div>
  )
}
