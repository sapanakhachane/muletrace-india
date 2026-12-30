import { Fragment, useEffect, useState } from 'react';
import {
  ArrowUpDown,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Download,
  Filter,
  Search,
} from 'lucide-react';
import { api, formatINR } from '../api/client';
import { RiskBadge, StatusBadge } from '../components/RiskBadge';
import LoadingScreen from '../components/LoadingScreen';
import { exportToCSV } from '../components/ExportUtils';

export default function TransactionMonitor({ onNavigate }) {
  const [search, setSearch] = useState('');
  const [riskLevel, setRiskLevel] = useState('All');
  const [txType, setTxType] = useState('All');
  const [channel, setChannel] = useState('All');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [sortBy, setSortBy] = useState('timestamp');
  const [sortDir, setSortDir] = useState('desc');
  const [page, setPage] = useState(1);
  const [data, setData] = useState({ items: [], total: 0, total_pages: 1, page: 1 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [expandedTx, setExpandedTx] = useState(null);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError('');
    const timer = setTimeout(() => {
      api
        .transactions({
          search,
          risk_level: riskLevel,
          tx_type: txType,
          channel,
          date_from: dateFrom,
          date_to: dateTo,
          sort_by: sortBy,
          sort_dir: sortDir,
          page,
          page_size: 14,
        })
        .then((res) => {
          if (!cancelled) setData(res);
        })
        .catch((err) => {
          if (!cancelled) setError(err.message || 'Unable to load transactions.');
        })
        .finally(() => {
          if (!cancelled) setLoading(false);
        });
    }, 180);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [search, riskLevel, txType, channel, dateFrom, dateTo, sortBy, sortDir, page]);

  const toggleSort = (col) => {
    if (sortBy === col) setSortDir((d) => (d === 'desc' ? 'asc' : 'desc'));
    else {
      setSortBy(col);
      setSortDir('desc');
    }
    setPage(1);
  };

  const resetFilters = () => {
    setSearch('');
    setRiskLevel('All');
    setTxType('All');
    setChannel('All');
    setDateFrom('');
    setDateTo('');
    setPage(1);
  };

  const handleExport = () => {
    const rows = data.items.map((t) => ({
      tx_id: t.tx_id,
      timestamp: t.timestamp,
      sender_masked: t.source_masked,
      receiver_masked: t.dest_masked,
      amount: t.amount,
      channel: t.channel,
      tx_type: t.tx_type,
      risk_score: t.risk_score,
      risk_level: t.risk_level,
      status: t.status,
    }));
    exportToCSV(
      'muletrace-synthetic-transactions',
      ['TX ID', 'Timestamp', 'Sender (Masked)', 'Receiver (Masked)', 'Amount (INR)', 'Channel', 'Type', 'Risk Score', 'Risk Level', 'Status'],
      rows
    );
  };

  return (
    <div className="space-y-5 page-enter">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-white">Transaction Monitoring</h1>
          <p className="text-sm text-slate-400 mt-1">
            Synthetic masked ledger ({data.total.toLocaleString('en-IN')} matching records) — click any row for AI score breakdown
          </p>
        </div>
        <button onClick={handleExport} className="btn-secondary self-start text-xs py-2 px-4">
          <Download className="h-4 w-4" />
          Export Page CSV
        </button>
      </div>

      {/* Filters Card */}
      <div className="glass-card rounded-2xl p-4 space-y-3">
        <div className="flex items-center justify-between">
          <span className="inline-flex items-center gap-1.5 text-xs font-mono uppercase tracking-wider text-cyan-300">
            <Filter className="h-3.5 w-3.5" />
            Search & Filters
          </span>
          <button onClick={resetFilters} className="text-xs text-slate-400 hover:text-cyan-300">
            Reset all
          </button>
        </div>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-6">
          <div className="relative lg:col-span-2">
            <Search className="h-4 w-4 text-slate-500 absolute left-3 top-3" />
            <input
              value={search}
              onChange={(e) => { setSearch(e.target.value); setPage(1); }}
              placeholder="Search TX ID, masked account, cluster..."
              className="cyber-input pl-9 text-xs"
            />
          </div>
          <select value={riskLevel} onChange={(e) => { setRiskLevel(e.target.value); setPage(1); }} className="cyber-input text-xs">
            <option value="All">All Risk Levels</option>
            <option value="High">High Risk (70–100)</option>
            <option value="Medium">Medium Risk (40–69)</option>
            <option value="Low">Low Risk (0–39)</option>
          </select>
          <select value={channel} onChange={(e) => { setChannel(e.target.value); setPage(1); }} className="cyber-input text-xs">
            <option value="All">All Channels</option>
            <option value="UPI">UPI</option>
            <option value="IMPS">IMPS</option>
            <option value="NEFT">NEFT</option>
            <option value="RTGS">RTGS</option>
            <option value="Wallet">Wallet</option>
          </select>
          <select value={txType} onChange={(e) => { setTxType(e.target.value); setPage(1); }} className="cyber-input text-xs">
            <option value="All">All TX Types</option>
            <option value="TRANSFER">TRANSFER</option>
            <option value="COMMISSION_PAYOUT">COMMISSION_PAYOUT</option>
            <option value="CASH_OUT">CASH_OUT</option>
            <option value="P2P_TRANSFER">P2P_TRANSFER</option>
            <option value="MERCHANT_PAY">MERCHANT_PAY</option>
            <option value="BILL_PAY">BILL_PAY</option>
          </select>
          <div className="grid grid-cols-2 gap-1.5">
            <input
              type="date"
              value={dateFrom}
              onChange={(e) => { setDateFrom(e.target.value); setPage(1); }}
              className="cyber-input text-[11px] px-2"
              title="From Date"
            />
            <input
              type="date"
              value={dateTo}
              onChange={(e) => { setDateTo(e.target.value); setPage(1); }}
              className="cyber-input text-[11px] px-2"
              title="To Date"
            />
          </div>
        </div>
      </div>

      {/* Table */}
      <div className="glass-card rounded-2xl overflow-hidden">
        {loading ? (
          <LoadingScreen label="Querying synthetic transaction ledger..." />
        ) : error ? (
          <div className="p-6 text-sm text-rose-300">{error}</div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-800 bg-slate-950/60 text-[10px] font-mono uppercase tracking-wider text-slate-400">
                    <th className="px-4 py-3">TX ID</th>
                    <th className="px-4 py-3">Sender (Masked)</th>
                    <th className="px-4 py-3">Receiver (Masked)</th>
                    <th className="px-4 py-3">
                      <button onClick={() => toggleSort('amount')} className="inline-flex items-center gap-1 hover:text-cyan-300">
                        Amount <ArrowUpDown className="h-3 w-3" />
                      </button>
                    </th>
                    <th className="px-4 py-3">
                      <button onClick={() => toggleSort('timestamp')} className="inline-flex items-center gap-1 hover:text-cyan-300">
                        Date & Time <ArrowUpDown className="h-3 w-3" />
                      </button>
                    </th>
                    <th className="px-4 py-3">Type / Rail</th>
                    <th className="px-4 py-3">
                      <button onClick={() => toggleSort('risk_score')} className="inline-flex items-center gap-1 hover:text-cyan-300">
                        Risk Score <ArrowUpDown className="h-3 w-3" />
                      </button>
                    </th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3 w-8" />
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60">
                  {data.items.length === 0 ? (
                    <tr>
                      <td colSpan={9} className="px-4 py-10 text-center text-slate-400">
                        No synthetic transactions match the active filters.
                      </td>
                    </tr>
                  ) : (
                    data.items.map((t) => {
                      const isExp = expandedTx === t.tx_id;
                      return (
                        <Fragment key={t.tx_id}>
                          <tr
                            onClick={() => setExpandedTx(isExp ? null : t.tx_id)}
                            className="hover:bg-cyan-500/5 cursor-pointer transition-colors"
                          >
                            <td className="px-4 py-3 font-mono text-cyan-300 font-medium">{t.tx_id}</td>
                            <td className="px-4 py-3 font-mono text-slate-200">{t.source_masked}</td>
                            <td className="px-4 py-3 font-mono text-slate-200">{t.dest_masked}</td>
                            <td className="px-4 py-3 font-mono font-semibold text-white">{formatINR(t.amount)}</td>
                            <td className="px-4 py-3 font-mono text-slate-400">{t.timestamp.replace('T', ' ')}</td>
                            <td className="px-4 py-3">
                              <span className="text-slate-200">{t.tx_type}</span>
                              <span className="ml-1.5 text-[10px] font-mono px-1.5 py-0.5 rounded bg-slate-800 text-cyan-200">
                                {t.channel}
                              </span>
                            </td>
                            <td className="px-4 py-3">
                              <RiskBadge level={t.risk_level} score={t.risk_score} />
                            </td>
                            <td className="px-4 py-3">
                              <StatusBadge status={t.status} />
                            </td>
                            <td className="px-4 py-3 text-slate-400">
                              {isExp ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
                            </td>
                          </tr>
                          {isExp && (
                            <tr className="bg-slate-950/80">
                              <td colSpan={9} className="px-5 py-4">
                                <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
                                  <div className="lg:col-span-5">
                                    <div className="text-[11px] font-mono uppercase tracking-wider text-cyan-300 mb-2">
                                      Component Score Breakdown (Experimental)
                                    </div>
                                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-center">
                                      {[
                                        ['Random Forest', t.rf_score],
                                        ['Iso Forest', t.anomaly_score],
                                        ['Graph Context', t.graph_score],
                                        ['Rule Baseline', t.rule_score],
                                      ].map(([lbl, val]) => (
                                        <div key={lbl} className="rounded-lg bg-slate-900 border border-slate-800 p-2">
                                          <div className="text-[10px] text-slate-400">{lbl}</div>
                                          <div className="font-mono text-sm font-bold text-white mt-0.5">{val}</div>
                                        </div>
                                      ))}
                                    </div>
                                  </div>
                                  <div className="lg:col-span-5">
                                    <div className="text-[11px] font-mono uppercase tracking-wider text-purple-300 mb-2">
                                      Explainable Risk Indicators
                                    </div>
                                    <ul className="space-y-1 text-xs text-slate-300 list-disc list-inside">
                                      {(t.indicators || []).map((ind) => (
                                        <li key={ind}>{ind}</li>
                                      ))}
                                    </ul>
                                  </div>
                                  <div className="lg:col-span-2 flex flex-col justify-between gap-2">
                                    <div className="text-[11px] text-slate-400">
                                      Pass-through gap: <span className="font-mono text-cyan-200">{t.rapid_after_in_min}m</span>
                                      <br />
                                      vs Baseline: <span className="font-mono text-cyan-200">{t.amount_vs_baseline}×</span>
                                    </div>
                                    {t.cluster_id && (
                                      <button
                                        onClick={(e) => {
                                          e.stopPropagation();
                                          onNavigate('network', { clusterId: t.cluster_id });
                                        }}
                                        className="btn-secondary text-[11px] py-1.5 px-2.5"
                                      >
                                        Inspect {t.cluster_id}
                                      </button>
                                    )}
                                  </div>
                                </div>
                              </td>
                            </tr>
                          )}
                        </Fragment>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>

            {/* Pagination */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-800 px-4 py-3 text-xs text-slate-400">
              <span>
                Showing page <strong className="text-white">{data.page}</strong> of{' '}
                <strong className="text-white">{data.total_pages}</strong> ({data.total} records)
              </span>
              <div className="flex items-center gap-2">
                <button
                  disabled={page <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1.5 hover:border-cyan-400/50 disabled:opacity-40"
                >
                  <ChevronLeft className="h-3.5 w-3.5" /> Prev
                </button>
                <button
                  disabled={page >= data.total_pages}
                  onClick={() => setPage((p) => Math.min(data.total_pages, p + 1))}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1.5 hover:border-cyan-400/50 disabled:opacity-40"
                >
                  Next <ChevronRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
