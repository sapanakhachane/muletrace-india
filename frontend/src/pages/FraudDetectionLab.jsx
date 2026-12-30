import { useEffect, useState } from 'react';
import { AlertCircle, BrainCircuit, CheckCircle2, Play, Sparkles } from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { api } from '../api/client';
import { RiskBadge } from '../components/RiskBadge';
import LoadingScreen from '../components/LoadingScreen';

const PRESETS = [
  {
    name: 'Mule Pass-Through (High Risk)',
    values: {
      amount: 47800,
      baseline_amount: 5500,
      hour_of_day: 2,
      tx_count_last_24h: 9,
      rapid_after_in_min: 7,
      out_to_in_ratio: 0.94,
      is_new_counterparty: true,
      account_age_days: 22,
      is_dormant_reactivated: true,
      channel: 'IMPS',
      tx_type: 'COMMISSION_PAYOUT',
      graph_degree: 8,
      linked_suspicious_cluster: true,
    },
  },
  {
    name: 'Unusual MSME Spike (Medium)',
    values: {
      amount: 32000,
      baseline_amount: 14000,
      hour_of_day: 19,
      tx_count_last_24h: 5,
      rapid_after_in_min: 65,
      out_to_in_ratio: 0.72,
      is_new_counterparty: true,
      account_age_days: 190,
      is_dormant_reactivated: false,
      channel: 'UPI',
      tx_type: 'TRANSFER',
      graph_degree: 4,
      linked_suspicious_cluster: false,
    },
  },
  {
    name: 'Routine Salary Bill-Pay (Low)',
    values: {
      amount: 3200,
      baseline_amount: 4800,
      hour_of_day: 11,
      tx_count_last_24h: 1,
      rapid_after_in_min: 920,
      out_to_in_ratio: 0.35,
      is_new_counterparty: false,
      account_age_days: 840,
      is_dormant_reactivated: false,
      channel: 'UPI',
      tx_type: 'BILL_PAY',
      graph_degree: 2,
      linked_suspicious_cluster: false,
    },
  },
];

