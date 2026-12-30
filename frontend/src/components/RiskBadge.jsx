export function RiskBadge({ level, score }) {
  const norm = String(level || '').toLowerCase();
  let cls = 'bg-emerald-500/15 text-emerald-300 border-emerald-400/35';
  let dot = 'bg-emerald-400';
  let label = level || 'Low';

  if (norm === 'high' || norm === 'critical' || (score !== undefined && score >= 70)) {
    cls = 'bg-rose-500/15 text-rose-300 border-rose-400/40';
    dot = 'bg-rose-400 animate-pulse';
    if (!level) label = 'High';
  } else if (norm === 'medium' || (score !== undefined && score >= 40)) {
    cls = 'bg-amber-500/15 text-amber-300 border-amber-400/35';
    dot = 'bg-amber-400';
    if (!level) label = 'Medium';
  }

  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold tracking-wide ${cls}`}>
      <span className={`h-1.5 w-1.5 rounded-full ${dot}`} />
      {label}
      {score !== undefined && <span className="font-mono opacity-90">({Number(score).toFixed(0)})</span>}
    </span>
  );
}

export function StatusBadge({ status }) {
  const map = {
    New: 'bg-cyan-500/15 text-cyan-300 border-cyan-400/35',
    'Under Investigation': 'bg-purple-500/15 text-purple-300 border-purple-400/35',
    Reviewed: 'bg-blue-500/15 text-blue-300 border-blue-400/35',
    Escalated: 'bg-rose-500/15 text-rose-300 border-rose-400/40',
    Cleared: 'bg-emerald-500/15 text-emerald-300 border-emerald-400/35',
    'Flagged for Review': 'bg-rose-500/15 text-rose-300 border-rose-400/35',
    Monitor: 'bg-amber-500/15 text-amber-300 border-amber-400/35',
    'Cleared (Auto)': 'bg-emerald-500/15 text-emerald-300 border-emerald-400/35',
    Verified: 'bg-emerald-500/15 text-emerald-300 border-emerald-400/35',
    'Review Required': 'bg-rose-500/15 text-rose-300 border-rose-400/35',
    'Mismatch Flagged': 'bg-rose-500/15 text-rose-300 border-rose-400/35',
    'Manual Review Pending': 'bg-amber-500/15 text-amber-300 border-amber-400/35',
  };
  const cls = map[status] || 'bg-slate-700/40 text-slate-300 border-slate-600/40';
  return (
    <span className={`inline-flex items-center rounded-lg border px-2 py-0.5 text-[11px] font-medium whitespace-nowrap ${cls}`}>
      {status}
    </span>
  );
}
