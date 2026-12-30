import { useEffect, useState } from 'react';
import { LogIn, Menu, ShieldCheck } from 'lucide-react';
import Sidebar, { NAV_ITEMS } from './components/Sidebar';
import LandingPage from './pages/LandingPage';
import AuthModal from './pages/AuthModal';
import DashboardOverview from './pages/DashboardOverview';
import TransactionMonitor from './pages/TransactionMonitor';
import FraudDetectionLab from './pages/FraudDetectionLab';
import MuleNetworkExplorer from './pages/MuleNetworkExplorer';
import MoneyTrailPage from './pages/MoneyTrailPage';
import ScamMessageAnalyzer from './pages/ScamMessageAnalyzer';
import KycRiskPage from './pages/KycRiskPage';
import AlertManagement from './pages/AlertManagement';
import ReportsAnalytics from './pages/ReportsAnalytics';
import AboutPage from './pages/AboutPage';
import MultilingualChatbot from './components/MultilingualChatbot';
import { api } from './api/client';

const SESSION_KEY = 'muletrace_demo_session';

export default function App() {
  const [view, setView] = useState('landing'); // 'landing' | 'dashboard'
  const [activeTab, setActiveTab] = useState('overview');
  const [selectedClusterId, setSelectedClusterId] = useState('NET-MULE-01');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [openAlertCount, setOpenAlertCount] = useState(0);
  const [backendOnline, setBackendOnline] = useState(true);

  const [session, setSession] = useState(() => {
    try {
      const saved = localStorage.getItem(SESSION_KEY);
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });

  useEffect(() => {
    api
      .health()
      .then(() => setBackendOnline(true))
      .catch(() => setBackendOnline(false));

    api
      .alerts()
      .then((res) => {
        const c = res.status_counts || {};
        setOpenAlertCount((c.New || 0) + (c['Under Investigation'] || 0) + (c.Escalated || 0));
      })
      .catch(() => {});
  }, [view]);

  const handleAuthSuccess = (user, token) => {
    const newSession = { user, token };
    setSession(newSession);
    localStorage.setItem(SESSION_KEY, JSON.stringify(newSession));
    setAuthModalOpen(false);
    setView('dashboard');
  };

  const handleLogout = () => {
    setSession(null);
    localStorage.removeItem(SESSION_KEY);
    setView('landing');
  };

  const handleNavigate = (tab, opts = {}) => {
    if (opts.clusterId) setSelectedClusterId(opts.clusterId);
    setActiveTab(tab);
    setView('dashboard');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const activeUser = session?.user || {
    full_name: 'Priya Nair',
    role: 'Analyst',
    email: 'analyst@muletrace.demo',
  };

  if (view === 'landing') {
    return (
      <>
        <LandingPage
          currentUser={session?.user || null}
          onExploreDashboard={() => setView('dashboard')}
          onOpenAuth={() => setAuthModalOpen(true)}
        />
        <AuthModal
          isOpen={authModalOpen}
          onClose={() => setAuthModalOpen(false)}
          onAuthSuccess={handleAuthSuccess}
        />
        <MultilingualChatbot onNavigate={handleNavigate} />
      </>
    );
  }

  const currentNav = NAV_ITEMS.find((n) => n.id === activeTab);

  return (
    <div className="min-h-screen flex bg-[#050814] text-slate-100">
      <Sidebar
        activeTab={activeTab}
        onSelectTab={(id) => {
          setActiveTab(id);
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
        user={activeUser}
        onLogout={handleLogout}
        onGoHome={() => setView('landing')}
        openAlertCount={openAlertCount}
      />

      <div className="flex-1 flex flex-col min-w-0">
        {/* Topbar */}
        <header className="sticky top-0 z-30 border-b border-cyan-500/15 bg-[#060A19]/85 backdrop-blur-xl px-4 sm:px-6 py-3">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <button
                onClick={() => setMobileMenuOpen(true)}
                className="lg:hidden rounded-lg border border-slate-700/80 p-2 text-slate-200 hover:border-cyan-400/50"
                aria-label="Open menu"
              >
                <Menu className="h-4 w-4" />
              </button>
              <div className="truncate">
                <span className="text-[10px] font-mono uppercase tracking-[0.2em] text-slate-500 block">
                  MuleTrace India Console
                </span>
                <span className="font-display text-sm sm:text-base font-semibold text-white">
                  {currentNav?.label || 'Dashboard'}
                </span>
              </div>
            </div>

            <div className="flex items-center gap-2 sm:gap-3 shrink-0">
              <span
                className={`hidden sm:inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[10px] font-mono ${
                  backendOnline
                    ? 'border-emerald-400/35 bg-emerald-500/10 text-emerald-300'
                    : 'border-rose-400/35 bg-rose-500/10 text-rose-300'
                }`}
              >
                <span className={`h-1.5 w-1.5 rounded-full ${backendOnline ? 'bg-emerald-400 animate-pulse' : 'bg-rose-400'}`} />
                {backendOnline ? 'API LIVE' : 'API OFFLINE'}
              </span>

              <span className="hidden md:inline-flex items-center gap-1 rounded-full border border-amber-400/35 bg-amber-500/10 px-2.5 py-1 text-[10px] font-mono text-amber-200">
                SYNTHETIC DEMO
              </span>

              <button
                onClick={() => setAuthModalOpen(true)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-cyan-400/30 bg-cyan-500/10 px-3 py-1.5 text-xs font-medium text-cyan-200 hover:bg-cyan-500/20 transition-all"
              >
                {session?.user ? (
                  <>
                    <ShieldCheck className="h-3.5 w-3.5" />
                    <span className="hidden sm:inline">{session.user.role}</span>
                  </>
                ) : (
                  <>
                    <LogIn className="h-3.5 w-3.5" />
                    <span className="hidden sm:inline">Sign In</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </header>

        {/* Active Module Content */}
        <main className="flex-1 p-4 sm:p-6 lg:p-7 max-w-[1600px] w-full mx-auto">
          {activeTab === 'overview' && <DashboardOverview onNavigate={handleNavigate} />}
          {activeTab === 'transactions' && <TransactionMonitor onNavigate={handleNavigate} />}
          {activeTab === 'ai-lab' && <FraudDetectionLab />}
          {activeTab === 'network' && (
            <MuleNetworkExplorer initialClusterId={selectedClusterId} onNavigate={handleNavigate} />
          )}
          {activeTab === 'trails' && (
            <MoneyTrailPage initialClusterId={selectedClusterId} onNavigate={handleNavigate} />
          )}
          {activeTab === 'scam' && <ScamMessageAnalyzer />}
          {activeTab === 'kyc' && <KycRiskPage />}
          {activeTab === 'alerts' && (
            <AlertManagement
              user={activeUser}
              onNavigate={handleNavigate}
              onAlertCountChange={setOpenAlertCount}
            />
          )}
          {activeTab === 'reports' && <ReportsAnalytics />}
          {activeTab === 'about' && <AboutPage />}
        </main>

        {/* Responsible AI Footer Strip */}
        <footer className="border-t border-slate-800/70 bg-[#050814]/90 px-5 py-3 text-[11px] text-slate-500 flex flex-wrap items-center justify-between gap-2">
          <span>
            <strong className="text-slate-400">Responsible AI Notice:</strong> All transactions, accounts, KYC tokens, and scam examples are synthetic. Risk scores are experimental investigation leads requiring human review.
          </span>
          <span className="font-mono text-cyan-400/60">MuleTrace India v1.0</span>
        </footer>
      </div>

      <AuthModal
        isOpen={authModalOpen}
        onClose={() => setAuthModalOpen(false)}
        onAuthSuccess={handleAuthSuccess}
      />
      <MultilingualChatbot onNavigate={handleNavigate} />
    </div>
  );
}
