/**
 * RAnalyticsPage.jsx
 * Displays R-powered analytics: at-risk students, forecast,
 * heatmap, and PDF report generator
 */

import { useEffect, useState } from 'react'
import api from '../services/api'
import toast from 'react-hot-toast'
import {
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, BarChart, Bar, Cell, ReferenceLine
} from 'recharts'

const COLORS = ['#6366f1','#10b981','#f59e0b','#f43f5e','#8b5cf6','#06b6d4']

// ── Sub-components ────────────────────────────────────────────────────────────

const RStatusBadge = ({ online }) => (
  <div className="flex items-center gap-2 px-3 py-1.5 rounded-full"
    style={{
      background: online ? 'rgba(16,185,129,0.1)' : 'rgba(244,63,94,0.1)',
      border: `1px solid ${online ? 'rgba(16,185,129,0.3)' : 'rgba(244,63,94,0.3)'}`,
    }}>
    <span className="w-2 h-2 rounded-full" style={{ background: online ? 'var(--green)' : 'var(--red)' }} />
    <span style={{ fontSize: '0.75rem', fontWeight: 600, color: online ? 'var(--green)' : 'var(--red)' }}>
      R Service {online ? 'Online' : 'Offline'}
    </span>
  </div>
)

const SectionCard = ({ title, subtitle, children, loading }) => (
  <div className="card">
    <div className="mb-4">
      <h3 style={{ fontSize: '0.9rem', fontWeight: 700, color: 'var(--text-primary)' }}>{title}</h3>
      {subtitle && <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '0.2rem' }}>{subtitle}</p>}
    </div>
    {loading ? (
      <div className="flex items-center justify-center py-8">
        <div className="w-6 h-6 border-2 border-t-transparent rounded-full animate-spin"
          style={{ borderColor: 'var(--accent)', borderTopColor: 'transparent' }} />
      </div>
    ) : children}
  </div>
)

const tt = {
  contentStyle: { background: 'var(--bg-surface-2)', border: '1px solid var(--border)', borderRadius: 8, fontSize: '0.8rem' },
  labelStyle:   { color: 'var(--text-muted)' },
}

