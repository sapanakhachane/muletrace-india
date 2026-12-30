import {
  Activity,
  AlertTriangle,
  BrainCircuit,
  FileBarChart2,
  GitBranch,
  Home,
  Info,
  LayoutDashboard,
  LogOut,
  MessageSquareWarning,
  Network,
  ShieldCheck,
  UserCheck,
  X,
} from 'lucide-react';
import Logo from './Logo';

export const NAV_ITEMS = [
  { id: 'overview', label: 'Dashboard Overview', icon: LayoutDashboard },
  { id: 'transactions', label: 'Transactions', icon: Activity },
  { id: 'ai-lab', label: 'AI Fraud Detection', icon: BrainCircuit },
  { id: 'network', label: 'Mule Network Graph', icon: Network, highlight: true },
  { id: 'trails', label: 'Money Trail Analysis', icon: GitBranch },
  { id: 'scam', label: 'Scam Msg Analyzer', icon: MessageSquareWarning },
  { id: 'kyc', label: 'KYC Risk Review', icon: UserCheck },
  { id: 'alerts', label: 'Alert Management', icon: AlertTriangle },
  { id: 'reports', label: 'Reports & Export', icon: FileBarChart2 },
  { id: 'about', label: 'About & Ethics', icon: Info },
];

export default function Sidebar({
  activeTab,
  onSelectTab,
  mobileOpen,
  onCloseMobile,
  user,
  onLogout,
  onGoHome,
  openAlertCount,
}) {
  const content = (
    <div className="flex h-full flex-col bg-[#060A19]/95 backdrop-blur-2xl border-r border-cyan-500/15">
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-4 border-b border-slate-800/70">
        <button onClick={onGoHome} className="focus:outline-none">
          <Logo size={34} />
        </button>
        <button
          onClick={onCloseMobile}
          className="lg:hidden rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      {/* Nav List */}
      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
        <div className="px-3 pb-2 text-[10px] font-mono uppercase tracking-[0.2em] text-slate-500">
          Intelligence Modules
        </div>
        {NAV_ITEMS.map((item) => {
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              onClick={() => {
                onSelectTab(item.id);
                onCloseMobile();
              }}
              className={`group flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-sm font-medium transition-all ${
                active
                  ? 'bg-gradient-to-r from-cyan-500/20 via-blue-500/15 to-purple-500/10 text-cyan-200 border border-cyan-400/35 shadow-[0_0_18px_rgba(0,229,255,0.12)]'
                  : 'text-slate-400 hover:text-slate-100 hover:bg-slate-800/50 border border-transparent'
              }`}
            >
              <span className="flex items-center gap-3 min-w-0">
                <item.icon
                  className={`h-4 w-4 shrink-0 ${
                    active ? 'text-cyan-300' : item.highlight ? 'text-purple-400 group-hover:text-cyan-300' : 'text-slate-500 group-hover:text-slate-200'
                  }`}
                />
                <span className="truncate">{item.label}</span>
              </span>
              {item.id === 'alerts' && openAlertCount > 0 && (
                <span className="ml-2 rounded-full bg-rose-500/20 border border-rose-400/40 px-2 py-0.5 text-[10px] font-mono text-rose-300">
                  {openAlertCount}
                </span>
              )}
              {item.highlight && !active && (
                <span className="h-1.5 w-1.5 rounded-full bg-cyan-400 animate-pulse" />
              )}
            </button>
          );
        })}
      </nav>

      {/* Bottom User & Home */}
      <div className="border-t border-slate-800/80 p-3 space-y-2">
        <div className="rounded-xl bg-slate-900/75 border border-slate-800 p-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-gradient-to-br from-cyan-500/30 to-purple-500/30 border border-cyan-400/30 text-xs font-bold text-cyan-200">
              {user?.full_name ? user.full_name.slice(0, 2).toUpperCase() : 'AN'}
            </div>
            <div className="min-w-0 flex-1">
              <div className="truncate text-xs font-semibold text-white">{user?.full_name || 'Guest Analyst'}</div>
              <div className="flex items-center gap-1 text-[10px] font-mono text-cyan-300">
                <ShieldCheck className="h-3 w-3" />
                {user?.role || 'Analyst'}
              </div>
            </div>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-2">
          <button
            onClick={onGoHome}
            className="flex items-center justify-center gap-1.5 rounded-lg border border-slate-700/70 bg-slate-900/60 py-1.5 text-xs text-slate-300 hover:border-cyan-400/40 hover:text-white"
          >
            <Home className="h-3.5 w-3.5" />
            Home
          </button>
          <button
            onClick={onLogout}
            className="flex items-center justify-center gap-1.5 rounded-lg border border-rose-500/25 bg-rose-500/10 py-1.5 text-xs text-rose-300 hover:bg-rose-500/20"
          >
            <LogOut className="h-3.5 w-3.5" />
            Sign Out
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop fixed sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 sticky top-0 h-screen">{content}</aside>

      {/* Mobile slide-over drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="fixed inset-0 bg-black/70 backdrop-blur-sm" onClick={onCloseMobile} />
          <div className="relative w-72 max-w-[85vw] h-full">{content}</div>
        </div>
      )}
    </>
  );
}
