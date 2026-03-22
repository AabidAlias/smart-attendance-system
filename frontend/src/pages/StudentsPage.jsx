import { useEffect, useState, useRef } from 'react'
import { studentsAPI, attendanceAPI } from '../services/api'
import { Plus, Search, Edit2, Trash2, X, Upload, User, Loader2, GraduationCap } from 'lucide-react'
import toast from 'react-hot-toast'

const API_BASE = import.meta.env.VITE_API_URL?.replace('/api', '') || ''

// ── Student Modal (Add / Edit) ─────────────────────────────────────────────────
function StudentModal({ student, onClose, onSaved }) {
  const [form, setForm]       = useState({
    name:       student?.name       || '',
    student_id: student?.student_id || '',
    department: student?.department || '',
    email:      student?.email      || '',
  })
  const [image, setImage]     = useState(null)
  const [preview, setPreview] = useState(student?.image ? `${API_BASE}/uploads/${student.image}` : null)
  const [saving, setSaving]   = useState(false)
  const fileRef = useRef()

  const handleFile = (e) => {
    const f = e.target.files[0]
    if (!f) return
    setImage(f)
    setPreview(URL.createObjectURL(f))
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setSaving(true)
    try {
      const fd = new FormData()
      Object.entries(form).forEach(([k, v]) => fd.append(k, v))
      if (image) fd.append('image', image)

      if (student) {
        await studentsAPI.update(student._id, fd)
        toast.success('Student updated')
      } else {
        await studentsAPI.create(fd)
        toast.success('Student added')
      }
      onSaved()
    } catch (err) {
      toast.error(err.response?.data?.message || 'Save failed')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/70 backdrop-blur-sm" onClick={onClose} />
      <div className="relative w-full max-w-md rounded-2xl p-6 animate-slide-up"
           style={{ background: 'var(--color-surface)', border: '1px solid var(--color-border)', boxShadow: '0 25px 60px rgba(0,0,0,0.5)' }}>
        <div className="flex items-center justify-between mb-5">
          <h2 className="text-base font-bold" style={{ color: 'var(--color-text)' }}>
            {student ? 'Edit Student' : 'Add New Student'}
          </h2>
          <button onClick={onClose} className="w-7 h-7 rounded-lg flex items-center justify-center transition-colors"
                  style={{ color: 'var(--color-muted)', background: 'rgba(255,255,255,0.05)' }}>
            <X size={14} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Photo upload */}
          <div className="flex items-center gap-4">
            <div className="w-20 h-20 rounded-2xl flex items-center justify-center overflow-hidden flex-shrink-0 cursor-pointer"
                 style={{ background: 'rgba(37,162,107,0.08)', border: '1px dashed rgba(37,162,107,0.3)' }}
                 onClick={() => fileRef.current?.click()}>
              {preview
                ? <img src={preview} alt="preview" className="w-full h-full object-cover" />
                : <User size={24} className="text-primary-600" />
              }
            </div>
            <div>
              <button type="button" onClick={() => fileRef.current?.click()}
                      className="btn-ghost text-xs gap-1.5">
                <Upload size={12} /> Upload Photo
              </button>
              <p className="text-xs mt-1" style={{ color: 'var(--color-muted)' }}>JPG, PNG up to 5MB</p>
              <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={handleFile} />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="col-span-2">
              <label className="block text-xs font-semibold mb-1.5 uppercase tracking-wider" style={{ color: 'var(--color-muted)' }}>Full Name *</label>
              <input className="input" value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))}
                     placeholder="John Doe" required />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1.5 uppercase tracking-wider" style={{ color: 'var(--color-muted)' }}>Student ID *</label>
              <input className="input" value={form.student_id} onChange={e => setForm(f => ({ ...f, student_id: e.target.value }))}
                     placeholder="CS2024001" required disabled={!!student} />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1.5 uppercase tracking-wider" style={{ color: 'var(--color-muted)' }}>Department *</label>
              <input className="input" value={form.department} onChange={e => setForm(f => ({ ...f, department: e.target.value }))}
                     placeholder="Computer Science" required />
            </div>
            <div className="col-span-2">
              <label className="block text-xs font-semibold mb-1.5 uppercase tracking-wider" style={{ color: 'var(--color-muted)' }}>Email</label>
              <input className="input" type="email" value={form.email} onChange={e => setForm(f => ({ ...f, email: e.target.value }))}
                     placeholder="student@university.edu" />
            </div>
          </div>

          <div className="flex gap-2 pt-1">
            <button type="button" onClick={onClose} className="btn-ghost flex-1 justify-center">Cancel</button>
            <button type="submit" className="btn-primary flex-1 justify-center" disabled={saving}>
              {saving ? <Loader2 size={13} className="animate-spin" /> : null}
              {saving ? 'Saving…' : student ? 'Update' : 'Add Student'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

// ── Main Students Page ─────────────────────────────────────────────────────────
export default function StudentsPage() {
  const [students, setStudents]   = useState([])
  const [search, setSearch]       = useState('')
  const [loading, setLoading]     = useState(true)
  const [modal, setModal]         = useState(null) // null | 'add' | student object
  const [deleting, setDeleting]   = useState(null)

  const fetchStudents = async (q = '') => {
    try {
      const res = await studentsAPI.getAll(q ? { search: q } : {})
      setStudents(res.data.students)
    } catch {
      toast.error('Failed to load students')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { fetchStudents() }, [])

  // Debounced search
  useEffect(() => {
    const t = setTimeout(() => fetchStudents(search), 350)
    return () => clearTimeout(t)
  }, [search])

  const handleDelete = async (id) => {
    if (!confirm('Delete this student? This will not delete their attendance records.')) return
    setDeleting(id)
    try {
      await studentsAPI.delete(id)
      toast.success('Student deleted')
      fetchStudents(search)
    } catch {
      toast.error('Delete failed')
    } finally {
      setDeleting(null)
    }
  }

  const handleMarkManual = async (student) => {
    try {
      const res = await attendanceAPI.markManual({ student_id: student.student_id, name: student.name })
      if (res.data.duplicate) {
        toast('Already marked today', { icon: 'ℹ️' })
      } else {
        toast.success(`Attendance marked for ${student.name}`)
      }
    } catch {
      toast.error('Failed to mark attendance')
    }
  }

  return (
    <div className="space-y-5 max-w-7xl">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold" style={{ color: 'var(--color-text)' }}>Students</h1>
          <p className="text-sm mt-0.5" style={{ color: 'var(--color-muted)' }}>{students.length} registered students</p>
        </div>
        <button onClick={() => setModal('add')} className="btn-primary self-start sm:self-auto">
          <Plus size={15} /> Add Student
        </button>
      </div>

      {/* Search */}
      <div className="relative max-w-xs">
        <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" style={{ color: 'var(--color-muted)' }} />
        <input className="input pl-9" placeholder="Search name or ID…" value={search} onChange={e => setSearch(e.target.value)} />
      </div>

      {/* Grid */}
      {loading ? (
        <div className="flex items-center justify-center h-48">
          <div className="w-7 h-7 rounded-full border-2 border-primary-500 border-t-transparent animate-spin" />
        </div>
      ) : students.length === 0 ? (
        <div className="card flex flex-col items-center py-16 gap-3">
          <GraduationCap size={32} className="text-primary-700" />
          <p className="text-sm font-medium" style={{ color: 'var(--color-muted)' }}>No students found</p>
          <button onClick={() => setModal('add')} className="btn-primary text-xs px-4 py-2">Add First Student</button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {students.map(s => (
            <div key={s._id} className="card flex flex-col gap-3 animate-fade-in hover:border-primary-800 transition-colors">
              {/* Avatar */}
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-xl overflow-hidden flex-shrink-0"
                     style={{ background: 'rgba(37,162,107,0.1)', border: '1px solid rgba(37,162,107,0.2)' }}>
                  {s.image
                    ? <img src={`${API_BASE}/uploads/${s.image}`} alt={s.name} className="w-full h-full object-cover" />
                    : <div className="w-full h-full flex items-center justify-center text-sm font-bold text-primary-500">
                        {s.name[0].toUpperCase()}
                      </div>
                  }
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-semibold truncate" style={{ color: 'var(--color-text)' }}>{s.name}</p>
                  <p className="text-xs font-mono truncate" style={{ color: 'var(--color-muted)' }}>{s.student_id}</p>
                </div>
              </div>

              <div className="text-xs px-2 py-1.5 rounded-lg truncate" style={{ background: 'rgba(37,162,107,0.07)', color: 'var(--color-muted)' }}>
                {s.department}
              </div>

              {/* Actions */}
              <div className="flex gap-1.5 mt-auto">
                <button onClick={() => handleMarkManual(s)}
                  className="flex-1 text-xs py-1.5 rounded-lg font-medium transition-all duration-150"
                  style={{ background: 'rgba(37,162,107,0.1)', color: '#48be87', border: '1px solid rgba(37,162,107,0.2)' }}
                  title="Mark present manually">
                  ✓ Mark
                </button>
                <button onClick={() => setModal(s)} className="btn-ghost px-2.5 py-1.5 text-xs" title="Edit">
                  <Edit2 size={12} />
                </button>
                <button onClick={() => handleDelete(s._id)} disabled={deleting === s._id}
                  className="btn-danger px-2.5 py-1.5 text-xs" title="Delete">
                  {deleting === s._id ? <Loader2 size={12} className="animate-spin" /> : <Trash2 size={12} />}
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Modal */}
      {modal && (
        <StudentModal
          student={modal === 'add' ? null : modal}
          onClose={() => setModal(null)}
          onSaved={() => { setModal(null); fetchStudents(search) }}
        />
      )}
    </div>
  )
}