// ── Main Page ─────────────────────────────────────────────────────────────────
export default function RAnalyticsPage() {
  const [rOnline,      setROnline]      = useState(false)
  const [atRisk,       setAtRisk]       = useState([])
  const [forecast,     setForecast]     = useState([])
  const [heatmap,      setHeatmap]      = useState(null)
  const [deptStats,    setDeptStats]    = useState([])
  const [dailyTrend,   setDailyTrend]   = useState([])
  const [loadingMap,   setLoadingMap]   = useState({})
  const [reportForm,   setReportForm]   = useState({ start_date: '', end_date: '', title: 'Monthly Attendance Report' })
  const [genLoading,   setGenLoading]   = useState(false)
  const [days,         setDays]         = useState(30)

  const setLoading = (key, val) => setLoadingMap(m => ({ ...m, [key]: val }))

  // Check R service health
  useEffect(() => {
    api.get('/r/health')
      .then(() => setROnline(true))
      .catch(() => setROnline(false))
  }, [])

  // Load all R analytics
  useEffect(() => {
    loadAll()
  }, [days])

  const loadAll = async () => {
    loadAtRisk()
    loadForecast()
    loadDeptStats()
    loadDailyTrend()
    loadHeatmap()
  }

  const loadAtRisk = async () => {
    setLoading('atRisk', true)
    try {
      const { data } = await api.get(`/r/at-risk?days=${days}`)
      setAtRisk(data.data || [])
    } catch { setAtRisk([]) }
    finally { setLoading('atRisk', false) }
  }

  const loadForecast = async () => {
    setLoading('forecast', true)
    try {
      const { data } = await api.get('/r/forecast?days=7')
      setForecast(data.forecast || [])
    } catch { setForecast([]) }
    finally { setLoading('forecast', false) }
  }

  const loadDeptStats = async () => {
    setLoading('dept', true)
    try {
      const { data } = await api.get(`/r/department-stats?days=${days}`)
      setDeptStats(data.data || [])
    } catch { setDeptStats([]) }
    finally { setLoading('dept', false) }
  }

  const loadDailyTrend = async () => {
    setLoading('daily', true)
    try {
      const { data } = await api.get(`/r/daily-trend?days=${days}`)
      setDailyTrend(data.data || [])
    } catch { setDailyTrend([]) }
    finally { setLoading('daily', false) }
  }

  const loadHeatmap = async () => {
    setLoading('heatmap', true)
    try {
      const { data } = await api.get(`/r/heatmap-data?days=${days}`)
      setHeatmap(data)
    } catch { setHeatmap(null) }
    finally { setLoading('heatmap', false) }
  }

  const generatePDF = async () => {
    if (!reportForm.start_date || !reportForm.end_date) {
      toast.error('Select start and end dates')
      return
    }
    setGenLoading(true)
    try {
      const response = await fetch('/api/r/generate-report', {
        method:  'POST',
        headers: {
          'Content-Type':  'application/json',
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        },
        body: JSON.stringify(reportForm)
      })

      if (!response.ok) {
        const err = await response.json()
        throw new Error(err.error || 'Failed')
      }

      // Trigger browser download
      const blob = await response.blob()
      const url  = URL.createObjectURL(blob)
      const a    = document.createElement('a')
      a.href     = url
      a.download = `attendance_report_${reportForm.start_date}_${reportForm.end_date}.pdf`
      a.click()
      URL.revokeObjectURL(url)
      toast.success('PDF report downloaded!')
    } catch (err) {
      toast.error(err.message || 'PDF generation failed')
    } finally {
      setGenLoading(false)
    }
  }

  const riskColor = (level) =>
    level === 'Critical' ? 'var(--red)' : level === 'Warning' ? 'var(--amber)' : 'var(--green)'

  return (
    <div className="p-6 space-y-5 fade-up">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 style={{ fontSize: '1.4rem', fontWeight: 800, color: 'var(--text-primary)', letterSpacing: '-0.02em' }}>
            R Analytics
          </h1>
          <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
            Powered by R · ggplot2 · plumber · R Markdown
          </p>
        </div>
        <div className="flex items-center gap-3">
          <RStatusBadge online={rOnline} />
          <div className="flex gap-1">
            {[7,14,30,60].map(d => (
              <button key={d} onClick={() => setDays(d)}
                style={{
                  padding: '0.35rem 0.75rem', borderRadius: 6, fontSize: '0.75rem', fontWeight: 600,
                  cursor: 'pointer', transition: 'all 0.2s',
                  border: `1px solid ${days===d ? 'var(--accent)' : 'var(--border)'}`,
                  background: days===d ? 'rgba(99,102,241,0.15)' : 'transparent',
                  color: days===d ? 'var(--accent-light)' : 'var(--text-muted)',
                }}>
                {d}d
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* R Offline Banner */}
      {!rOnline && (
        <div className="rounded-xl p-4" style={{ background: 'rgba(244,63,94,0.07)', border: '1px solid rgba(244,63,94,0.2)' }}>
          <p style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--red)', marginBottom: '0.3rem' }}>
            ⚠️ R Analytics Service is Offline
          </p>
          <p style={{ fontSize: '0.78rem', color: 'var(--text-muted)', lineHeight: 1.6 }}>
            Start it with:{' '}
            <code style={{ fontFamily: 'JetBrains Mono', color: 'var(--accent-light)', background: 'var(--bg-surface-2)', padding: '2px 6px', borderRadius: 4 }}>
              cd r-service && Rscript plumber_api.R
            </code>
          </p>
        </div>
      )}

      {/* Row 1: Daily Trend (R) + Forecast */}
      <div className="grid gap-4" style={{ gridTemplateColumns: '1fr 1fr' }}>
        <SectionCard title="R-Powered Daily Trend" subtitle={`Last ${days} days via R/ggplot2`} loading={loadingMap.daily}>
          {dailyTrend.length > 0 ? (
            <ResponsiveContainer width="100%" height={190}>
              <AreaChart data={dailyTrend} margin={{ top: 5, right: 10, left: -20, bottom: 0 }}>
                <defs>
                  <linearGradient id="rGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%"  stopColor="var(--accent)" stopOpacity={0.35} />
                    <stop offset="95%" stopColor="var(--accent)" stopOpacity={0}    />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(99,102,241,0.07)" />
                <XAxis dataKey="date" tick={{ fontSize: 10, fill: 'var(--text-muted)' }} tickFormatter={d => d?.slice(5)} />
                <YAxis tick={{ fontSize: 10, fill: 'var(--text-muted)' }} />
                <Tooltip {...tt} formatter={v => [v, 'Present']} />
                <Area type="monotone" dataKey="count" stroke="var(--accent)" strokeWidth={2} fill="url(#rGrad)" />
              </AreaChart>
            </ResponsiveContainer>
          ) : <p style={{ color: 'var(--text-muted)', fontSize: '0.8rem', textAlign: 'center', padding: '2rem' }}>No data</p>}
        </SectionCard>

        <SectionCard title="7-Day Attendance Forecast" subtitle="ARIMA time series model via R/forecast" loading={loadingMap.forecast}>
          {forecast.length > 0 ? (
            <ResponsiveContainer width="100%" height={190}>
              <AreaChart data={forecast} margin={{ top: 5, right: 10, left: -20, bottom: 0 }}>
                <defs>
                  <linearGradient id="fGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%"  stopColor="var(--green)" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="var(--green)" stopOpacity={0}   />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(16,185,129,0.07)" />
                <XAxis dataKey="date" tick={{ fontSize: 10, fill: 'var(--text-muted)' }} tickFormatter={d => d?.slice(5)} />
                <YAxis tick={{ fontSize: 10, fill: 'var(--text-muted)' }} />
                <Tooltip {...tt} formatter={v => [Math.round(v), 'Predicted']} />
                <Area type="monotone" dataKey="upper"     stroke="none" fill="url(#fGrad)" />
                <Area type="monotone" dataKey="predicted" stroke="var(--green)" strokeWidth={2.5} fill="none"
                  dot={{ r: 4, fill: 'var(--green)', strokeWidth: 0 }} />
              </AreaChart>
            </ResponsiveContainer>
          ) : <p style={{ color: 'var(--text-muted)', fontSize: '0.8rem', textAlign: 'center', padding: '2rem' }}>
            Need 14+ days of data for forecast
          </p>}
        </SectionCard>
      </div>

      {/* Row 2: At-Risk Students */}
      <SectionCard
        title={`⚠️ At-Risk Students — Below 75% Attendance`}
        subtitle={`${atRisk.length} student(s) need attention in last ${days} days`}
        loading={loadingMap.atRisk}
      >
        {atRisk.length === 0 ? (
          <div className="text-center py-6" style={{ color: 'var(--green)', fontSize: '0.875rem' }}>
            ✅ All students are above the 75% attendance threshold
          </div>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table className="data-table">
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Department</th>
                  <th>Days Present</th>
                  <th>Attendance %</th>
                  <th>Risk Level</th>
                </tr>
              </thead>
              <tbody>
                {atRisk.map((s, i) => (
                  <tr key={i}>
                    <td style={{ color: 'var(--text-primary)', fontWeight: 500 }}>{s.name}</td>
                    <td>{s.department}</td>
                    <td style={{ fontFamily: 'JetBrains Mono', fontSize: '0.8rem' }}>{s.days_present}</td>
                    <td>
                      <div className="flex items-center gap-2">
                        <div style={{ flex: 1, height: 6, background: 'var(--bg-surface-3)', borderRadius: 99, maxWidth: 80 }}>
                          <div style={{ width: `${s.attendance_pct}%`, height: '100%', borderRadius: 99, background: riskColor(s.risk_level) }} />
                        </div>
                        <span style={{ fontFamily: 'JetBrains Mono', fontSize: '0.8rem', color: riskColor(s.risk_level), fontWeight: 600 }}>
                          {s.attendance_pct}%
                        </span>
                      </div>
                    </td>
                    <td>
                      <span style={{
                        padding: '2px 10px', borderRadius: 99, fontSize: '0.72rem', fontWeight: 700,
                        background: `${riskColor(s.risk_level)}18`,
                        color: riskColor(s.risk_level),
                        border: `1px solid ${riskColor(s.risk_level)}44`
                      }}>
                        {s.risk_level}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </SectionCard>

      {/* Row 3: Department Stats + Heatmap */}
      <div className="grid gap-4" style={{ gridTemplateColumns: '1fr 1fr' }}>
        <SectionCard title="Department Breakdown" subtitle="Via R dplyr aggregation" loading={loadingMap.dept}>
          {deptStats.length > 0 ? (
            <ResponsiveContainer width="100%" height={200}>
              <BarChart data={deptStats} layout="vertical" margin={{ top: 0, right: 30, left: 10, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(99,102,241,0.07)" horizontal={false} />
                <XAxis type="number" tick={{ fontSize: 10, fill: 'var(--text-muted)' }} />
                <YAxis type="category" dataKey="department" tick={{ fontSize: 10, fill: 'var(--text-muted)' }} width={90} />
                <Tooltip {...tt} formatter={v => [v, 'Records']} />
                <Bar dataKey="total" radius={[0,4,4,0]}>
                  {deptStats.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          ) : <p style={{ color: 'var(--text-muted)', fontSize: '0.8rem', textAlign: 'center', padding: '2rem' }}>No data</p>}
        </SectionCard>

        {/* Mini Heatmap */}
        <SectionCard title="Attendance Heatmap" subtitle="Top students — presence per week" loading={loadingMap.heatmap}>
          {heatmap && heatmap.students?.length > 0 ? (
            <div style={{ overflowX: 'auto' }}>
              <div style={{ display: 'grid', gridTemplateColumns: `120px repeat(${heatmap.dates?.length || 0}, 1fr)`, gap: 2, minWidth: 400 }}>
                {/* Header row */}
                <div />
                {(heatmap.dates || []).map(d => (
                  <div key={d} style={{ fontSize: '0.6rem', color: 'var(--text-muted)', textAlign: 'center', transform: 'rotate(-45deg)', transformOrigin: 'bottom left', whiteSpace: 'nowrap' }}>
                    {d.slice(5)}
                  </div>
                ))}
                {/* Data rows */}
                {(heatmap.students || []).slice(0, 10).map((name, si) => (
                  <>
                    <div key={`name-${si}`} style={{ fontSize: '0.72rem', color: 'var(--text-dim)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', paddingRight: 4, display: 'flex', alignItems: 'center' }}>
                      {name}
                    </div>
                    {(heatmap.matrix?.[si] || []).map((val, di) => (
                      <div key={`cell-${si}-${di}`}
                        title={`${name} — ${heatmap.dates[di]}: ${val ? 'Present' : 'Absent'}`}
                        style={{
                          height: 14, borderRadius: 2,
                          background: val ? 'var(--accent)' : 'var(--bg-surface-3)',
                          opacity: val ? 0.85 : 0.4,
                        }}
                      />
                    ))}
                  </>
                ))}
              </div>
              <div className="flex items-center gap-2 mt-3" style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>
                <span className="w-3 h-3 rounded-sm inline-block" style={{ background: 'var(--bg-surface-3)' }} /> Absent
                <span className="w-3 h-3 rounded-sm inline-block ml-2" style={{ background: 'var(--accent)' }} /> Present
              </div>
            </div>
          ) : <p style={{ color: 'var(--text-muted)', fontSize: '0.8rem', textAlign: 'center', padding: '2rem' }}>No data</p>}
        </SectionCard>
      </div>

      {/* PDF Report Generator */}
      <div className="card" style={{ border: '1px solid rgba(99,102,241,0.3)', background: 'rgba(99,102,241,0.04)' }}>
        <div className="flex items-start gap-4">
          <div className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0"
            style={{ background: 'rgba(99,102,241,0.15)', color: 'var(--accent)', fontSize: '1.2rem' }}>
            📄
          </div>
          <div className="flex-1">
            <h3 style={{ fontSize: '0.95rem', fontWeight: 700, color: 'var(--text-primary)', marginBottom: '0.25rem' }}>
              Generate PDF Report
            </h3>
            <p style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginBottom: '1rem' }}>
              R Markdown report with ggplot2 charts, heatmap, at-risk table, and recommendations
            </p>
            <div className="flex flex-wrap gap-3 items-end">
              {[
                { label: 'Report Title', key: 'title', type: 'text', placeholder: 'Monthly Attendance Report' },
                { label: 'Start Date',   key: 'start_date', type: 'date' },
                { label: 'End Date',     key: 'end_date',   type: 'date' },
              ].map(({ label, key, type, placeholder }) => (
                <div key={key}>
                  <label style={{ fontSize: '0.7rem', color: 'var(--text-muted)', display: 'block', marginBottom: '0.3rem', textTransform: 'uppercase', letterSpacing: '0.06em' }}>{label}</label>
                  <input
                    type={type}
                    className="input-field"
                    style={{ width: key === 'title' ? 240 : 160 }}
                    placeholder={placeholder}
                    value={reportForm[key]}
                    onChange={e => setReportForm(f => ({ ...f, [key]: e.target.value }))}
                  />
                </div>
              ))}
              <button
                className="btn-primary"
                onClick={generatePDF}
                disabled={genLoading}
                style={{ alignSelf: 'flex-end' }}
              >
                {genLoading ? (
                  <span className="flex items-center gap-2">
                    <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                    Generating...
                  </span>
                ) : (
                  <>
                    <svg width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                      <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/>
                      <polyline points="7 10 12 15 17 10"/>
                      <line x1="12" y1="15" x2="12" y2="3"/>
                    </svg>
                    Download PDF
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
