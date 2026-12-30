import { useEffect, useState } from 'react';
import {
  ArrowRight,
  Clock,
  GitBranch,
  MessageSquareWarning,
  Network,
  Zap,
} from 'lucide-react';
import { api, formatINR, formatINRShort } from '../api/client';
import { RiskBadge } from '../components/RiskBadge';
import LoadingScreen from '../components/LoadingScreen';

export default function MoneyTrailPage({ initialClusterId, onNavigate }) {
  const [cases, setCases] = useState([]);
  const [selectedId, setSelectedId] = useState(initialClusterId || 'NET-MULE-01');
  const [trail, setTrail] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.trails().then((res) => {
      setCases(res.cases);
      if (!initialClusterId && res.cases[0]) {
        setSelectedId(res.cases[0].cluster_id);
      }
    });
  }, [initialClusterId]);

  useEffect(() => {
    if (!selectedId) return;
    setLoading(true);
    api
      .trailCase(selectedId)
      .then((res) => setTrail(res))
      .finally(() => setLoading(false));
  }, [selectedId]);

  const stageColor = (stage) => {
    if (stage.startsWith('Intake')) return 'border-blue-400/50 bg-blue-500/15 text-blue-200';
    if (stage.startsWith('Layering')) return 'border-amber-400/50 bg-amber-500/15 text-amber-200';
    if (stage.startsWith('Aggregation')) return 'border-rose-400/50 bg-rose-500/15 text-rose-200';
    if (stage.startsWith('Exit')) return 'border-purple-400/50 bg-purple-500/15 text-purple-200';
    return 'border-slate-600/50 bg-slate-800/50 text-slate-300';
  };

  return (
    <div className="space-y-6 page-enter">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-white flex items-center gap-2.5">
            <GitBranch className="h-7 w-7 text-purple-300" />
            Suspicious Money Trail Analysis
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            Step-by-step chronological reconstruction of synthetic multi-hop fund movements
          </p>
        </div>
        <button
          onClick={() => onNavigate('network', { clusterId: selectedId })}
          className="btn-secondary self-start text-xs py-2 px-4"
        >
          <Network className="h-4 w-4" />
          Open Case Graph
        </button>
      </div>

      {/* Case Selector */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {cases.map((c) => (
          <button
            key={c.cluster_id}
            onClick={() => setSelectedId(c.cluster_id)}
            className={`text-left rounded-2xl border p-4 transition-all ${
              selectedId === c.cluster_id
                ? 'glass-card border-cyan-400/70 shadow-neon'
                : 'glass-card border-slate-800 hover:border-cyan-400/40'
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="font-mono text-[10px] text-cyan-300">{c.cluster_id}</span>
              <RiskBadge level="High" score={c.network_risk_score} />
            </div>
            <div className="mt-2 font-display text-sm font-semibold text-white">{c.name}</div>
            <div className="mt-1 text-xs text-slate-400">
              {c.typology} • {formatINRShort(c.total_volume)}
            </div>
          </button>
        ))}
      </div>

      {loading || !trail ? (
        <LoadingScreen label="Reconstructing chronological money trail..." />
      ) : (
        <div className="space-y-5">
          {/* Case Summary + Scam Context */}
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
            <div className="lg:col-span-7 glass-card rounded-2xl p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="font-display text-lg font-bold text-white">{trail.case.name}</h2>
                <span className="font-mono text-xs text-cyan-300">{trail.total_hops} Tracked Hops • {formatINR(trail.total_amount_moved)}</span>
              </div>
              <p className="mt-2 text-sm text-slate-300 leading-relaxed">{trail.case.description}</p>
              <div className="mt-4 grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-center text-xs">
                {[
                  ['Feeders', trail.case.feeders.length, 'text-blue-300'],
                  ['Mules', trail.case.mules.length, 'text-amber-300'],
                  ['Hubs', trail.case.hubs.length, 'text-rose-300'],
                  ['Exit Accounts', trail.case.cashouts.length, 'text-purple-300'],
                ].map(([lbl, val, clr]) => (
                  <div key={lbl} className="rounded-xl bg-slate-950/70 border border-slate-800 p-2.5">
                    <div className="text-[10px] text-slate-400 uppercase font-mono">{lbl}</div>
                    <div className={`font-display text-xl font-bold mt-0.5 ${clr}`}>{val}</div>
                  </div>
                ))}
              </div>
            </div>

            <div className="lg:col-span-5 glass-card rounded-2xl p-5 border border-amber-400/25">
              <div className="flex items-center gap-2 text-xs font-mono uppercase tracking-wider text-amber-300">
                <MessageSquareWarning className="h-4 w-4" />
                Linked Synthetic Scam Context
              </div>
              {trail.scam_context ? (
                <div className="mt-3 space-y-2 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-white">{trail.scam_context.category}</span>
                    <span className="font-mono text-[10px] text-amber-200">{trail.scam_context.id}</span>
                  </div>
                  <p className="rounded-xl bg-slate-950/80 border border-slate-800 p-3 text-slate-300 italic leading-relaxed">
                    “{trail.scam_context.text}”
                  </p>
                  <div className="text-[10px] text-slate-400">
                    Provenance: {trail.scam_context.source_reliability} • {trail.scam_context.consent_basis}
                  </div>
                </div>
              ) : (
                <p className="mt-3 text-xs text-slate-400">No linked synthetic complaint context recorded.</p>
              )}
            </div>
          </div>

          {/* Visual Transaction Timeline */}
          <div className="glass-card rounded-2xl p-5">
            <div className="flex items-center justify-between mb-5">
              <h3 className="font-display text-base font-semibold text-white">
                Chronological Hop Timeline ({trail.timeline.length} Events)
              </h3>
              <span className="text-[11px] font-mono text-slate-400">Sorted oldest → newest</span>
            </div>

            <div className="relative space-y-3 pl-6 before:absolute before:left-[9px] before:top-2 before:bottom-2 before:w-[2px] before:bg-gradient-to-b before:from-cyan-400 before:via-amber-400 before:to-purple-500">
              {trail.timeline.slice(0, 28).map((ev) => (
                <div key={ev.tx_id} className="relative">
                  <span
                    className={`absolute -left-[22px] top-4 h-3.5 w-3.5 rounded-full border-2 border-[#050814] ${
                      ev.risk_level === 'High' ? 'bg-rose-400 shadow-[0_0_10px_#F43F5E]' : 'bg-cyan-400'
                    }`}
                  />
                  <div className="rounded-xl border border-slate-800 bg-slate-950/70 hover:border-cyan-400/40 p-3.5 transition-all">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-[11px] font-bold text-cyan-300">#{ev.step} • {ev.tx_id}</span>
                        <span className={`rounded-md border px-2 py-0.5 text-[10px] font-semibold ${stageColor(ev.stage)}`}>
                          {ev.stage}
                        </span>
                        {ev.delta_min > 0 && ev.delta_min <= 20 && (
                          <span className="inline-flex items-center gap-1 rounded-md bg-rose-500/15 border border-rose-400/30 px-1.5 py-0.5 text-[10px] font-mono text-rose-200">
                            <Zap className="h-2.5 w-2.5" /> +{ev.delta_min}m rapid
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-sm font-bold text-white">{formatINR(ev.amount)}</span>
                        <RiskBadge level={ev.risk_level} score={ev.risk_score} />
                      </div>
                    </div>

                    <div className="mt-2.5 flex flex-wrap items-center gap-2 font-mono text-xs text-slate-200">
                      <span className="rounded bg-slate-900 px-2 py-1 border border-slate-800">{ev.source_masked}</span>
                      <ArrowRight className="h-3.5 w-3.5 text-cyan-400" />
                      <span className="rounded bg-slate-900 px-2 py-1 border border-slate-800">{ev.dest_masked}</span>
                      <span className="ml-auto inline-flex items-center gap-1 text-[11px] text-slate-400">
                        <Clock className="h-3 w-3" /> {ev.timestamp} • {ev.channel}
                      </span>
                    </div>

                    <p className="mt-2 text-xs text-slate-400">{ev.context_note}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
