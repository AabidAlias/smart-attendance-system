import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../hooks/useAuth'
import { Cpu, Eye, EyeOff, Loader2 } from 'lucide-react'
import toast from 'react-hot-toast'

export default function LoginPage() {
  const { login } = useAuth()
  const navigate   = useNavigate()
  const [form, setForm]       = useState({ email: 'admin@attendance.com', password: 'admin123' })
  const [showPwd, setShowPwd] = useState(false)
  const [loading, setLoading] = useState(false)

  const handleSubmit = async (e) => {
    e.preventDefault()
    setLoading(true)
    try {
      await login(form.email, form.password)
      toast.success('Welcome back!')
      navigate('/dashboard')
    } catch (err) {
      toast.error(err.response?.data?.message || 'Login failed')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center p-4 relative overflow-hidden"
         style={{ background: 'var(--color-bg)' }}>

      {/* Background grid */}
      <div className="absolute inset-0 opacity-[0.03]"
           style={{ backgroundImage: 'linear-gradient(rgba(37,162,107,1) 1px, transparent 1px), linear-gradient(90deg, rgba(37,162,107,1) 1px, transparent 1px)', backgroundSize: '48px 48px' }} />

      {/* Glow blobs */}
      <div className="absolute top-1/4 left-1/4 w-96 h-96 rounded-full opacity-[0.06] blur-3xl pointer-events-none"
           style={{ background: 'var(--color-primary)' }} />
      <div className="absolute bottom-1/4 right-1/4 w-64 h-64 rounded-full opacity-[0.04] blur-3xl pointer-events-none"
           style={{ background: '#48be87' }} />

      <div className="w-full max-w-md animate-slide-up relative">
        {/* Card */}
        <div className="rounded-3xl p-8" style={{ background: 'var(--color-surface)', border: '1px solid var(--color-border)', boxShadow: '0 25px 60px rgba(0,0,0,0.5)' }}>

          {/* Logo */}
          <div className="flex flex-col items-center mb-8">
            <div className="w-16 h-16 rounded-2xl flex items-center justify-center mb-4 ring-pulse"
                 style={{ background: 'rgba(37,162,107,0.12)', border: '1px solid rgba(37,162,107,0.3)' }}>
              <Cpu size={28} className="text-primary-400" />
            </div>
            <h1 className="text-2xl font-bold text-primary-300 tracking-tight">SmartAttend</h1>
            <p className="text-xs mt-1" style={{ color: 'var(--color-muted)' }}>AI-Powered Face Recognition System</p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold mb-1.5 uppercase tracking-wider" style={{ color: 'var(--color-muted)' }}>
                Email
              </label>
              <input
                type="email"
                className="input"
                value={form.email}
                onChange={e => setForm(f => ({ ...f, email: e.target.value }))}
                placeholder="admin@attendance.com"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-semibold mb-1.5 uppercase tracking-wider" style={{ color: 'var(--color-muted)' }}>
                Password
              </label>
              <div className="relative">
                <input
                  type={showPwd ? 'text' : 'password'}
                  className="input pr-10"
                  value={form.password}
                  onChange={e => setForm(f => ({ ...f, password: e.target.value }))}
                  placeholder="••••••••"
                  required
                />
                <button type="button" onClick={() => setShowPwd(s => !s)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 transition-colors"
                  style={{ color: 'var(--color-muted)' }}>
                  {showPwd ? <EyeOff size={15} /> : <Eye size={15} />}
                </button>
              </div>
            </div>

            <button type="submit" className="btn-primary w-full justify-center mt-2" disabled={loading}>
              {loading ? <Loader2 size={15} className="animate-spin" /> : null}
              {loading ? 'Signing in…' : 'Sign In'}
            </button>
          </form>

          {/* Hint */}
          <div className="mt-6 rounded-xl p-3 text-center" style={{ background: 'rgba(37,162,107,0.06)', border: '1px solid rgba(37,162,107,0.12)' }}>
            <p className="text-xs" style={{ color: 'var(--color-muted)' }}>
              Default: <span className="font-mono text-primary-400">admin@attendance.com</span> / <span className="font-mono text-primary-400">admin123</span>
            </p>
          </div>
        </div>

        <p className="text-center text-xs mt-6" style={{ color: 'var(--color-muted)', opacity: 0.5 }}>
          Smart Attendance System v1.0 — MERN + Face Recognition
        </p>
      </div>
    </div>
  )
}
