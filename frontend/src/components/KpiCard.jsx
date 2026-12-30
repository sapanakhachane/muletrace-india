const ACCENTS = {
  cyan: {
    icon: 'bg-cyan-500/15 text-cyan-300 border-cyan-400/30',
    glow: 'from-cyan-500/15 to-transparent',
    bar: 'bg-gradient-to-r from-cyan-400 to-blue-500',
  },
  rose: {
    icon: 'bg-rose-500/15 text-rose-300 border-rose-400/30',
    glow: 'from-rose-500/15 to-transparent',
    bar: 'bg-gradient-to-r from-rose-400 to-orange-500',
  },
  purple: {
    icon: 'bg-purple-500/15 text-purple-300 border-purple-400/30',
    glow: 'from-purple-500/15 to-transparent',
    bar: 'bg-gradient-to-r from-purple-400 to-pink-500',
  },
  emerald: {
    icon: 'bg-emerald-500/15 text-emerald-300 border-emerald-400/30',
    glow: 'from-emerald-500/15 to-transparent',
    bar: 'bg-gradient-to-r from-emerald-400 to-cyan-400',
  },
  amber: {
    icon: 'bg-amber-500/15 text-amber-300 border-amber-400/30',
    glow: 'from-amber-500/15 to-transparent',
    bar: 'bg-gradient-to-r from-amber-400 to-rose-400',
  },
};

export default function KpiCard({ title, value, subtitle, icon: Icon, accent = 'cyan', tag }) {
  const style = ACCENTS[accent] || ACCENTS.cyan;
  return (
    <div className="glass-card-hover rounded-2xl p-5 relative overflow-hidden group">
      <div className={`absolute -right-8 -top-8 w-28 h-28 rounded-full bg-gradient-to-br ${style.glow} blur-2xl opacity-70 group-hover:opacity-100 transition-opacity`} />
      <div className="relative flex items-start justify-between gap-3">
        <div>
          <p className="text-xs font-medium uppercase tracking-wider text-slate-400">{title}</p>
          <p className="mt-2 font-display text-3xl font-bold tracking-tight text-white">
            {value}
          </p>
        </div>
        {Icon && (
          <div className={`flex h-11 w-11 items-center justify-center rounded-xl border ${style.icon} shrink-0`}>
            <Icon className="h-5 w-5" />
          </div>
        )}
      </div>
      <div className="relative mt-3 flex items-center justify-between gap-2">
        <span className="text-xs text-slate-400">{subtitle}</span>
        {tag && (
          <span className="text-[10px] font-mono uppercase tracking-wider px-2 py-0.5 rounded-md bg-slate-800/80 text-cyan-200/80 border border-slate-700/60">
            {tag}
          </span>
        )}
      </div>
      <div className={`absolute bottom-0 left-0 right-0 h-[2px] opacity-60 ${style.bar}`} />
    </div>
  );
}
