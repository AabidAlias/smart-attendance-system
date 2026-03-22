import { useEffect, useState, useRef } from 'react'
import { attendanceAPI, studentsAPI } from '../services/api'
import { ScanFace, RefreshCw, CheckCircle2, AlertCircle, Wifi, Camera } from 'lucide-react'
import toast from 'react-hot-toast'
import { format } from 'date-fns'

const STREAM_URL = 'http://localhost:5001/video'
const STATUS_URL = 'http://localhost:5001/status'

export default function AttendanceLivePage() {
  const [today, setToday]         = useState(null)
  const [students, setStudents]   = useState([])
  const [loading, setLoading]     = useState(true)
  const [streamOk, setStreamOk]   = useState(false)
  const [manualId, setManualId]   = useState('')
  const [marking, setMarking]     = useState(false)
  const [mlInfo, setMlInfo]       = useState(null)
  const imgRef = useRef(null)

  const fetchToday = async () => {
    try {
      const res = await attendanceAPI.getToday()
      setToday(res.data)
    } catch {}
  }

  // Check if Python stream is alive
  const checkStream = async () => {
    try {
      const res = await fetch(STATUS_URL, { signal: AbortSignal.timeout(2000) })
      const data = await res.json()
      setStreamOk(true)
      setMlInfo(data)
    } catch {
      setStreamOk(false)
      setMlInfo(null)
    }
  }

  useEffect(() => {
    Promise.all([
      fetchToday().then(() => setLoading(false)),
      studentsAPI.getAll().then(r => setStudents(r.data.students)),
      checkStream(),
    ])
    const attendInterval = setInterval(fetchToday, 5000)
    const streamInterval = setInterval(checkStream, 4000)
    return () => { clearInterval(attendInterval); clearInterval(streamInterval) }
  }, [])

  const handleManualMark = async (e) => {
    e.preventDefault()
    if (!manualId.trim()) return
    setMarking(true)
    try {
      const student = students.find(s => s.student_id.toUpperCase() === manualId.toUpperCase())
      if (!student) { toast.error('Student ID not found'); return }
      const res = await attendanceAPI.markManual({ student_id: student.student_id, name: student.name })
      if (res.data.duplicate) {
        toast('Already marked today', { icon: 'ℹ️' })
      } else {
        toast.success(`✅ Marked present: ${student.name}`)
        fetchToday()
      }
      setManualId('')
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to mark')
    } finally {
      setMarking(false)
    }
  }

  return (
    <div className="space-y-5 max-w-7xl">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold" style={{ color: 'var(--color-text)' }}>Live Attendance</h1>
          <p className="text-sm mt-0.5" style={{ color: 'var(--color-muted)' }}>
            {format(new Date(), 'EEEE, MMMM d yyyy')} — Auto-refreshes every 5s
          </p>
        </div>
        <button onClick={() => { fetchToday(); checkStream(); toast.success('Refreshed') }}
          className="btn-ghost self-start sm:self-auto gap-2">
          <RefreshCw size={13} /> Refresh
        </button>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-5">
        {/* Left panel */}
        <div className="xl:col-span-1 space-y-4">

          {/* Live webcam stream */}
          <div className="card p-0 overflow-hidden">
            <div className="flex items-center justify-between px-4 py-3 border-b"
                 style={{ borderColor: 'var(--color-border)' }}>
              <div className="flex items-center gap-2">
                <Camera size={14} className="text-primary-400" />
                <span className="text-sm font-semibold" style={{ color: 'var(--color-text)' }}>
                  Face Recognition Feed
                </span>
              </div>
              {/* Status dot */}
              <div className="flex items-center gap-1.5 text-xs"
                   style={{ color: streamOk ? '#48be87' : '#f87171' }}>
                <div className={`w-2 h-2 rounded-full ${streamOk ? 'bg-primary-400 animate-pulse' : 'bg-red-400'}`} />
                {streamOk ? 'Live' : 'Offline'}
              </div>
            </div>

            {/* Stream image or placeholder */}
            <div className="relative" style={{ background: '#0a0f0d', aspectRatio: '16/9' }}>
              {streamOk ? (
                <img
                  ref={imgRef}
                  src={STREAM_URL}
                  alt="Live webcam feed"
                  className="w-full h-full object-contain"
                  style={{ display: 'block' }}
                  onError={() => setStreamOk(false)}
                />
              ) : (
                <>
                  {/* Animated scan lines when offline */}
                  <div className="scan-line" />
                  {/* Corner brackets */}
                  {['top-2 left-2','top-2 right-2','bottom-2 left-2','bottom-2 right-2'].map((pos,i) => (
                    <div key={i} className={`absolute ${pos} w-5 h-5`}
                         style={{ borderColor: 'rgba(37,162,107,0.5)',
                                  borderTopWidth: i<2?'2px':'0', borderBottomWidth: i>=2?'2px':'0',
                                  borderLeftWidth: i%2===0?'2px':'0', borderRightWidth: i%2===1?'2px':'0' }} />
                  ))}
                  <div className="absolute inset-0 flex flex-col items-center justify-center gap-3">
                    <div className="w-16 h-16 rounded-full flex items-center justify-center"
                         style={{ border: '1px dashed rgba(37,162,107,0.4)', background: 'rgba(37,162,107,0.05)' }}>
                      <ScanFace size={24} className="text-primary-600" />
                    </div>
                    <p className="text-xs font-mono text-center px-6" style={{ color: 'rgba(37,162,107,0.6)' }}>
                      Start Python service to<br/>activate live feed
                    </p>
                  </div>
                </>
              )}
            </div>

            {/* ML service info bar */}
            {streamOk && mlInfo && (
              <div className="px-4 py-2 flex items-center gap-3 text-xs border-t"
                   style={{ borderColor: 'var(--color-border)', color: 'var(--color-muted)' }}>
                <span>Model: <span className="text-primary-400 font-mono">{mlInfo.model}</span></span>
                <span>·</span>
                <span>Students: <span className="text-primary-400">{mlInfo.students_loaded}</span></span>
                <span className="ml-auto flex items-center gap-1">
                  <Wifi size={10} className="animate-pulse text-primary-500" /> Streaming
                </span>
              </div>
            )}

            {/* Setup instructions when offline */}
            {!streamOk && (
              <div className="p-4 space-y-2" style={{ borderTop: '1px solid var(--color-border)' }}>
                <p className="text-xs font-semibold" style={{ color: 'var(--color-muted)' }}>
                  Start the Python service:
                </p>
                {[
                  'cd ml-service',
                  '.\\venv\\Scripts\\activate',
                  'pip install flask  (first time only)',
                  'python face_recognition_service.py',
                ].map((cmd, i) => (
                  <div key={i} className="flex items-center gap-2">
                    <span className="text-xs w-4 text-center flex-shrink-0" style={{ color: 'rgba(37,162,107,0.5)' }}>{i+1}.</span>
                    <code className="text-xs font-mono px-2 py-0.5 rounded flex-1 truncate"
                          style={{ background: 'rgba(0,0,0,0.3)', color: '#7dd8ac' }}>
                      {cmd}
                    </code>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Manual mark */}
          <div className="card">
            <h2 className="text-sm font-semibold mb-3" style={{ color: 'var(--color-text)' }}>Manual Mark</h2>
            <form onSubmit={handleManualMark} className="space-y-2">
              <input className="input" placeholder="Enter Student ID (e.g. CS001)"
                     value={manualId} onChange={e => setManualId(e.target.value)} list="student-ids" />
              <datalist id="student-ids">
                {students.map(s => <option key={s._id} value={s.student_id} label={s.name} />)}
              </datalist>
              <button type="submit" className="btn-primary w-full justify-center" disabled={marking}>
                {marking ? '…' : '✓ Mark Present'}
              </button>
            </form>
          </div>
        </div>

        {/* Right: today's present list */}
        <div className="xl:col-span-2 card">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <CheckCircle2 size={15} className="text-primary-400" />
              <h2 className="text-sm font-semibold" style={{ color: 'var(--color-text)' }}>Present Today</h2>
            </div>
            <div className="flex items-center gap-3">
              <span className="text-xs px-2.5 py-1 rounded-full"
                    style={{ background: 'rgba(37,162,107,0.1)', color: '#48be87' }}>
                {today?.presentCount ?? 0} / {today?.totalStudents ?? 0}
              </span>
              <div className="flex items-center gap-1.5 text-xs" style={{ color: 'var(--color-muted)' }}>
                <Wifi size={11} className="animate-pulse text-primary-500" /> Live
              </div>
            </div>
          </div>

          {loading ? (
            <div className="flex items-center justify-center h-40">
              <div className="w-7 h-7 rounded-full border-2 border-primary-500 border-t-transparent animate-spin" />
            </div>
          ) : !today?.records?.length ? (
            <div className="flex flex-col items-center justify-center h-48 gap-3">
              <AlertCircle size={28} className="text-primary-800" />
              <p className="text-sm" style={{ color: 'var(--color-muted)' }}>No attendance recorded yet today</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b" style={{ borderColor: 'var(--color-border)' }}>
                    {['#','Student','ID','Department','Time','Method'].map(h => (
                      <th key={h} className="table-cell table-head text-left">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {today.records.map((rec, i) => (
                    <tr key={rec._id} className="table-row animate-fade-in">
                      <td className="table-cell text-xs" style={{ color: 'var(--color-muted)' }}>{i+1}</td>
                      <td className="table-cell">
                        <div className="flex items-center gap-2">
                          <div className="w-7 h-7 rounded-lg flex items-center justify-center text-xs font-bold flex-shrink-0"
                               style={{ background: 'rgba(37,162,107,0.1)', color: '#48be87' }}>
                            {rec.name[0].toUpperCase()}
                          </div>
                          <span className="text-sm font-medium" style={{ color: 'var(--color-text)' }}>{rec.name}</span>
                        </div>
                      </td>
                      <td className="table-cell"><span className="font-mono text-xs" style={{ color: 'var(--color-muted)' }}>{rec.student_id}</span></td>
                      <td className="table-cell text-xs" style={{ color: 'var(--color-muted)' }}>{rec.department || '—'}</td>
                      <td className="table-cell"><span className="font-mono text-xs" style={{ color: 'var(--color-muted)' }}>{rec.time}</span></td>
                      <td className="table-cell">
                        <span className="text-xs px-2 py-0.5 rounded-full"
                              style={{ background: rec.method==='face_recognition'?'rgba(37,162,107,0.1)':'rgba(251,191,36,0.1)',
                                       color: rec.method==='face_recognition'?'#48be87':'#fbbf24' }}>
                          {rec.method==='face_recognition'?'🤖 Face':'✏️ Manual'}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

