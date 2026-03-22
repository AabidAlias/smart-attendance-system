import { useEffect, useState } from 'react'
import { attendanceAPI, studentsAPI } from '../services/api'
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, PieChart, Pie, Cell, Legend
} from 'recharts'
import { BarChart3, Search, TrendingUp, User } from 'lucide-react'
import { format, parseISO, startOfMonth, endOfMonth } from 'date-fns'
import toast from 'react-hot-toast'

const COLORS = ['#25a26b', '#f87171', '#fbbf24', '#60a5fa']

const CustomTooltip = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null
  return (
    <div className="rounded-xl px-3 py-2 text-xs" style={{ background: '#172110', border: '1px solid rgba(37,162,107,0.3)' }}>
      <p style={{ color: 'var(--color-muted)' }}>{label}</p>
      <p className="font-semibold mt-0.5" style={{ color: '#48be87' }}>{payload[0].value} present</p>
    </div>
  )
}

export default function ReportsPage() {
  const [stats, setStats]           = useState(null)
  const [students, setStudents]     = useState([])
  const [selectedStudent, setSel]   = useState('')
  const [studentReport, setReport]  = useState(null)
  const [reportMonth, setMonth]     = useState(format(new Date(), 'yyyy-MM'))
  const [loading, setLoading]       = useState(true)
  const [repLoading, setRepLoading] = useState(false)

  useEffect(() => {
    Promise.all([
      attendanceAPI.getStats().then(r => { setStats(r.data); setLoading(false) }),
      studentsAPI.getAll().then(r => setStudents(r.data.students)),
    ]).catch(() => toast.error('Failed to load report data'))
  }, [])

  const fetchStudentReport = async () => {
    if (!selectedStudent) { toast.error('Select a student'); return }
    setRepLoading(true)
    try {
      const [yr, mo] = reportMonth.split('-')
      const res = await attendanceAPI.getReport(selectedStudent, { month: mo, year: yr })
      setReport(res.data)
    } catch {
      toast.error('Failed to load student report')
    } finally {
      setRepLoading(false)
    }
  }

  // Build monthly bar data
  const monthlyBarData = (stats?.monthlyData || []).map(d => ({
    date:  format(parseISO(d.date), 'MMM d'),
    count: d.count,
  }))

  // Dept breakdown for pie
  const deptMap = {}
  students.forEach(s => { deptMap[s.department] = (deptMap[s.department] || 0) + 1 })
  const deptData = Object.entries(deptMap).map(([name, value]) => ({ name, value }))

  if (loading) return (
    <div className="flex items-center justify-center h-64">
      <div className="w-8 h-8 rounded-full border-2 border-primary-500 border-t-transparent animate-spin" />
    </div>
  )

  return (
    <div className="space-y-5 max-w-7xl">
      <div>
        <h1 className="text-xl font-bold" style={{ color: 'var(--color-text)' }}>Reports & Analytics</h1>
        <p className="text-sm mt-0.5" style={{ color: 'var(--color-muted)' }}>Attendance trends and student performance</p>
      </div>

      {/* Summary cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: 'Total Students',  value: stats?.stats?.totalStudents ?? 0,    color: '#25a26b' },
          { label: 'Today Present',   value: stats?.stats?.todayAttendance ?? 0,  color: '#48be87' },
          { label: 'Today Rate',      value: `${stats?.stats?.attendanceRate ?? 0}%`, color: '#7dd8ac' },
          { label: 'All-time Records',value: stats?.stats?.totalRecords ?? 0,     color: '#25a26b' },
        ].map(c => (
          <div key={c.label} className="card text-center">
            <p className="text-2xl font-bold" style={{ color: c.color }}>{c.value}</p>
            <p className="text-xs mt-1" style={{ color: 'var(--color-muted)' }}>{c.label}</p>
          </div>
        ))}
      </div>

      {/* Charts row */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-5">

        {/* Bar chart */}
        <div className="xl:col-span-2 card">
          <div className="flex items-center gap-2 mb-5">
            <TrendingUp size={15} className="text-primary-400" />
            <h2 className="text-sm font-semibold" style={{ color: 'var(--color-text)' }}>Daily Attendance — Last 30 Days</h2>
          </div>
          <ResponsiveContainer width="100%" height={240}>
            <BarChart data={monthlyBarData} margin={{ top: 5, right: 5, left: -20, bottom: 5 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(37,162,107,0.08)" />
              <XAxis dataKey="date" tick={{ fill: '#7aad91', fontSize: 10 }} tickLine={false} axisLine={false} interval="preserveStartEnd" />
              <YAxis tick={{ fill: '#7aad91', fontSize: 10 }} tickLine={false} axisLine={false} allowDecimals={false} />
              <Tooltip content={<CustomTooltip />} />
              <Bar dataKey="count" fill="#25a26b" radius={[4,4,0,0]} maxBarSize={32} />
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* Pie chart — department breakdown */}
        <div className="card">
          <div className="flex items-center gap-2 mb-5">
            <BarChart3 size={15} className="text-primary-400" />
            <h2 className="text-sm font-semibold" style={{ color: 'var(--color-text)' }}>Students by Dept</h2>
          </div>
          {deptData.length ? (
            <ResponsiveContainer width="100%" height={240}>
              <PieChart>
                <Pie data={deptData} dataKey="value" nameKey="name" cx="50%" cy="50%"
                     innerRadius={55} outerRadius={85} paddingAngle={3}>
                  {deptData.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                </Pie>
                <Tooltip formatter={(v, n) => [v, n]} contentStyle={{ background: '#172110', border: '1px solid rgba(37,162,107,0.3)', borderRadius: '10px', fontSize: '11px' }} />
                <Legend wrapperStyle={{ fontSize: '11px', color: 'var(--color-muted)' }} />
              </PieChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-48 flex items-center justify-center text-xs" style={{ color: 'var(--color-muted)' }}>No student data</div>
          )}
        </div>
      </div>

      {/* Individual student report */}
      <div className="card">
        <div className="flex items-center gap-2 mb-4">
          <User size={15} className="text-primary-400" />
          <h2 className="text-sm font-semibold" style={{ color: 'var(--color-text)' }}>Individual Student Report</h2>
        </div>

        <div className="flex flex-wrap items-end gap-3 mb-5">
          <div className="flex-1 min-w-48">
            <label className="block text-xs font-semibold mb-1.5 uppercase tracking-wider" style={{ color: 'var(--color-muted)' }}>Student</label>
            <select className="input" value={selectedStudent} onChange={e => setSel(e.target.value)}>
              <option value="">— Select student —</option>
              {students.map(s => <option key={s._id} value={s.student_id}>{s.name} ({s.student_id})</option>)}
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1.5 uppercase tracking-wider" style={{ color: 'var(--color-muted)' }}>Month</label>
            <input type="month" className="input" value={reportMonth} onChange={e => setMonth(e.target.value)} />
          </div>
          <button onClick={fetchStudentReport} className="btn-primary" disabled={repLoading}>
            <Search size={13} /> {repLoading ? 'Loading…' : 'Generate'}
          </button>
        </div>

        {studentReport && (
          <div className="animate-slide-up">
            {/* Student info */}
            <div className="flex items-center gap-3 p-4 rounded-xl mb-4"
                 style={{ background: 'rgba(37,162,107,0.07)', border: '1px solid rgba(37,162,107,0.15)' }}>
              <div className="w-10 h-10 rounded-xl flex items-center justify-center text-sm font-bold"
                   style={{ background: 'rgba(37,162,107,0.15)', color: '#48be87' }}>
                {studentReport.student?.name?.[0] || '?'}
              </div>
              <div>
                <p className="text-sm font-semibold" style={{ color: 'var(--color-text)' }}>{studentReport.student?.name}</p>
                <p className="text-xs" style={{ color: 'var(--color-muted)' }}>{studentReport.student?.department} · {studentReport.student?.student_id}</p>
              </div>
              <div className="ml-auto text-right">
                <p className="text-xl font-bold text-primary-400">{studentReport.totalDays}</p>
                <p className="text-xs" style={{ color: 'var(--color-muted)' }}>days present</p>
              </div>
            </div>

            {/* Records table */}
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b" style={{ borderColor: 'var(--color-border)' }}>
                    {['Date', 'Time', 'Status', 'Method'].map(h => (
                      <th key={h} className="table-cell table-head text-left">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {studentReport.records.map(rec => (
                    <tr key={rec._id} className="table-row">
                      <td className="table-cell text-sm" style={{ color: 'var(--color-text)' }}>{rec.date}</td>
                      <td className="table-cell"><span className="font-mono text-xs" style={{ color: 'var(--color-muted)' }}>{rec.time}</span></td>
                      <td className="table-cell"><span className="badge-present">● Present</span></td>
                      <td className="table-cell text-xs" style={{ color: 'var(--color-muted)' }}>
                        {rec.method === 'face_recognition' ? '🤖 Face' : '✏️ Manual'}
                      </td>
                    </tr>
                  ))}
                  {!studentReport.records.length && (
                    <tr><td colSpan={4} className="table-cell py-8 text-center text-xs" style={{ color: 'var(--color-muted)' }}>
                      No records for this period
                    </td></tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
