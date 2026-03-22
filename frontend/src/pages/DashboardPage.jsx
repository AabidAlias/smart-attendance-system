import { useEffect, useState } from 'react'
import { attendanceAPI, studentsAPI } from '../services/api'
import StatCard from '../components/StatCard'
import { Users, UserCheck, ClipboardList, TrendingUp, Clock, ScanFace } from 'lucide-react'
import {
  AreaChart, Area, BarChart, Bar, XAxis, YAxis, CartesianGrid,
  Tooltip, ResponsiveContainer
} from 'recharts'
import { format, parseISO } from 'date-fns'
import toast from 'react-hot-toast'

// Custom Recharts tooltip
const CustomTooltip = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null
  return (
    <div className="rounded-xl px-3 py-2 text-xs" style={{ background: '#172110', border: '1px solid rgba(37,162,107,0.3)' }}>
      <p style={{ color: 'var(--color-muted)' }}>{label}</p>
      <p className="font-semibold mt-0.5" style={{ color: '#48be87' }}>{payload[0].value} present</p>
    </div>
  )
}

export default function DashboardPage() {
  const [stats, setStats]       = useState(null)
  const [today, setToday]       = useState(null)
  const [loading, setLoading]   = useState(true)

  const fetchData = async () => {
    try {
      const [statsRes, todayRes] = await Promise.all([
        attendanceAPI.getStats(),
        attendanceAPI.getToday(),
      ])
      setStats(statsRes.data)
      setToday(todayRes.data)
    } catch (err) {
      toast.error('Failed to load dashboard data')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { fetchData() }, [])

  // Poll every 30 seconds so new face-recognition events appear
  useEffect(() => {
    const interval = setInterval(fetchData, 30000)
    return () => clearInterval(interval)
  }, [])

  if (loading) return (
    <div className="flex items-center justify-center h-64">
      <div className="w-8 h-8 rounded-full border-2 border-primary-500 border-t-transparent animate-spin" />
    </div>
  )

  const chartData = (stats?.monthlyData || []).map(d => ({
    date:  format(parseISO(d.date), 'MMM d'),
    count: d.count,
  }))

  return (
    <div className="space-y-6 max-w-7xl">
      {/* Header */}
      <div>
        <h1 className="text-xl font-bold" style={{ color: 'var(--color-text)' }}>Dashboard</h1>
        <p className="text-sm mt-0.5" style={{ color: 'var(--color-muted)' }}>
          {format(new Date(), 'EEEE, MMMM d yyyy')} — Real-time attendance overview
        </p>
      </div>

      {/* Stat cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <StatCard icon={Users}       label="Total Students"    value={stats?.stats?.totalStudents ?? 0}      color="#25a26b" />
        <StatCard icon={UserCheck}   label="Present Today"     value={today?.presentCount ?? 0}               color="#48be87" sub={`of ${today?.totalStudents ?? 0} students`} />
        <StatCard icon={TrendingUp}  label="Attendance Rate"   value={`${today?.attendanceRate ?? 0}%`}       color="#7dd8ac" />
        <StatCard icon={ClipboardList} label="Total Records"   value={stats?.stats?.totalRecords ?? 0}       color="#25a26b" />
      </div>

      {/* Charts row */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-4">
        {/* Area chart — last 30 days */}
        <div className="xl:col-span-2 card">
          <div className="flex items-center justify-between mb-5">
            <div>
              <h2 className="text-sm font-semibold" style={{ color: 'var(--color-text)' }}>Daily Attendance — Last 30 Days</h2>
              <p className="text-xs mt-0.5" style={{ color: 'var(--color-muted)' }}>Students marked present per day</p>
            </div>
          </div>
          <ResponsiveContainer width="100%" height={220}>
            <AreaChart data={chartData} margin={{ top: 5, right: 5, left: -20, bottom: 5 }}>
              <defs>
                <linearGradient id="areaGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%"  stopColor="#25a26b" stopOpacity={0.25} />
                  <stop offset="95%" stopColor="#25a26b" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(37,162,107,0.08)" />
              <XAxis dataKey="date" tick={{ fill: '#7aad91', fontSize: 10 }} tickLine={false} axisLine={false} interval="preserveStartEnd" />
              <YAxis tick={{ fill: '#7aad91', fontSize: 10 }} tickLine={false} axisLine={false} allowDecimals={false} />
              <Tooltip content={<CustomTooltip />} />
              <Area type="monotone" dataKey="count" stroke="#25a26b" strokeWidth={2} fill="url(#areaGrad)" dot={false} activeDot={{ r: 4, fill: '#48be87' }} />
            </AreaChart>
          </ResponsiveContainer>
        </div>

        {/* Today's breakdown */}
        <div className="card flex flex-col">
          <div className="flex items-center gap-2 mb-5">
            <Clock size={15} className="text-primary-400" />
            <h2 className="text-sm font-semibold" style={{ color: 'var(--color-text)' }}>Today's Attendance</h2>
          </div>

          {/* Donut-style ring */}
          <div className="flex items-center justify-center my-2">
            <div className="relative w-28 h-28">
              <svg viewBox="0 0 36 36" className="w-full h-full -rotate-90">
                <circle cx="18" cy="18" r="15.9" fill="none" stroke="rgba(37,162,107,0.1)" strokeWidth="3" />
                <circle cx="18" cy="18" r="15.9" fill="none" stroke="#25a26b" strokeWidth="3"
                  strokeDasharray={`${today?.attendanceRate ?? 0} ${100 - (today?.attendanceRate ?? 0)}`}
                  strokeLinecap="round" />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className="text-xl font-bold" style={{ color: 'var(--color-text)' }}>{today?.attendanceRate ?? 0}%</span>
                <span className="text-xs" style={{ color: 'var(--color-muted)' }}>rate</span>
              </div>
            </div>
          </div>

          <div className="mt-4 space-y-2">
            <div className="flex justify-between items-center py-2 px-3 rounded-lg" style={{ background: 'rgba(37,162,107,0.07)' }}>
              <span className="text-xs" style={{ color: 'var(--color-muted)' }}>Present</span>
              <span className="text-sm font-bold text-primary-400">{today?.presentCount ?? 0}</span>
            </div>
            <div className="flex justify-between items-center py-2 px-3 rounded-lg" style={{ background: 'rgba(239,68,68,0.07)' }}>
              <span className="text-xs" style={{ color: 'var(--color-muted)' }}>Absent</span>
              <span className="text-sm font-bold" style={{ color: '#f87171' }}>
                {(today?.totalStudents ?? 0) - (today?.presentCount ?? 0)}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Recent attendance table */}
      <div className="card">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <ScanFace size={15} className="text-primary-400" />
            <h2 className="text-sm font-semibold" style={{ color: 'var(--color-text)' }}>Recent Attendance</h2>
          </div>
          <span className="text-xs px-2.5 py-1 rounded-full" style={{ background: 'rgba(37,162,107,0.1)', color: '#48be87' }}>
            Auto-refreshes every 30s
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b" style={{ borderColor: 'var(--color-border)' }}>
                {['Student', 'ID', 'Department', 'Time', 'Method', 'Status'].map(h => (
                  <th key={h} className="table-cell table-head text-left">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {(stats?.recentAttendance || []).map(rec => (
                <tr key={rec._id} className="table-row">
                  <td className="table-cell">
                    <span className="font-medium text-sm" style={{ color: 'var(--color-text)' }}>{rec.name}</span>
                  </td>
                  <td className="table-cell">
                    <span className="font-mono text-xs" style={{ color: 'var(--color-muted)' }}>{rec.student_id}</span>
                  </td>
                  <td className="table-cell text-xs" style={{ color: 'var(--color-muted)' }}>{rec.department || '—'}</td>
                  <td className="table-cell">
                    <span className="font-mono text-xs" style={{ color: 'var(--color-muted)' }}>{rec.time}</span>
                  </td>
                  <td className="table-cell">
                    <span className="text-xs px-2 py-0.5 rounded-full capitalize"
                          style={{ background: rec.method === 'face_recognition' ? 'rgba(37,162,107,0.1)' : 'rgba(251,191,36,0.1)',
                                   color:      rec.method === 'face_recognition' ? '#48be87' : '#fbbf24' }}>
                      {rec.method === 'face_recognition' ? '🤖 Face ID' : '✏️ Manual'}
                    </span>
                  </td>
                  <td className="table-cell">
                    <span className="badge-present">● Present</span>
                  </td>
                </tr>
              ))}
              {!stats?.recentAttendance?.length && (
                <tr><td colSpan={6} className="table-cell text-center text-xs py-8" style={{ color: 'var(--color-muted)' }}>No attendance records yet</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