export default function FraudDetectionLab() {
  const [form, setForm] = useState(PRESETS[0].values);
  const [result, setResult] = useState(null);
  const [scoring, setScoring] = useState(false);
  const [metrics, setMetrics] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .mlMetrics()
      .then((m) => setMetrics(m))
      .finally(() => setLoading(false));
    runScore(PRESETS[0].values);
  }, []);

  const runScore = async (payload = form) => {
    setScoring(true);
    try {
      const res = await api.scoreTransaction(payload);
      setResult(res);
    } catch {
      // handled gracefully below
    } finally {
      setScoring(false);
    }
  };

  if (loading) return <LoadingScreen label="Loading Scikit-learn Isolation Forest & Random Forest..." />;

  const scoreColor =
    !result ? '#00E5FF' : result.risk_score >= 70 ? '#F43F5E' : result.risk_score >= 40 ? '#F59E0B' : '#10B981';

  const compChart = result
    ? [
        { name: 'Random Forest', score: result.components.random_forest_score, fill: '#00E5FF' },
        { name: 'Isolation Forest', score: result.components.isolation_forest_score, fill: '#A855F7' },
        { name: 'Graph Context', score: result.components.graph_context_score, fill: '#3B82F6' },
        { name: 'Rule Baseline', score: result.components.rule_baseline_score, fill: '#F59E0B' },
      ]
    : [];

  return (
    <div className="space-y-6 page-enter">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-white flex items-center gap-2.5">
            <BrainCircuit className="h-7 w-7 text-cyan-300" />
            AI-Powered Fraud Detection Lab
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            Live Python Scikit-learn scoring (Isolation Forest + Random Forest + Graph Context)
          </p>
        </div>
        <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-400/40 bg-amber-500/10 px-3 py-1 text-[11px] font-mono text-amber-200 self-start">
          <AlertCircle className="h-3.5 w-3.5" />
          EXPERIMENTAL — HUMAN REVIEW REQUIRED
        </span>
      </div>

      {/* Presets */}
      <div className="flex flex-wrap gap-2">
        {PRESETS.map((p) => (
          <button
            key={p.name}
            onClick={() => {
              setForm(p.values);
              runScore(p.values);
            }}
            className="rounded-xl border border-slate-700/80 bg-slate-900/70 px-3.5 py-2 text-xs text-slate-200 hover:border-cyan-400/50 hover:text-cyan-200 transition-all"
          >
            <Sparkles className="inline h-3.5 w-3.5 mr-1.5 text-cyan-300" />
            {p.name}
          </button>
        ))}
      </div>

      {/* Interactive Scorer Grid */}
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
        <div className="xl:col-span-6 glass-card rounded-2xl p-5 space-y-4">
          <h2 className="font-display text-base font-semibold text-white">Simulate Synthetic Transaction</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 text-xs">
            <label className="space-y-1">
              <span className="text-slate-300">Amount (INR)</span>
              <input
                type="number"
                value={form.amount}
                onChange={(e) => setForm({ ...form, amount: Number(e.target.value) })}
                className="cyber-input text-xs font-mono"
              />
            </label>
            <label className="space-y-1">
              <span className="text-slate-300">Account Baseline Avg (INR)</span>
              <input
                type="number"
                value={form.baseline_amount}
                onChange={(e) => setForm({ ...form, baseline_amount: Number(e.target.value) })}
                className="cyber-input text-xs font-mono"
              />
            </label>
            <label className="space-y-1">
              <span className="text-slate-300">Pass-Through Gap (min after inbound)</span>
              <input
                type="number"
                value={form.rapid_after_in_min}
                onChange={(e) => setForm({ ...form, rapid_after_in_min: Number(e.target.value) })}
                className="cyber-input text-xs font-mono"
              />
            </label>
            <label className="space-y-1">
              <span className="text-slate-300">Hour of Day (0–23)</span>
              <input
                type="number"
                min={0}
                max={23}
                value={form.hour_of_day}
                onChange={(e) => setForm({ ...form, hour_of_day: Number(e.target.value) })}
                className="cyber-input text-xs font-mono"
              />
            </label>
            <label className="space-y-1">
              <span className="text-slate-300">24h Transaction Frequency</span>
              <input
                type="number"
                value={form.tx_count_last_24h}
                onChange={(e) => setForm({ ...form, tx_count_last_24h: Number(e.target.value) })}
                className="cyber-input text-xs font-mono"
              />
            </label>
            <label className="space-y-1">
              <span className="text-slate-300">Account Age (days)</span>
              <input
                type="number"
                value={form.account_age_days}
                onChange={(e) => setForm({ ...form, account_age_days: Number(e.target.value) })}
                className="cyber-input text-xs font-mono"
              />
            </label>
            <label className="space-y-1">
              <span className="text-slate-300">Payment Channel</span>
              <select
                value={form.channel}
                onChange={(e) => setForm({ ...form, channel: e.target.value })}
                className="cyber-input text-xs"
              >
                <option value="UPI">UPI</option>
                <option value="IMPS">IMPS</option>
                <option value="NEFT">NEFT</option>
                <option value="RTGS">RTGS</option>
                <option value="Wallet">Wallet</option>
              </select>
            </label>
            <label className="space-y-1">
              <span className="text-slate-300">Transaction Type</span>
              <select
                value={form.tx_type}
                onChange={(e) => setForm({ ...form, tx_type: e.target.value })}
                className="cyber-input text-xs"
              >
                <option value="COMMISSION_PAYOUT">COMMISSION_PAYOUT</option>
                <option value="CASH_OUT">CASH_OUT</option>
                <option value="TRANSFER">TRANSFER</option>
                <option value="P2P_TRANSFER">P2P_TRANSFER</option>
                <option value="BILL_PAY">BILL_PAY</option>
                <option value="MERCHANT_PAY">MERCHANT_PAY</option>
              </select>
            </label>
            <label className="space-y-1">
              <span className="text-slate-300">Connected Graph Degree</span>
              <input
                type="number"
                min={0}
                max={30}
                value={form.graph_degree}
                onChange={(e) => setForm({ ...form, graph_degree: Number(e.target.value) })}
                className="cyber-input text-xs font-mono"
              />
            </label>
            <div className="flex flex-col justify-center gap-2 pt-3">
              <label className="inline-flex items-center gap-2 cursor-pointer text-slate-300">
                <input
                  type="checkbox"
                  checked={form.is_dormant_reactivated}
                  onChange={(e) => setForm({ ...form, is_dormant_reactivated: e.target.checked })}
                  className="accent-cyan-400"
                />
                Dormant Account Reactivated
              </label>
              <label className="inline-flex items-center gap-2 cursor-pointer text-slate-300">
                <input
                  type="checkbox"
                  checked={form.linked_suspicious_cluster}
                  onChange={(e) => setForm({ ...form, linked_suspicious_cluster: e.target.checked })}
                  className="accent-rose-400"
                />
                Linked to Flagged Cluster
              </label>
            </div>
          </div>

          <button onClick={() => runScore(form)} disabled={scoring} className="btn-primary w-full py-2.5">
            <Play className="h-4 w-4" />
            {scoring ? 'Scoring via Scikit-learn...' : 'Run AI Fraud & Anomaly Analysis'}
          </button>
        </div>

        {/* Result Panel */}
        <div className="xl:col-span-6 glass-card rounded-2xl p-5 flex flex-col justify-between">
          {result ? (
            <>
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <span className="text-[11px] font-mono uppercase tracking-wider text-slate-400">
                    Combined Review-Priority Score (0–100)
                  </span>
                  <div className="mt-1 flex items-center gap-3">
                    <span className="font-display text-5xl font-bold" style={{ color: scoreColor }}>
                      {result.risk_score}
                    </span>
                    <RiskBadge level={result.risk_level} />
                  </div>
                </div>
                {/* Radial Score Bar */}
                <div className="w-full sm:w-44">
                  <div className="h-3 w-full rounded-full bg-slate-800 overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all duration-500"
                      style={{ width: `${result.risk_score}%`, background: scoreColor }}
                    />
                  </div>
                  <div className="mt-1 flex justify-between text-[10px] font-mono text-slate-500">
                    <span>0 Low</span>
                    <span>40 Med</span>
                    <span>70 High</span>
                    <span>100</span>
                  </div>
                </div>
              </div>

              <div className="mt-5 h-44 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={compChart} layout="vertical" margin={{ top: 0, right: 18, left: 20, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.12)" horizontal={false} />
                    <XAxis type="number" domain={[0, 100]} stroke="#64748b" tick={{ fontSize: 11 }} />
                    <YAxis type="category" dataKey="name" stroke="#cbd5e1" tick={{ fontSize: 11 }} width={100} />
                    <Tooltip
                      contentStyle={{ background: '#080E21', border: '1px solid rgba(56,189,248,0.35)', borderRadius: 10, fontSize: 12 }}
                    />
                    <Bar dataKey="score" radius={[0, 6, 6, 0]} barSize={18}>
                      {compChart.map((e) => (
                        <Cell key={e.name} fill={e.fill} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>

              <div className="mt-4 rounded-xl bg-slate-950/70 border border-slate-800 p-4">
                <div className="text-xs font-mono uppercase tracking-wider text-cyan-300 mb-2">
                  Explanation of Suspicious Indicators
                </div>
                <ul className="space-y-1.5">
                  {result.indicators.map((ind) => (
                    <li key={ind} className="flex items-start gap-2 text-xs text-slate-200">
                      <CheckCircle2 className="h-3.5 w-3.5 text-cyan-400 shrink-0 mt-0.5" />
                      {ind}
                    </li>
                  ))}
                </ul>
                <p className="mt-3 pt-2.5 border-t border-slate-800/80 text-xs text-amber-200/90">
                  <strong>Analyst Action:</strong> {result.recommendation}
                </p>
              </div>
            </>
          ) : (
            <LoadingScreen label="Waiting for score..." />
          )}
        </div>
      </div>

      {/* Model Evaluation & Feature Importance */}
      {metrics && (
        <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
          <div className="xl:col-span-7 glass-card rounded-2xl p-5">
            <h2 className="font-display text-base font-semibold text-white">
              Held-Out Chronological Benchmark (Baseline vs ML vs Graph+ML)
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              {metrics.evaluation.split_info.method} ({metrics.evaluation.split_info.test_samples} test TX • {metrics.evaluation.split_info.test_positive_rate}% positive)
            </p>
            <div className="h-64 mt-4 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={metrics.evaluation.models} margin={{ top: 8, right: 8, left: -14, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.12)" />
                  <XAxis dataKey="name" stroke="#94a3b8" tick={{ fontSize: 10 }} />
                  <YAxis domain={[0, 100]} stroke="#64748b" tick={{ fontSize: 11 }} />
                  <Tooltip contentStyle={{ background: '#080E21', border: '1px solid rgba(56,189,248,0.35)', borderRadius: 10, fontSize: 12 }} />
                  <Legend wrapperStyle={{ fontSize: 11 }} />
                  <Bar dataKey="precision" name="Precision %" fill="#00E5FF" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="recall" name="Recall %" fill="#8B5CF6" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="f1_score" name="F1 %" fill="#10B981" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="pr_auc" name="PR-AUC %" fill="#3B82F6" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="xl:col-span-5 glass-card rounded-2xl p-5">
            <h2 className="font-display text-base font-semibold text-white">Top Random Forest Feature Signals</h2>
            <p className="text-xs text-slate-400 mt-0.5">Causal time-aware features preventing future data leakage</p>
            <div className="mt-4 space-y-2.5">
              {metrics.feature_importances.map((f) => (
                <div key={f.feature}>
                  <div className="flex justify-between text-xs mb-1">
                    <span className="text-slate-200">{f.label}</span>
                    <span className="font-mono text-cyan-300">{f.importance}%</span>
                  </div>
                  <div className="h-2 rounded-full bg-slate-800 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-cyan-400 to-purple-500"
                      style={{ width: `${Math.min(f.importance * 3.2, 100)}%` }}
                    />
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
