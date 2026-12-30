import { useEffect, useState } from 'react';
import { Copy, FileWarning, Lock, ShieldCheck, UserCheck } from 'lucide-react';
import { api } from '../api/client';
import { RiskBadge, StatusBadge } from '../components/RiskBadge';
import KpiCard from '../components/KpiCard';
import LoadingScreen from '../components/LoadingScreen';

export default function KycRiskPage() {
  const [filter, setFilter] = useState('All');
  const [data, setData] = useState(null);
  const [selected, setSelected] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    api
      .kycRecords(filter)
      .then((res) => {
        setData(res);
        setSelected(res.items[0] || null);
      })
      .finally(() => setLoading(false));
  }, [filter]);

  if (loading && !data) return <LoadingScreen label="Loading mock KYC verification sandbox..." />;

  return (
    <div className="space-y-6 page-enter">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-white flex items-center gap-2.5">
            <UserCheck className="h-7 w-7 text-emerald-300" />
            KYC Risk Analysis (Mock Sandbox)
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            Review indicators for identity consistency and duplicate synthetic profiles
          </p>
        </div>
        <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/35 bg-emerald-500/10 px-3 py-1 text-[11px] font-mono text-emerald-200 self-start">
          <Lock className="h-3.5 w-3.5" />
          ZERO AADHAAR / PAN / PII STORED
        </span>
      </div>

      {/* KPI Row */}
      {data && (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <KpiCard title="Synthetic Profiles" value={data.total} subtitle="Hashed mock doc tokens" icon={UserCheck} accent="cyan" />
          <KpiCard title="Review Required" value={data.review_required} subtitle="Treated as review signals" icon={FileWarning} accent="rose" />
          <KpiCard title="Mismatch Indicators" value={data.mismatch_flags} subtitle="Address / profile variance" icon={ShieldCheck} accent="amber" />
          <KpiCard title="Duplicate Profile Groups" value={data.duplicate_groups} subtitle="Shared onboarding tokens" icon={Copy} accent="purple" />
        </div>
      )}

      {/* Filter Bar */}
      <div className="flex flex-wrap gap-2">
        {['All', 'Review Required', 'Verified'].map((f) => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            className={`rounded-xl border px-3.5 py-1.5 text-xs font-medium transition-all ${
              filter === f
                ? 'border-cyan-400/60 bg-cyan-500/20 text-cyan-200'
                : 'border-slate-800 bg-slate-950/60 text-slate-400 hover:text-white'
            }`}
          >
            {f}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
        {/* Table */}
        <div className="xl:col-span-8 glass-card rounded-2xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-800 bg-slate-950/60 text-[10px] font-mono uppercase tracking-wider text-slate-400">
                  <th className="px-4 py-3">KYC ID</th>
                  <th className="px-4 py-3">Masked Account</th>
                  <th className="px-4 py-3">Doc Token</th>
                  <th className="px-4 py-3">Verification</th>
                  <th className="px-4 py-3">Duplicate Group</th>
                  <th className="px-4 py-3">Risk</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                {(data?.items || []).map((rec) => (
                  <tr
                    key={rec.kyc_id}
                    onClick={() => setSelected(rec)}
                    className={`cursor-pointer transition-colors ${
                      selected?.kyc_id === rec.kyc_id ? 'bg-cyan-500/10' : 'hover:bg-cyan-500/5'
                    }`}
                  >
                    <td className="px-4 py-3 font-mono text-cyan-300">{rec.kyc_id}</td>
                    <td className="px-4 py-3 font-mono text-slate-200">{rec.masked_id}</td>
                    <td className="px-4 py-3 font-mono text-slate-400">{rec.doc_token}</td>
                    <td className="px-4 py-3"><StatusBadge status={rec.kyc_verification_status} /></td>
                    <td className="px-4 py-3 font-mono text-[11px] text-purple-300">
                      {rec.duplicate_profile_group || '—'}
                    </td>
                    <td className="px-4 py-3">
                      <RiskBadge
                        level={rec.kyc_risk_score >= 70 ? 'High' : rec.kyc_risk_score >= 40 ? 'Medium' : 'Low'}
                        score={rec.kyc_risk_score}
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Inspector */}
        <div className="xl:col-span-4 glass-card rounded-2xl p-5">
          {selected ? (
            <div className="space-y-4 text-xs">
              <div>
                <span className="font-mono text-[10px] uppercase tracking-wider text-cyan-300">
                  Profile Review Details
                </span>
                <h3 className="font-mono text-base font-bold text-white mt-0.5">{selected.masked_id}</h3>
                <p className="text-slate-400">{selected.account_type} • {selected.city} • {selected.doc_token}</p>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div className="rounded-xl bg-slate-950/70 border border-slate-800 p-3">
                  <div className="text-[10px] text-slate-400">Document Status</div>
                  <div className="mt-1 font-semibold text-slate-100">{selected.document_status}</div>
                </div>
                <div className="rounded-xl bg-slate-950/70 border border-slate-800 p-3">
                  <div className="text-[10px] text-slate-400">Profile Variance</div>
                  <div className="mt-1 font-semibold text-slate-100">{selected.profile_consistency}</div>
                </div>
              </div>

              <div>
                <div className="text-[11px] font-mono uppercase tracking-wider text-amber-300 mb-2">
                  Indicators (Human Review Only)
                </div>
                <ul className="space-y-1.5">
                  {selected.indicators.map((ind) => (
                    <li key={ind} className="rounded-lg bg-slate-950/70 border border-slate-800 px-3 py-2 text-slate-200">
                      {ind}
                    </li>
                  ))}
                </ul>
              </div>

              <div>
                <div className="text-[11px] font-mono uppercase tracking-wider text-purple-300 mb-2">
                  Verification History
                </div>
                <div className="space-y-2 border-l border-purple-500/40 pl-3">
                  {selected.history.map((h, i) => (
                    <div key={i}>
                      <div className="font-mono text-[10px] text-purple-300">{h.date}</div>
                      <div className="text-slate-300">{h.event}</div>
                    </div>
                  ))}
                </div>
              </div>
              <div className="rounded-lg border border-emerald-400/20 bg-emerald-500/5 p-2.5 text-[10px] text-slate-400">
                {selected.provenance}
              </div>
            </div>
          ) : (
            <div className="py-12 text-center text-slate-400 text-xs">Select a mock KYC record to inspect details.</div>
          )}
        </div>
      </div>
    </div>
  );
}
