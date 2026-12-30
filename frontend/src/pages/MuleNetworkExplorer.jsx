import { useCallback, useEffect, useState } from 'react';
import ReactFlow, {
  Background,
  Controls,
  Handle,
  MarkerType,
  MiniMap,
  Position,
} from 'reactflow';
import 'reactflow/dist/style.css';
import {
  AlertTriangle,
  ArrowDownLeft,
  ArrowUpRight,
  GitBranch,
  Info,
  Network,
  ShieldAlert,
  X,
} from 'lucide-react';
import { api, formatINR, formatINRShort } from '../api/client';
import { RiskBadge } from '../components/RiskBadge';
import LoadingScreen from '../components/LoadingScreen';

const TIER_STYLES = {
  feeder: {
    border: 'border-blue-400/60',
    badge: 'bg-blue-500/20 text-blue-300',
    label: 'FEEDER',
    glow: 'shadow-[0_0_16px_rgba(59,130,246,0.28)]',
    minimap: '#3B82F6',
  },
  mule: {
    border: 'border-amber-400/70',
    badge: 'bg-amber-500/20 text-amber-300',
    label: 'MULE LAYER',
    glow: 'shadow-[0_0_18px_rgba(245,158,11,0.3)]',
    minimap: '#F59E0B',
  },
  hub: {
    border: 'border-rose-400/80',
    badge: 'bg-rose-500/20 text-rose-300',
    label: 'COLLECTOR HUB',
    glow: 'shadow-[0_0_22px_rgba(244,63,94,0.38)]',
    minimap: '#F43F5E',
  },
  cashout: {
    border: 'border-purple-400/80',
    badge: 'bg-purple-500/25 text-purple-200',
    label: 'EXIT / CASH-OUT',
    glow: 'shadow-[0_0_22px_rgba(168,85,247,0.38)]',
    minimap: '#A855F7',
  },
  external: {
    border: 'border-emerald-400/50',
    badge: 'bg-emerald-500/15 text-emerald-300',
    label: 'LINKED NORMAL',
    glow: 'shadow-[0_0_12px_rgba(16,185,129,0.2)]',
    minimap: '#10B981',
  },
};

function AccountNode({ data, selected }) {
  const st = TIER_STYLES[data.tier] || TIER_STYLES.external;
  return (
    <div
      className={`min-w-[178px] rounded-xl border-2 bg-[#070D21]/95 backdrop-blur-md px-3 py-2.5 transition-all ${st.border} ${st.glow} ${
        selected ? 'ring-2 ring-cyan-300 scale-[1.04]' : 'hover:border-cyan-300'
      }`}
    >
      <Handle type="target" position={Position.Left} className="!bg-cyan-400 !w-2.5 !h-2.5 !border-0" />
      <div className="flex items-center justify-between gap-2 mb-1">
        <span className={`text-[9px] font-mono font-bold uppercase tracking-wider px-1.5 py-0.5 rounded ${st.badge}`}>
          {st.label}
        </span>
        <span
          className={`text-[10px] font-mono font-bold px-1.5 py-0.5 rounded ${
            data.risk_score >= 70
              ? 'bg-rose-500/25 text-rose-200'
              : data.risk_score >= 40
              ? 'bg-amber-500/25 text-amber-200'
              : 'bg-emerald-500/20 text-emerald-200'
          }`}
        >
          {Math.round(data.risk_score)}
        </span>
      </div>
      <div className="font-mono text-[11px] font-semibold text-white truncate">{data.display_label}</div>
      <div className="mt-1 flex items-center justify-between text-[10px] text-slate-400">
        <span>{data.account_type}</span>
        <span>{data.city}</span>
      </div>
      <Handle type="source" position={Position.Right} className="!bg-purple-400 !w-2.5 !h-2.5 !border-0" />
    </div>
  );
}

const nodeTypes = { accountNode: AccountNode };

