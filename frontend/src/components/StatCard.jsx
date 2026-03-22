export default function StatCard({ icon: Icon, label, value, sub, color = '#25a26b', trend }) {
  return (
    <div className="card flex items-start gap-4 animate-slide-up">
      <div className="w-11 h-11 rounded-xl flex items-center justify-center flex-shrink-0"
           style={{ background: `${color}18`, border: `1px solid ${color}30` }}>
        <Icon size={18} style={{ color }} />
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-xs font-medium uppercase tracking-wider mb-1" style={{ color: 'var(--color-muted)' }}>{label}</p>
        <p className="text-2xl font-bold" style={{ color: 'var(--color-text)' }}>{value}</p>
        {sub && <p className="text-xs mt-0.5 truncate" style={{ color: 'var(--color-muted)' }}>{sub}</p>}
      </div>
      {trend !== undefined && (
        <span className="text-xs font-semibold px-2 py-0.5 rounded-full flex-shrink-0"
              style={{ background: trend >= 0 ? 'rgba(37,162,107,0.12)' : 'rgba(239,68,68,0.12)',
                       color: trend >= 0 ? '#48be87' : '#f87171' }}>
          {trend >= 0 ? '+' : ''}{trend}%
        </span>
      )}
    </div>
  )
}
