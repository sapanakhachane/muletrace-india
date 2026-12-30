import { useEffect, useState } from 'react';
import {
  AlertTriangle,
  History,
  MessageSquarePlus,
  Network,
  Search,
  Send,
} from 'lucide-react';
import { api } from '../api/client';
import { RiskBadge, StatusBadge } from '../components/RiskBadge';
import LoadingScreen from '../components/LoadingScreen';

const STATUSES = ['New', 'Under Investigation', 'Reviewed', 'Escalated', 'Cleared'];

export default function AlertManagement({ user, onNavigate, onAlertCountChange }) {
  const [statusFilter, setStatusFilter] = useState('All');
  const [riskFilter, setRiskFilter] = useState('All');
  const [search, setSearch] = useState('');
  const [alerts, setAlerts] = useState([]);
  const [counts, setCounts] = useState({});
  const [selectedId, setSelectedId] = useState(null);
  const [noteText, setNoteText] = useState('');
  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(true);
  const [auditLogs, setAuditLogs] = useState([]);
  const [toast, setToast] = useState('');

  const actorName = user?.full_name || 'Priya Nair';
  const actorRole = user?.role || 'Analyst';

  const loadAlerts = async () => {
    setLoading(true);
    try {
      const res = await api.alerts({ status: statusFilter, risk_level: riskFilter, search });
      setAlerts(res.items);
      setCounts(res.status_counts || {});
      const openCnt =
        (res.status_counts?.New || 0) +
        (res.status_counts?.['Under Investigation'] || 0) +
        (res.status_counts?.Escalated || 0);
      if (onAlertCountChange) onAlertCountChange(openCnt);
      if (res.items.length > 0 && !res.items.some((a) => a.alert_id === selectedId)) {
        setSelectedId(res.items[0].alert_id);
      }
      const logs = await api.auditLogs();
      setAuditLogs(logs.items || []);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const t = setTimeout(loadAlerts, 150);
    return () => clearTimeout(t);
  }, [statusFilter, riskFilter, search]);

  const selected = alerts.find((a) => a.alert_id === selectedId) || alerts[0] || null;

  const notify = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(''), 2800);
  };

  const handleStatusChange = async (newStatus) => {
    if (!selected) return;
    setSaving(true);
    try {
      const updated = await api.updateAlertStatus(selected.alert_id, {
        status: newStatus,
        actor: actorName,
        role: actorRole,
      });
      setAlerts((prev) => prev.map((a) => (a.alert_id === updated.alert_id ? updated : a)));
      const logs = await api.auditLogs();
      setAuditLogs(logs.items || []);
      notify(`Updated ${selected.alert_id} → ${newStatus} (Audit logged)`);
      loadAlerts();
    } finally {
      setSaving(false);
    }
  };

  const handleAddNote = async (e) => {
    e.preventDefault();
    if (!selected || !noteText.trim()) return;
    setSaving(true);
    try {
      const updated = await api.addAlertNote(selected.alert_id, {
        note: noteText,
        author: actorName,
        role: actorRole,
      });
      setAlerts((prev) => prev.map((a) => (a.alert_id === updated.alert_id ? updated : a)));
      setNoteText('');
      const logs = await api.auditLogs();
      setAuditLogs(logs.items || []);
      notify(`Analyst note saved to ${selected.alert_id}`);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-5 page-enter">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-white flex items-center gap-2.5">
            <AlertTriangle className="h-7 w-7 text-rose-400" />
            Alert Management & Audit Trail
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            Review, annotate, escalate, or clear synthetic alerts • Persisted in SQLite with immutable audit logs
          </p>
        </div>
        {toast && (
          <div className="rounded-xl border border-emerald-400/40 bg-emerald-500/15 px-3.5 py-2 text-xs text-emerald-200">
            {toast}
          </div>
        )}
      </div>

      {/* Status Filter Pills */}
      <div className="flex flex-wrap gap-2">
        {['All', ...STATUSES].map((st) => (
          <button
            key={st}
            onClick={() => setStatusFilter(st)}
            className={`rounded-xl border px-3 py-1.5 text-xs font-medium transition-all ${
              statusFilter === st
                ? 'border-cyan-400/60 bg-cyan-500/20 text-cyan-200'
                : 'border-slate-800 bg-slate-950/60 text-slate-400 hover:text-white'
            }`}
          >
            {st}
            {st !== 'All' && (
              <span className="ml-1.5 font-mono text-[10px] text-slate-400">({counts[st] || 0})</span>
            )}
          </button>
        ))}
      </div>

      {/* Search + Risk Filter */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="h-4 w-4 text-slate-500 absolute left-3 top-3" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search alert ID, masked account, cluster, or category..."
            className="cyber-input pl-9 text-xs"
          />
        </div>
        <select value={riskFilter} onChange={(e) => setRiskFilter(e.target.value)} className="cyber-input sm:w-48 text-xs">
          <option value="All">All Risk Levels</option>
          <option value="High">High Risk</option>
          <option value="Medium">Medium Risk</option>
          <option value="Low">Low Risk</option>
        </select>
      </div>

      {/* Main Split View */}
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
        {/* Alert List */}
        <div className="xl:col-span-6 glass-card rounded-2xl overflow-hidden max-h-[600px] overflow-y-auto">
          {loading ? (
            <LoadingScreen label="Loading SQLite alert queue..." />
          ) : alerts.length === 0 ? (
            <div className="p-8 text-center text-sm text-slate-400">No alerts match your filters.</div>
          ) : (
            <div className="divide-y divide-slate-800/70">
              {alerts.map((a) => (
                <button
                  key={a.alert_id}
                  onClick={() => setSelectedId(a.alert_id)}
                  className={`w-full text-left p-4 transition-colors ${
                    selected?.alert_id === a.alert_id ? 'bg-cyan-500/10 border-l-2 border-cyan-400' : 'hover:bg-slate-900/60'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <span className="font-mono text-xs font-semibold text-cyan-300">{a.alert_id}</span>
                      <span className="ml-2 text-xs font-mono text-slate-300">{a.masked_id}</span>
                    </div>
                    <RiskBadge level={a.risk_level} score={a.risk_score} />
                  </div>
                  <div className="mt-1.5 text-sm font-semibold text-white">{a.category}</div>
                  <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
                    <StatusBadge status={a.status} />
                    <span className="font-mono text-[10px] text-slate-500">{a.detection_date}</span>
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Alert Detail & Case Workflow */}
        <div className="xl:col-span-6 glass-card rounded-2xl p-5 space-y-4 max-h-[600px] overflow-y-auto">
          {selected ? (
            <>
              <div className="flex flex-wrap items-start justify-between gap-3 pb-3 border-b border-slate-800">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-sm font-bold text-cyan-300">{selected.alert_id}</span>
                    <StatusBadge status={selected.status} />
                  </div>
                  <h2 className="mt-1 font-display text-lg font-bold text-white">{selected.category}</h2>
                  <div className="font-mono text-xs text-slate-400">{selected.masked_id} • {selected.detection_date}</div>
                </div>
                {selected.cluster_id && (
                  <button
                    onClick={() => onNavigate('network', { clusterId: selected.cluster_id })}
                    className="btn-secondary text-[11px] py-1.5 px-3"
                  >
                    <Network className="h-3.5 w-3.5" />
                    Inspect {selected.cluster_id}
                  </button>
                )}
              </div>

              <p className="text-xs text-slate-300 leading-relaxed">{selected.summary}</p>

              {/* Status Transition Controls */}
              <div>
                <div className="text-[11px] font-mono uppercase tracking-wider text-slate-400 mb-2">
                  Update Case Status (Reviewer: {actorName})
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {STATUSES.map((st) => (
                    <button
                      key={st}
                      disabled={saving || selected.status === st}
                      onClick={() => handleStatusChange(st)}
                      className={`rounded-lg border px-2.5 py-1.5 text-[11px] font-medium transition-all ${
                        selected.status === st
                          ? 'border-cyan-400 bg-cyan-500/25 text-cyan-100'
                          : 'border-slate-700 bg-slate-900/70 text-slate-300 hover:border-cyan-400/50 disabled:opacity-50'
                      }`}
                    >
                      {st}
                    </button>
                  ))}
                </div>
              </div>

              {/* Evidence */}
              <div>
                <div className="text-[11px] font-mono uppercase tracking-wider text-rose-300 mb-2">
                  Linked Evidence & Signals
                </div>
                <ul className="space-y-1.5">
                  {selected.evidence.map((ev) => (
                    <li key={ev} className="rounded-lg bg-slate-950/70 border border-slate-800 px-3 py-2 text-xs text-slate-200">
                      {ev}
                    </li>
                  ))}
                </ul>
                <div className="mt-2 text-[10px] font-mono text-slate-500">Provenance: {selected.provenance}</div>
              </div>

              {/* Add Note Form */}
              <form onSubmit={handleAddNote} className="space-y-2 pt-2 border-t border-slate-800">
                <label className="flex items-center gap-1.5 text-[11px] font-mono uppercase tracking-wider text-cyan-300">
                  <MessageSquarePlus className="h-3.5 w-3.5" />
                  Add Analyst Note
                </label>
                <div className="flex gap-2">
                  <input
                    value={noteText}
                    onChange={(e) => setNoteText(e.target.value)}
                    placeholder="Record review observation or escalation justification..."
                    className="cyber-input text-xs"
                  />
                  <button type="submit" disabled={saving || !noteText.trim()} className="btn-primary px-3.5 py-2">
                    <Send className="h-3.5 w-3.5" />
                  </button>
                </div>
              </form>

              {/* Notes History */}
              <div className="space-y-2">
                {(selected.notes || []).length === 0 ? (
                  <p className="text-xs text-slate-500 italic">No analyst notes yet.</p>
                ) : (
                  selected.notes.map((n) => (
                    <div key={n.id} className="rounded-xl bg-slate-950/70 border border-slate-800 p-3 text-xs">
                      <div className="flex items-center justify-between text-[10px] text-slate-400">
                        <span className="font-semibold text-cyan-200">{n.author} ({n.role})</span>
                        <span className="font-mono">{n.created_at}</span>
                      </div>
                      <p className="mt-1 text-slate-200">{n.note}</p>
                    </div>
                  ))
                )}
              </div>
            </>
          ) : (
            <div className="py-12 text-center text-slate-400 text-xs">Select an alert to review evidence and add notes.</div>
          )}
        </div>
      </div>

      {/* Immutable Audit Log */}
      <div className="glass-card rounded-2xl p-5">
        <div className="flex items-center gap-2 mb-3">
          <History className="h-4 w-4 text-purple-300" />
          <h2 className="font-display text-sm font-semibold text-white">Recent Immutable Audit Events</h2>
          <span className="ml-auto text-[10px] font-mono text-slate-500">SQLITE LOG</span>
        </div>
        <div className="overflow-x-auto max-h-52 overflow-y-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-800 text-[10px] font-mono uppercase text-slate-400">
                <th className="py-2 pr-3">Timestamp</th>
                <th className="py-2 pr-3">Event</th>
                <th className="py-2 pr-3">Actor</th>
                <th className="py-2 pr-3">Target</th>
                <th className="py-2">Details</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/50">
              {auditLogs.slice(0, 12).map((l) => (
                <tr key={l.id}>
                  <td className="py-2 pr-3 font-mono text-[10px] text-slate-400 whitespace-nowrap">{l.created_at}</td>
                  <td className="py-2 pr-3 font-mono text-[10px] text-cyan-300 whitespace-nowrap">{l.event_type}</td>
                  <td className="py-2 pr-3 text-slate-200 whitespace-nowrap">{l.actor}</td>
                  <td className="py-2 pr-3 font-mono text-[10px] text-purple-300 whitespace-nowrap">{l.target_id}</td>
                  <td className="py-2 text-slate-400">{l.details}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