export default function MuleNetworkExplorer({ initialClusterId, onNavigate }) {
  const [clusterId, setClusterId] = useState(initialClusterId || 'NET-MULE-01');
  const [graphData, setGraphData] = useState(null);
  const [rfNodes, setRfNodes] = useState([]);
  const [rfEdges, setRfEdges] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selectedAccountId, setSelectedAccountId] = useState(null);
  const [inspector, setInspector] = useState(null);
  const [inspectorLoading, setInspectorLoading] = useState(false);

  useEffect(() => {
    if (initialClusterId) setClusterId(initialClusterId);
  }, [initialClusterId]);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError('');
    api
      .networkGraph(clusterId)
      .then((res) => {
        if (cancelled) return;
        setGraphData(res);
        setRfNodes(
          res.nodes.map((n) => ({
            id: n.id,
            type: 'accountNode',
            position: n.position,
            data: n.data,
          }))
        );
        setRfEdges(
          res.edges.map((e) => ({
            id: e.id,
            source: e.source,
            target: e.target,
            animated: e.suspicious,
            label: clusterId === 'ALL' ? '' : `${formatINRShort(e.total_amount)} (${e.tx_count}×)`,
            labelStyle: { fill: '#cbd5e1', fontSize: 10, fontFamily: 'JetBrains Mono' },
            labelBgStyle: { fill: '#070C1E', fillOpacity: 0.85 },
            labelBgPadding: [4, 2],
            labelBgBorderRadius: 4,
            style: {
              stroke: e.suspicious ? '#F43F5E' : '#10B981',
              strokeWidth: e.suspicious ? Math.min(1.6 + e.tx_count * 0.45, 3.6) : 1.4,
              opacity: e.suspicious ? 0.9 : 0.6,
            },
            markerEnd: {
              type: MarkerType.ArrowClosed,
              color: e.suspicious ? '#F43F5E' : '#10B981',
              width: 15,
              height: 15,
            },
          }))
        );
        // Auto-select the first hub node for instant demo wow-factor
        if (res.cluster?.hubs?.[0]) {
          setSelectedAccountId(res.cluster.hubs[0]);
        } else {
          setSelectedAccountId(null);
          setInspector(null);
        }
      })
      .catch((err) => {
        if (!cancelled) setError(err.message || 'Failed to load graph analytics.');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [clusterId]);

  useEffect(() => {
    if (!selectedAccountId) return;
    setInspectorLoading(true);
    api
      .accountDetails(selectedAccountId)
      .then((res) => setInspector(res))
      .catch(() => setInspector(null))
      .finally(() => setInspectorLoading(false));
  }, [selectedAccountId]);

  const onNodeClick = useCallback((_, node) => {
    setSelectedAccountId(node.id);
  }, []);

  const clusters = graphData?.clusters || [];
  const activeCluster = graphData?.cluster;
  const gStats = graphData?.graph_stats;

  return (
    <div className="space-y-4 page-enter">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-white flex items-center gap-2.5">
            <Network className="h-7 w-7 text-cyan-300" />
            Mule Account Network Explorer
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            Interactive React Flow + NetworkX directed transfer graph • Click any account node to inspect risk & history
          </p>
        </div>
        {gStats && (
          <div className="flex flex-wrap gap-2 text-[11px] font-mono">
            <span className="rounded-lg border border-slate-700 bg-slate-900/70 px-2.5 py-1 text-slate-300">
              Nodes: <strong className="text-cyan-300">{gStats.total_nodes}</strong>
            </span>
            <span className="rounded-lg border border-slate-700 bg-slate-900/70 px-2.5 py-1 text-slate-300">
              Edges: <strong className="text-purple-300">{gStats.total_edges}</strong>
            </span>
            <span className="rounded-lg border border-slate-700 bg-slate-900/70 px-2.5 py-1 text-slate-300">
              Communities: <strong className="text-blue-300">{gStats.communities_detected}</strong>
            </span>
            <span className="rounded-lg border border-slate-700 bg-slate-900/70 px-2.5 py-1 text-slate-300">
              Cycle Nodes: <strong className="text-rose-300">{gStats.cycle_account_count}</strong>
            </span>
          </div>
        )}
      </div>

      {/* Cluster Tabs */}
      <div className="flex flex-wrap items-center gap-2">
        {clusters.map((c) => (
          <button
            key={c.cluster_id}
            onClick={() => setClusterId(c.cluster_id)}
            className={`rounded-xl border px-3.5 py-2 text-xs font-medium transition-all ${
              clusterId === c.cluster_id
                ? 'border-cyan-400/70 bg-cyan-500/20 text-cyan-100 shadow-neon'
                : 'border-slate-800 bg-slate-950/60 text-slate-300 hover:border-cyan-400/40'
            }`}
          >
            <span className="font-mono text-[10px] mr-1.5 text-cyan-300">{c.cluster_id}</span>
            {c.name}
          </button>
        ))}
        <button
          onClick={() => setClusterId('ALL')}
          className={`rounded-xl border px-3.5 py-2 text-xs font-medium transition-all ${
            clusterId === 'ALL'
              ? 'border-purple-400/70 bg-purple-500/20 text-purple-100 shadow-violet'
              : 'border-slate-800 bg-slate-950/60 text-slate-300 hover:border-purple-400/40'
          }`}
        >
          All 4 Clusters Grid
        </button>
      </div>

      {/* Active Cluster Summary Strip */}
      {activeCluster && (
        <div className="glass-card rounded-2xl p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4 border border-rose-400/25">
          <div className="space-y-1 max-w-3xl">
            <div className="flex flex-wrap items-center gap-2">
              <RiskBadge level="High" score={activeCluster.network_risk_score} />
              <span className="text-sm font-semibold text-white">{activeCluster.name}</span>
              <span className="text-xs text-slate-400">• {activeCluster.typology} • {activeCluster.city}</span>
            </div>
            <p className="text-xs text-slate-300">{activeCluster.description}</p>
            <div className="flex flex-wrap gap-1.5 pt-1">
              {activeCluster.indicators.map((ind) => (
                <span key={ind} className="inline-flex items-center gap-1 rounded-md bg-rose-500/10 border border-rose-400/25 px-2 py-0.5 text-[10px] text-rose-200">
                  <AlertTriangle className="h-2.5 w-2.5" />
                  {ind}
                </span>
              ))}
            </div>
          </div>
          <div className="flex flex-col sm:flex-row lg:flex-col gap-2 shrink-0">
            <button
              onClick={() => onNavigate('trails', { clusterId: activeCluster.cluster_id })}
              className="btn-secondary text-xs py-2 px-3"
            >
              <GitBranch className="h-3.5 w-3.5" />
              View Money Trail Timeline
            </button>
            <div className="text-[11px] font-mono text-slate-400 text-center">
              Volume: <strong className="text-white">{formatINRShort(activeCluster.total_volume)}</strong> • {activeCluster.tx_count} TX
            </div>
          </div>
        </div>
      )}

      {/* Main Graph + Node Inspector */}
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
        <div className={`${selectedAccountId ? 'xl:col-span-8' : 'xl:col-span-12'} glass-card rounded-2xl overflow-hidden relative`}>
          {/* Legend */}
          <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 border-b border-slate-800/80 bg-slate-950/70 text-[11px]">
            <div className="flex flex-wrap items-center gap-3">
              {Object.entries(TIER_STYLES).map(([k, v]) => (
                <span key={k} className="inline-flex items-center gap-1.5 text-slate-300">
                  <span className="h-2.5 w-2.5 rounded-full" style={{ background: v.minimap }} />
                  {v.label}
                </span>
              ))}
            </div>
            <span className="text-slate-400 font-mono text-[10px]">
              Animated Red Edge = Rapid/Suspicious Flow
            </span>
          </div>

          <div className="h-[560px] w-full bg-[#040712]">
            {loading ? (
              <LoadingScreen label="Computing NetworkX layout & edge aggregates..." />
            ) : error ? (
              <div className="p-6 text-rose-300 text-sm">{error}</div>
            ) : (
              <ReactFlow
                nodes={rfNodes}
                edges={rfEdges}
                nodeTypes={nodeTypes}
                onNodeClick={onNodeClick}
                fitView
                fitViewOptions={{ padding: 0.16 }}
                minZoom={0.25}
                maxZoom={1.7}
              >
                <Background color="rgba(56,189,248,0.12)" gap={28} />
                <Controls showInteractive={false} />
                <MiniMap
                  nodeColor={(n) => (TIER_STYLES[n.data?.tier] || TIER_STYLES.external).minimap}
                  maskColor="rgba(5, 8, 20, 0.78)"
                />
              </ReactFlow>
            )}
          </div>
        </div>

        {/* Account Node Inspector Drawer */}
        {selectedAccountId && (
          <div className="xl:col-span-4 glass-card rounded-2xl p-4 flex flex-col max-h-[605px] overflow-y-auto">
            <div className="flex items-start justify-between gap-2 pb-3 border-b border-slate-800">
              <div>
                <span className="text-[10px] font-mono uppercase tracking-wider text-cyan-300">
                  Account Node Inspector
                </span>
                <div className="font-mono text-sm font-bold text-white mt-0.5">
                  {inspector?.masked_id || selectedAccountId}
                </div>
              </div>
              <button
                onClick={() => {
                  setSelectedAccountId(null);
                  setInspector(null);
                }}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-800 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {inspectorLoading || !inspector ? (
              <div className="py-12 text-center text-xs text-slate-400">Loading node intelligence...</div>
            ) : (
              <div className="space-y-4 pt-3 text-xs">
                <div className="flex items-center justify-between">
                  <RiskBadge level={inspector.risk_level} score={inspector.risk_score} />
                  <span className="font-mono text-[10px] px-2 py-0.5 rounded bg-slate-800 text-slate-300">
                    {inspector.account_type} • {inspector.city}
                  </span>
                </div>

                {/* In / Out Metrics */}
                <div className="grid grid-cols-2 gap-2.5">
                  <div className="rounded-xl bg-slate-950/70 border border-slate-800 p-3">
                    <div className="flex items-center gap-1 text-[10px] text-cyan-300 uppercase font-mono">
                      <ArrowDownLeft className="h-3 w-3" /> Incoming
                    </div>
                    <div className="font-display text-lg font-bold text-white mt-1">{inspector.in_tx_count} TX</div>
                    <div className="text-[11px] font-mono text-slate-400">{formatINRShort(inspector.in_volume)}</div>
                  </div>
                  <div className="rounded-xl bg-slate-950/70 border border-slate-800 p-3">
                    <div className="flex items-center gap-1 text-[10px] text-rose-300 uppercase font-mono">
                      <ArrowUpRight className="h-3 w-3" /> Outgoing
                    </div>
                    <div className="font-display text-lg font-bold text-white mt-1">{inspector.out_tx_count} TX</div>
                    <div className="text-[11px] font-mono text-slate-400">{formatINRShort(inspector.out_volume)}</div>
                  </div>
                </div>

                {/* Graph Topology Stats */}
                <div className="grid grid-cols-3 gap-2 text-center font-mono text-[10px]">
                  <div className="rounded-lg bg-slate-900/70 border border-slate-800 p-2">
                    <div className="text-slate-400">Pass-Through</div>
                    <div className="text-cyan-200 font-bold mt-0.5">{inspector.pass_through_ratio.toFixed(2)}×</div>
                  </div>
                  <div className="rounded-lg bg-slate-900/70 border border-slate-800 p-2">
                    <div className="text-slate-400">Rapid Hops</div>
                    <div className="text-rose-300 font-bold mt-0.5">{inspector.rapid_hops}</div>
                  </div>
                  <div className="rounded-lg bg-slate-900/70 border border-slate-800 p-2">
                    <div className="text-slate-400">PageRank</div>
                    <div className="text-purple-300 font-bold mt-0.5">{inspector.pagerank.toFixed(3)}</div>
                  </div>
                </div>

                {/* Risk Indicators */}
                <div>
                  <div className="flex items-center gap-1.5 text-[11px] font-mono uppercase tracking-wider text-rose-300 mb-2">
                    <ShieldAlert className="h-3.5 w-3.5" />
                    Risk Indicators
                  </div>
                  <ul className="space-y-1.5">
                    {inspector.risk_indicators.map((ind) => (
                      <li key={ind} className="rounded-lg bg-rose-500/10 border border-rose-400/20 px-2.5 py-1.5 text-[11px] text-slate-200">
                        {ind}
                      </li>
                    ))}
                  </ul>
                </div>

                {/* Connected Accounts */}
                <div>
                  <div className="text-[11px] font-mono uppercase tracking-wider text-cyan-300 mb-2">
                    Connected Accounts ({inspector.connected_peers.length})
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {inspector.connected_peers.map((peer) => (
                      <button
                        key={peer.account_id}
                        onClick={() => setSelectedAccountId(peer.account_id)}
                        className="rounded-lg border border-slate-700 bg-slate-950/70 hover:border-cyan-400/60 px-2 py-1 font-mono text-[10px] text-slate-200 transition-colors"
                      >
                        {peer.masked_id}
                        <span className="ml-1 text-rose-300">{Math.round(peer.risk_score)}</span>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Recent Account Transaction History */}
                <div>
                  <div className="text-[11px] font-mono uppercase tracking-wider text-slate-400 mb-2">
                    Recent Transactions
                  </div>
                  <div className="space-y-1.5 max-h-48 overflow-y-auto pr-1">
                    {inspector.transactions.slice(0, 10).map((t) => {
                      const isIn = t.dest_id === inspector.account_id;
                      return (
                        <div key={t.tx_id} className="rounded-lg bg-slate-950/60 border border-slate-800/80 px-2.5 py-2 flex items-center justify-between gap-2">
                          <div className="min-w-0">
                            <div className="font-mono text-[10px] text-cyan-300">{t.tx_id} • {t.channel}</div>
                            <div className="text-[10px] text-slate-400 truncate">
                              {isIn ? `From ${t.source_masked}` : `To ${t.dest_masked}`}
                            </div>
                          </div>
                          <div className="text-right shrink-0">
                            <div className={`font-mono text-[11px] font-semibold ${isIn ? 'text-emerald-300' : 'text-rose-300'}`}>
                              {isIn ? '+' : '-'}{formatINR(t.amount)}
                            </div>
                            <div className="text-[9px] text-slate-500 font-mono">{t.timestamp.slice(5, 16).replace('T', ' ')}</div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                <div className="rounded-lg bg-cyan-500/5 border border-cyan-400/20 p-2.5 text-[10px] text-slate-400 flex items-start gap-2">
                  <Info className="h-3.5 w-3.5 text-cyan-400 shrink-0 mt-0.5" />
                  Shared edges or counterparties can have legitimate explanations. Treat this graph as an investigation lead requiring human verification.
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
