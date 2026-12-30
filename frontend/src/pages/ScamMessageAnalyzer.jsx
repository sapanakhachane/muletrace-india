import { useEffect, useState } from 'react';
import {
  AlertTriangle,
  Lock,
  MessageSquareWarning,
  ScanSearch,
  ShieldCheck,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { api } from '../api/client';
import { RiskBadge } from '../components/RiskBadge';

export default function ScamMessageAnalyzer() {
  const [examples, setExamples] = useState([]);
  const [text, setText] = useState('');
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    api.scamExamples().then((res) => {
      setExamples(res.examples);
      if (res.examples[0]) {
        setText(res.examples[0].text);
        runAnalyze(res.examples[0].text);
      }
    });
  }, []);

  const runAnalyze = async (msg = text) => {
    if (!msg.trim()) return;
    setLoading(true);
    try {
      const res = await api.analyzeScam(msg);
      setResult(res);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6 page-enter">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-white flex items-center gap-2.5">
            <MessageSquareWarning className="h-7 w-7 text-amber-300" />
            Scam Call & Message Analysis
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            Classify synthetic fake job, commission-for-transfer, phishing, impersonation, and UPI-collect messages
          </p>
        </div>
        <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/35 bg-emerald-500/10 px-3 py-1 text-[11px] font-mono text-emerald-200 self-start">
          <Lock className="h-3.5 w-3.5" />
          NO PRIVATE MESSAGES STORED
        </span>
      </div>

      {/* Synthetic Examples */}
      <div>
        <div className="text-xs font-mono uppercase tracking-wider text-slate-400 mb-2">
          Load Synthetic Scam Example
        </div>
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-5">
          {examples.map((ex) => (
            <button
              key={ex.id}
              onClick={() => {
                setText(ex.text);
                runAnalyze(ex.text);
              }}
              className="text-left rounded-xl border border-slate-800 bg-slate-950/70 hover:border-cyan-400/50 p-3 transition-all"
            >
              <div className="font-mono text-[10px] text-cyan-300">{ex.id}</div>
              <div className="text-xs font-semibold text-white mt-1">{ex.category}</div>
              <div className="text-[10px] text-slate-400 mt-0.5 truncate">{ex.channel}</div>
            </button>
          ))}
        </div>
      </div>

      {/* Analyzer Workspace */}
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
        <div className="xl:col-span-6 glass-card rounded-2xl p-5 flex flex-col gap-4">
          <div>
            <h2 className="font-display text-base font-semibold text-white">Sample Message / Transcript Input</h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Enter a synthetic message only — never paste personal SMS, OTPs, or phone numbers.
            </p>
          </div>
          <textarea
            rows={7}
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="Paste a synthetic suspicious job offer, SMS phishing alert, or call transcript..."
            className="cyber-input flex-1 text-sm leading-relaxed"
          />
          <button onClick={() => runAnalyze(text)} disabled={loading || !text.trim()} className="btn-primary py-2.5">
            <ScanSearch className="h-4 w-4" />
            {loading ? 'Classifying Indicators...' : 'Analyze Message Risk'}
          </button>
        </div>

        <div className="xl:col-span-6 glass-card rounded-2xl p-5 space-y-4">
          {result ? (
            <>
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <span className="text-[10px] font-mono uppercase tracking-wider text-slate-400">
                    Predicted Scam Category
                  </span>
                  <h3 className="font-display text-2xl font-bold text-white mt-0.5">{result.category}</h3>
                </div>
                <RiskBadge level={result.risk_level} score={result.risk_score} />
              </div>

              {result.category_breakdown?.length > 0 && (
                <div className="h-44 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={result.category_breakdown} layout="vertical" margin={{ top: 0, right: 16, left: 10, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.1)" horizontal={false} />
                      <XAxis type="number" domain={[0, 100]} stroke="#64748b" tick={{ fontSize: 10 }} />
                      <YAxis type="category" dataKey="category" stroke="#cbd5e1" tick={{ fontSize: 10 }} width={140} />
                      <Tooltip
                        contentStyle={{ background: '#080E21', border: '1px solid rgba(56,189,248,0.35)', borderRadius: 10, fontSize: 11 }}
                      />
                      <Bar dataKey="score" radius={[0, 6, 6, 0]} barSize={14}>
                        {result.category_breakdown.map((e, i) => (
                          <Cell key={e.category} fill={i === 0 ? '#F43F5E' : '#3B82F6'} />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              )}

              {result.matched_signals?.length > 0 && (
                <div>
                  <div className="text-[11px] font-mono uppercase tracking-wider text-amber-300 mb-1.5">
                    Matched Risk Signals
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {result.matched_signals.map((sig) => (
                      <span key={sig} className="inline-flex items-center gap-1 rounded-md border border-amber-400/35 bg-amber-500/10 px-2 py-0.5 text-[11px] text-amber-200">
                        <AlertTriangle className="h-2.5 w-2.5" />
                        {sig}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              <div className="rounded-xl bg-slate-950/70 border border-slate-800 p-3.5 text-xs text-slate-300 leading-relaxed">
                <strong className="text-cyan-300">Detection Explanation:</strong> {result.explanation}
              </div>

              <div className="rounded-xl bg-emerald-500/10 border border-emerald-400/30 p-3.5 text-xs text-emerald-100 leading-relaxed flex items-start gap-2.5">
                <ShieldCheck className="h-4 w-4 text-emerald-300 shrink-0 mt-0.5" />
                <div>
                  <strong className="text-emerald-200 block mb-0.5">Recommended Safety Action</strong>
                  {result.recommended_action}
                </div>
              </div>
            </>
          ) : (
            <div className="py-16 text-center text-sm text-slate-400">
              Select a synthetic example or enter a message to inspect classification results.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
