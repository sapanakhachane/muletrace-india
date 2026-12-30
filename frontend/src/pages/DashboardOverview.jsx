import { useEffect, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  ArrowUpRight,
  Network,
  ShieldAlert,
  Users,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { api, formatINRShort } from '../api/client';
import KpiCard from '../components/KpiCard';
import LoadingScreen from '../components/LoadingScreen';
import { RiskBadge, StatusBadge } from '../components/RiskBadge';

const ChartTooltip = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-xl border border-cyan-400/30 bg-[#080E21]/95 px-3.5 py-2.5 text-xs shadow-xl backdrop-blur-md">
      <div className="font-mono text-cyan-200 mb-1.5">{label}</div>
      {payload.map((p) => (
        <div key={p.name} className="flex items-center justify-between gap-4 py-0.5">
          <span className="flex items-center gap-1.5 text-slate-300">
            <span className="h-2 w-2 rounded-full" style={{ background: p.color }} />
            {p.name}
          </span>
          <span className="font-mono font-semibold text-white">{p.value}</span>
        </div>
      ))}
    </div>
  );
};

export default function DashboardOverview({ onNavigate }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    api
      .dashboardOverview()
      .then((res) => setData(res))
      .catch((err) => setError(err.message || 'Failed to load dashboard overview.'))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <LoadingScreen label="Aggregating ML & NetworkX metrics..." />;
  if (error) {
    return (
      <div className="glass-card rounded-2xl p-6 border-rose-400/40 text-rose-200 text-sm">
        <strong className="block mb-1">Backend Connection Error</strong>
        {error} — Ensure the FastAPI server is running on port 8000.
      </div>
    );
  }

  const { kpis, daily_trend, risk_distribution, channel_breakdown, recent_alerts, clusters, model_metrics } = data;

  return (
    <div className="space-y-6 page-enter">
      {/* Header Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-white">
            Financial Crime Command Center
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            Synthetic Indian-style dataset • Real Scikit-learn + NetworkX scores • Human review required
          </p>
        </div>
        <button
          onClick={() => onNavigate('network')}
          className="btn-primary self-start text-xs py-2.5 px-4"
        >
          <Network className="h-4 w-4" />
          Open Mule Network Graph
        </button>
      </div>

      {/* KPI Row */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard
          title="Total Transactions Analysed"
          value={kpis.total_transactions.toLocaleString('en-IN')}
          subtitle={`Volume: ${formatINRShort(kpis.total_volume)}`}
          icon={Activity}
          accent="cyan"
          tag="DEMO"
        />
        <KpiCard
          title="Suspicious Transactions"
          value={kpis.suspicious_transactions.toLocaleString('en-IN')}
          subtitle={`${((kpis.suspicious_transactions / Math.max(kpis.total_transactions, 1)) * 100).toFixed(1)}% flagged (score ≥ 70)`}
          icon={AlertTriangle}
          accent="rose"
          tag="ML+GRAPH"
        />
        <KpiCard
          title="High-Risk Accounts"
          value={kpis.high_risk_accounts}
          subtitle={`${kpis.open_alerts} active review alerts`}
          icon={Users}
          accent="amber"
          tag="MASKED"
        />
        <KpiCard
          title="Connected Mule Networks"
          value={kpis.connected_mule_networks}
          subtitle="Detected via NetworkX clusters"
          icon={Network}
          accent="purple"
          tag="CLUSTERS"
        />
      </div>

      {/* Charts Row 1 */}
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
        <div className="xl:col-span-8 glass-card rounded-2xl p-5">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
            <div>
              <h2 className="font-display text-base font-semibold text-white">Fraud Detection Trends</h2>
              <p className="text-xs text-slate-400">Daily high-risk vs medium-risk vs low-risk transactions</p>
            </div>
            <span className="text-[11px] font-mono text-cyan-300 bg-cyan-500/10 border border-cyan-400/25 rounded-md px-2 py-0.5">
              LAST 21 ACTIVE DAYS
            </span>
          </div>
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={daily_trend} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
                <defs>
                  <linearGradient id="highGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#F43F5E" stopOpacity={0.45} />
                    <stop offset="95%" stopColor="#F43F5E" stopOpacity={0.02} />
                  </linearGradient>
                  <linearGradient id="lowGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#00E5FF" stopOpacity={0.28} />
                    <stop offset="95%" stopColor="#00E5FF" stopOpacity={0.01} />
                  </linearGradient>
                  <linearGradient id="medGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#F59E0B" stopOpacity={0.32} />
                    <stop offset="95%" stopColor="#F59E0B" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.12)" />
                <XAxis dataKey="date" stroke="#64748b" tick={{ fontSize: 11 }} />
                <YAxis stroke="#64748b" tick={{ fontSize: 11 }} />
                <Tooltip content={<ChartTooltip />} />
                <Legend wrapperStyle={{ fontSize: '12px', color: '#cbd5e1' }} />
                <Area type="monotone" dataKey="low_risk" name="Low Risk" stroke="#00E5FF" fill="url(#lowGrad)" strokeWidth={2} />
                <Area type="monotone" dataKey="medium_risk" name="Medium Risk" stroke="#F59E0B" fill="url(#medGrad)" strokeWidth={2} />
                <Area type="monotone" dataKey="high_risk" name="High Risk" stroke="#F43F5E" fill="url(#highGrad)" strokeWidth={2.2} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="xl:col-span-4 glass-card rounded-2xl p-5 flex flex-col">
          <div>
            <h2 className="font-display text-base font-semibold text-white">Risk Distribution</h2>
            <p className="text-xs text-slate-400">Combined ML + Graph score bands</p>
          </div>
          <div className="h-60 w-full mt-2">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={risk_distribution}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  innerRadius={56}
                  outerRadius={84}
                  paddingAngle={4}
                  stroke="rgba(5,8,20,0.9)"
                  strokeWidth={2}
                >
                  {risk_distribution.map((entry) => (
                    <Cell key={entry.name} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip content={<ChartTooltip />} />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="mt-auto space-y-2">
            {risk_distribution.map((r) => (
              <div key={r.name} className="flex items-center justify-between text-xs">
                <span className="flex items-center gap-2 text-slate-300">
                  <span className="h-2.5 w-2.5 rounded-full" style={{ background: r.color }} />
                  {r.name}
                </span>
                <span className="font-mono font-semibold text-white">{r.value}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Charts Row 2: Transaction Activity + Mule Cluster Highlights */}
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
        <div className="xl:col-span-6 glass-card rounded-2xl p-5">
          <div className="mb-4">
            <h2 className="font-display text-base font-semibold text-white">Channel Transaction Activity</h2>
            <p className="text-xs text-slate-400">Total vs high-risk transactions across payment rails</p>
          </div>
          <div className="h-60 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={channel_breakdown} margin={{ top: 6, right: 6, left: -16, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.12)" />
                <XAxis dataKey="channel" stroke="#64748b" tick={{ fontSize: 11 }} />
                <YAxis stroke="#64748b" tick={{ fontSize: 11 }} />
                <Tooltip content={<ChartTooltip />} />
                <Legend wrapperStyle={{ fontSize: '12px' }} />
                <Bar dataKey="count" name="Total TX" fill="#3B82F6" radius={[6, 6, 0, 0]} />
                <Bar dataKey="flagged" name="High Risk" fill="#F43F5E" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="xl:col-span-6 glass-card rounded-2xl p-5">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="font-display text-base font-semibold text-white">Priority Mule Clusters</h2>
              <p className="text-xs text-slate-400">Click a cluster to inspect its interactive graph</p>
            </div>
            <button onClick={() => onNavigate('trails')} className="text-xs text-cyan-300 hover:underline flex items-center gap-1">
              Money Trails <ArrowUpRight className="h-3.5 w-3.5" />
            </button>
          </div>
          <div className="space-y-2.5">
            {clusters.map((c) => (
              <button
                key={c.cluster_id}
                onClick={() => onNavigate('network', { clusterId: c.cluster_id })}
                className="w-full text-left rounded-xl border border-slate-800 bg-slate-950/60 hover:border-cyan-400/45 hover:bg-cyan-500/5 p-3.5 transition-all group"
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-[11px] text-cyan-300">{c.cluster_id}</span>
                      <span className="text-sm font-semibold text-white group-hover:text-cyan-200 transition-colors">
                        {c.name}
                      </span>
                    </div>
                    <p className="mt-0.5 text-xs text-slate-400">
                      {c.typology} • {c.member_count} accounts • {formatINRShort(c.total_volume)} moved
                    </p>
                  </div>
                  <RiskBadge score={c.network_risk_score} level={c.network_risk_score >= 70 ? 'High' : 'Medium'} />
                </div>
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Recent Alerts Table + Model Benchmark Bar */}
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
        <div className="xl:col-span-8 glass-card rounded-2xl p-5 overflow-hidden">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <ShieldAlert className="h-5 w-5 text-rose-400" />
              <h2 className="font-display text-base font-semibold text-white">Recent Priority Alerts</h2>
            </div>
            <button onClick={() => onNavigate('alerts')} className="text-xs text-cyan-300 hover:underline">
              Manage All Alerts →
            </button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-800 text-slate-400 uppercase tracking-wider font-mono text-[10px]">
                  <th className="py-2.5 pr-3">Alert ID</th>
                  <th className="py-2.5 pr-3">Account (Masked)</th>
                  <th className="py-2.5 pr-3">Category</th>
                  <th className="py-2.5 pr-3">Risk</th>
                  <th className="py-2.5 pr-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                {recent_alerts.map((a) => (
                  <tr
                    key={a.alert_id}
                    onClick={() => onNavigate('alerts')}
                    className="hover:bg-cyan-500/5 cursor-pointer transition-colors"
                  >
                    <td className="py-3 pr-3 font-mono text-cyan-300">{a.alert_id}</td>
                    <td className="py-3 pr-3 font-mono text-slate-200">{a.masked_id}</td>
                    <td className="py-3 pr-3 text-slate-300">{a.category}</td>
                    <td className="py-3 pr-3"><RiskBadge level={a.risk_level} score={a.risk_score} /></td>
                    <td className="py-3 pr-3"><StatusBadge status={a.status} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="xl:col-span-4 glass-card rounded-2xl p-5">
          <h2 className="font-display text-base font-semibold text-white">Model Benchmark (Held-Out)</h2>
          <p className="text-xs text-slate-400 mt-0.5">{model_metrics.split_info.method}</p>
          <div className="mt-4 space-y-3">
            {model_metrics.models.map((m) => (
              <div key={m.name} className="rounded-xl bg-slate-950/60 border border-slate-800/80 p-3">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-slate-100">{m.name}</span>
                  <span className="font-mono text-cyan-300">PR-AUC {m.pr_auc}%</span>
                </div>
                <div className="mt-2 h-1.5 w-full rounded-full bg-slate-800 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-cyan-400 via-blue-500 to-purple-500"
                    style={{ width: `${m.f1_score}%` }}
                  />
                </div>
                <div className="mt-1.5 flex items-center justify-between text-[10px] font-mono text-slate-400">
                  <span>P: {m.precision}% • R: {m.recall}%</span>
                  <span>F1: {m.f1_score}% • FPR: {m.false_positive_rate}%</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
