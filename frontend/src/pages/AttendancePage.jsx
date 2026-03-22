import { useEffect, useState } from 'react'
import { attendanceAPI } from '../services/api'
import { Search, Filter, Download, ClipboardList } from 'lucide-react'
import { format } from 'date-fns'
import toast from 'react-hot-toast'

export default function AttendancePage() {
  const [records, setRecords]   = useState([])
  const [total, setTotal]       = useState(0)
  const [loading, setLoading]   = useState(true)
  const [page, setPage]         = useState(1)
  const [filters, setFilters]   = useState({ date: '', student_id: '' })
  const LIMIT = 20

  const fetchLogs = async (p = 1) => {
    setLoading(true)
    try {
      const params = { page: p, limit: LIMIT }
      if (filters.date)       params.date       = filters.date
      if (filters.student_id) params.student_id = filters.student_id
      const res = await attendanceAPI.getAll(params)
      setRecords(res.data.records)
      setTotal(res.data.total)
    } catch {
      toast.error('Failed to load logs')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { fetchLogs(page) }, [page])

  const handleFilter = (e) => {
    e.preventDefault()
    setPage(1)
    fetchLogs(1)
  }

  const exportCSV = () => {
    if (!records.length) { toast.error('No data to export'); return }
    const headers = ['Name', 'Student ID', 'Department', 'Date', 'Time', 'Status', 'Method']
    const rows = records.map(r => [r.name, r.student_id, r.department, r.date, r.time, r.status, r.method])
    const csv = [headers, ...rows].map(r => r.join(',')).join('\n')
    const blob = new Blob([csv], { type: 'text/csv' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url; a.download = `attendance_${filters.date || 'all'}.csv`; a.click()
    URL.revokeObjectURL(url)
    toast.success('CSV exported')
  }

  const totalPages = Math.ceil(total / LIMIT)

  return (
    <div className="space-y-5 max-w-7xl">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold" style={{ color: 'var(--color-text)' }}>Attendance Logs</h1>
          <p className="text-sm mt-0.5" style={{ color: 'var(--color-muted)' }}>{total} total records</p>
        </div>
        <button onClick={exportCSV} className="btn-ghost self-start sm:self-auto">
          <Download size={13} /> Export CSV
        </button>
      </div>

      {/* Filters */}
      <form onSubmit={handleFilter} className="card flex flex-wrap items-end gap-3">
        <div className="flex-1 min-w-36">
          <label className="block text-xs font-semibold mb-1.5 uppercase tracking-wider" style={{ color: 'var(--color-muted)' }}>Date</label>
          <input type="date" className="input" value={filters.date}
                 onChange={e => setFilters(f => ({ ...f, date: e.target.value }))} />
        </div>
        <div className="flex-1 min-w-36">
          <label className="block text-xs font-semibold mb-1.5 uppercase tracking-wider" style={{ color: 'var(--color-muted)' }}>Student ID</label>
          <input className="input" placeholder="e.g. CS001" value={filters.student_id}
                 onChange={e => setFilters(f => ({ ...f, student_id: e.target.value }))} />
        </div>
        <div className="flex gap-2">
          <button type="submit" className="btn-primary gap-2">
            <Filter size={13} /> Apply
          </button>
          <button type="button" className="btn-ghost" onClick={() => {
            setFilters({ date: '', student_id: '' })
            setPage(1)
            setTimeout(() => fetchLogs(1), 0)
          }}>
            Clear
          </button>
        </div>
      </form>

      {/* Table */}
      <div className="card p-0 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr style={{ background: 'rgba(37,162,107,0.05)', borderBottom: '1px solid var(--color-border)' }}>
                {['Student', 'ID', 'Department', 'Date', 'Time', 'Status', 'Method'].map(h => (
                  <th key={h} className="table-cell table-head text-left">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan={7} className="py-16 text-center">
                  <div className="w-7 h-7 rounded-full border-2 border-primary-500 border-t-transparent animate-spin mx-auto" />
                </td></tr>
              ) : records.length === 0 ? (
                <tr><td colSpan={7} className="py-16 text-center">
                  <div className="flex flex-col items-center gap-2">
                    <ClipboardList size={28} className="text-primary-800" />
                    <p className="text-sm" style={{ color: 'var(--color-muted)' }}>No records found</p>
                  </div>
                </td></tr>
              ) : records.map(rec => (
                <tr key={rec._id} className="table-row">
                  <td className="table-cell">
                    <span className="font-medium text-sm" style={{ color: 'var(--color-text)' }}>{rec.name}</span>
                  </td>
                  <td className="table-cell">
                    <span className="font-mono text-xs" style={{ color: 'var(--color-muted)' }}>{rec.student_id}</span>
                  </td>
                  <td className="table-cell text-xs" style={{ color: 'var(--color-muted)' }}>{rec.department || '—'}</td>
                  <td className="table-cell text-xs" style={{ color: 'var(--color-muted)' }}>{rec.date}</td>
                  <td className="table-cell">
                    <span className="font-mono text-xs" style={{ color: 'var(--color-muted)' }}>{rec.time}</span>
                  </td>
                  <td className="table-cell">
                    <span className={`badge-${rec.status}`}>● {rec.status}</span>
                  </td>
                  <td className="table-cell">
                    <span className="text-xs" style={{ color: 'var(--color-muted)' }}>
                      {rec.method === 'face_recognition' ? '🤖 Face' : '✏️ Manual'}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="flex items-center justify-between px-4 py-3 border-t" style={{ borderColor: 'var(--color-border)' }}>
            <p className="text-xs" style={{ color: 'var(--color-muted)' }}>
              Page {page} of {totalPages} ({total} records)
            </p>
            <div className="flex gap-1">
              <button onClick={() => setPage(p => Math.max(1, p-1))} disabled={page === 1} className="btn-ghost px-3 py-1.5 text-xs">←</button>
              {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                const p = Math.max(1, Math.min(totalPages - 4, page - 2)) + i
                return (
                  <button key={p} onClick={() => setPage(p)}
                    className="px-3 py-1.5 text-xs rounded-lg transition-all"
                    style={p === page
                      ? { background: 'rgba(37,162,107,0.2)', color: '#48be87', border: '1px solid rgba(37,162,107,0.3)' }
                      : { color: 'var(--color-muted)' }
                    }>{p}</button>
                )
              })}
              <button onClick={() => setPage(p => Math.min(totalPages, p+1))} disabled={page === totalPages} className="btn-ghost px-3 py-1.5 text-xs">→</button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
