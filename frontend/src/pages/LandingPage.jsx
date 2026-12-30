import { useEffect, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  Cpu,
  Database,
  Eye,
  FileSearch,
  GitBranch,
  Lock,
  Mail,
  Menu,
  MessageSquareWarning,
  Network,
  Scale,
  Send,
  ShieldCheck,
  Sparkles,
  UserCheck,
  X,
} from 'lucide-react';
import Logo from '../components/Logo';
import NetworkCanvas from '../components/NetworkCanvas';
import { api } from '../api/client';

const FEATURES = [
  {
    icon: Network,
    title: 'Mule-Account Network Detection',
    desc: 'Interactive React Flow + NetworkX graph analytics uncovers feeder→mule→hub→exit clusters, circular rings, and collector hubs.',
    color: 'text-cyan-300 border-cyan-400/30 bg-cyan-500/10',
  },
  {
    icon: Cpu,
    title: 'Explainable AI Scoring',
    desc: 'Scikit-learn Isolation Forest + Random Forest combined with rule baselines produce 0–100 review scores with plain-English indicators.',
    color: 'text-purple-300 border-purple-400/30 bg-purple-500/10',
  },
  {
    icon: GitBranch,
    title: 'Suspicious Money Trail Timeline',
    desc: 'Reconstruct multi-hop transfers step-by-step with timestamps, pass-through gaps, amounts, and linked case context.',
    color: 'text-blue-300 border-blue-400/30 bg-blue-500/10',
  },
  {
    icon: MessageSquareWarning,
    title: 'Scam Call & Message Context',
    desc: 'Classify synthetic fake-job, commission-for-transfer, phishing, impersonation, and UPI-collect scam messages safely.',
    color: 'text-amber-300 border-amber-400/30 bg-amber-500/10',
  },
  {
    icon: UserCheck,
    title: 'Privacy-Safe KYC Signals',
    desc: 'Flag mock document mismatches, dormant reactivations, and duplicate synthetic profiles without ever exposing real Aadhaar or PAN.',
    color: 'text-emerald-300 border-emerald-400/30 bg-emerald-500/10',
  },
  {
    icon: FileSearch,
    title: 'Alert Queue & Audit Trail',
    desc: 'Human-in-the-loop workflow to review, annotate, escalate, or clear alerts with immutable SQLite audit logs and CSV/PDF reports.',
    color: 'text-rose-300 border-rose-400/30 bg-rose-500/10',
  },
];

const TECH_STACK = [
  { group: 'Frontend & Visuals', items: ['React.js', 'Tailwind CSS', 'Recharts', 'React Flow', 'Lucide Icons'] },
  { group: 'Backend & API', items: ['Python 3.13', 'FastAPI', 'REST API', 'Pydantic', 'SQLite Demo DB'] },
  { group: 'ML & Feature Engine', items: ['Scikit-learn', 'Isolation Forest', 'Random Forest', 'Pandas', 'NumPy'] },
  { group: 'Graph Analytics', items: ['NetworkX', 'PageRank', 'Betweenness', 'Cycle Detection', 'Community Clusters'] },
];

export default function LandingPage({ onExploreDashboard, onOpenAuth, currentUser }) {
  const [stats, setStats] = useState({
    transactions_analysed: 695,
    suspicious_activities_detected: 101,
    networks_identified: 4,
    alerts_generated: 20,
    synthetic_accounts: 98,
  });
  const [statsLive, setStatsLive] = useState(false);
  const [mobileMenu, setMobileMenu] = useState(false);
  const [contactForm, setContactForm] = useState({ name: '', email: '', organization: '', message: '' });
  const [contactState, setContactState] = useState({ status: 'idle', msg: '' });

  useEffect(() => {
    api
      .publicStats()
      .then((res) => {
        setStats(res);
        setStatsLive(true);
      })
      .catch(() => {
        // Keep clearly labeled fallback synthetic demo metrics
      });
  }, []);

  const scrollTo = (id) => {
    setMobileMenu(false);
    const el = document.getElementById(id);
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handleContact = async (e) => {
    e.preventDefault();
    setContactState({ status: 'loading', msg: '' });
    try {
      await api.submitContact(contactForm);
      setContactState({
        status: 'success',
        msg: 'Message saved in the local demo sandbox. Thank you for exploring MuleTrace India!',
      });
      setContactForm({ name: '', email: '', organization: '', message: '' });
    } catch (err) {
      setContactState({ status: 'error', msg: err.message || 'Unable to send message right now.' });
    }
  };

  return (
    <div className="min-h-screen text-slate-100 relative overflow-x-hidden">
      {/* Top Navbar */}
      <header className="sticky top-0 z-40 border-b border-cyan-400/15 bg-[#050814]/80 backdrop-blur-xl">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-5 py-3.5 lg:px-8">
          <button onClick={() => scrollTo('home')} className="text-left focus:outline-none">
            <Logo />
          </button>

          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-300">
            <button onClick={() => scrollTo('home')} className="hover:text-cyan-300 transition-colors">Home</button>
            <button onClick={() => scrollTo('features')} className="hover:text-cyan-300 transition-colors">Features</button>
            <button onClick={() => scrollTo('technology')} className="hover:text-cyan-300 transition-colors">Technology</button>
            <button onClick={onExploreDashboard} className="hover:text-cyan-300 transition-colors">Dashboard</button>
            <button onClick={() => scrollTo('about')} className="hover:text-cyan-300 transition-colors">About</button>
            <button onClick={() => scrollTo('contact')} className="hover:text-cyan-300 transition-colors">Contact</button>
          </nav>

          <div className="hidden md:flex items-center gap-3">
            {currentUser ? (
              <button onClick={onExploreDashboard} className="btn-primary">
                Open Console ({currentUser.role})
                <ArrowRight className="h-4 w-4" />
              </button>
            ) : (
              <>
                <button onClick={onOpenAuth} className="btn-secondary py-2 px-4 text-xs">
                  Sign In
                </button>
                <button onClick={onExploreDashboard} className="btn-primary py-2 px-4 text-xs">
                  Explore Dashboard
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </>
            )}
          </div>

          <button
            className="md:hidden rounded-lg border border-slate-700/80 p-2 text-slate-200 hover:border-cyan-400/50"
            onClick={() => setMobileMenu((v) => !v)}
            aria-label="Toggle Menu"
          >
            {mobileMenu ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>

        {/* Mobile Nav Drawer */}
        {mobileMenu && (
          <div className="md:hidden border-t border-cyan-500/15 bg-[#070C1E]/95 px-5 py-4 space-y-2">
            {[
              ['Home', () => scrollTo('home')],
              ['Features', () => scrollTo('features')],
              ['Technology', () => scrollTo('technology')],
              ['Dashboard', onExploreDashboard],
              ['About', () => scrollTo('about')],
              ['Contact', () => scrollTo('contact')],
            ].map(([label, fn]) => (
              <button
                key={label}
                onClick={fn}
                className="block w-full text-left rounded-lg px-3 py-2 text-sm text-slate-200 hover:bg-cyan-500/10 hover:text-cyan-300"
              >
                {label}
              </button>
            ))}
            <div className="pt-2 flex gap-2">
              <button onClick={onOpenAuth} className="btn-secondary flex-1 py-2 text-xs">Sign In</button>
              <button onClick={onExploreDashboard} className="btn-primary flex-1 py-2 text-xs">Dashboard</button>
            </div>
          </div>
        )}
      </header>

      {/* Hero Section */}
      <section id="home" className="relative overflow-hidden cyber-grid border-b border-cyan-500/10">
        <NetworkCanvas />
        <div className="absolute inset-0 bg-gradient-to-b from-transparent via-[#050814]/45 to-[#050814]" />

        <div className="relative mx-auto max-w-7xl px-5 pt-20 pb-20 lg:px-8 lg:pt-28 lg:pb-24">
          <div className="max-w-3xl">
            <div className="inline-flex items-center gap-2 rounded-full border border-cyan-400/35 bg-cyan-500/10 px-3.5 py-1.5 text-xs font-medium text-cyan-200 backdrop-blur-md">
              <Sparkles className="h-3.5 w-3.5 text-cyan-300" />
              INCURSION 2027 • FIREWALL ZERO (FZ-2) PROTOTYPE
              <span className="ml-1 rounded bg-purple-500/25 px-1.5 py-0.5 text-[10px] font-mono text-purple-200">
                SYNTHETIC DEMO
              </span>
            </div>

            <h1 className="mt-6 font-display text-5xl font-bold tracking-tight text-white sm:text-6xl lg:text-7xl leading-[1.06]">
              Detect. <span className="text-gradient">Connect.</span> Protect.
            </h1>

            <p className="mt-5 text-lg text-slate-300 leading-relaxed max-w-2xl">
              AI-powered intelligence to uncover coordinated mule-account networks and suspicious financial
              activities — built with explainable machine learning, graph analytics, and human-in-the-loop review.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-4">
              <button onClick={onExploreDashboard} className="btn-primary px-6 py-3.5 text-sm">
                Explore Dashboard
                <ArrowRight className="h-4 w-4" />
              </button>
              <button onClick={() => scrollTo('about')} className="btn-secondary px-6 py-3.5 text-sm">
                Learn About MuleTrace
              </button>
            </div>

            <div className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-slate-400">
              <span className="inline-flex items-center gap-1.5">
                <Lock className="h-3.5 w-3.5 text-emerald-400" />
                Pseudonymised Demo Data Only
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Eye className="h-3.5 w-3.5 text-cyan-400" />
                Explainable Risk Indicators
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Scale className="h-3.5 w-3.5 text-purple-400" />
                Human Review Required
              </span>
            </div>
          </div>

          {/* Clearly Labeled Demo Statistics Cards */}
          <div className="mt-14">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <span className="inline-flex items-center gap-2 text-[11px] font-mono uppercase tracking-[0.2em] text-amber-300/90">
                <span className="h-2 w-2 rounded-full bg-amber-400 animate-pulse" />
                Clearly Labelled Demo Statistics (Synthetic Dataset)
              </span>
              <span className="text-[11px] font-mono text-slate-400">
                {statsLive ? '● Live from FastAPI Engine' : '● Sandbox Preview'}
              </span>
            </div>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {[
                { label: 'Transactions Analysed', value: stats.transactions_analysed.toLocaleString('en-IN'), icon: Activity, accent: 'border-cyan-400/30 text-cyan-300', sub: 'Synthetic 30-day ledger' },
                { label: 'Suspicious Activities Detected', value: stats.suspicious_activities_detected.toLocaleString('en-IN'), icon: AlertTriangle, accent: 'border-rose-400/30 text-rose-300', sub: 'ML + Graph score ≥ 70' },
                { label: 'Networks Identified', value: stats.networks_identified, icon: Network, accent: 'border-purple-400/30 text-purple-300', sub: 'Coordinated demo clusters' },
                { label: 'Alerts Generated', value: stats.alerts_generated, icon: ShieldCheck, accent: 'border-blue-400/30 text-blue-300', sub: 'Queued for analyst review' },
              ].map((card) => (
                <div key={card.label} className="glass-card-hover rounded-2xl p-5">
                  <div className="flex items-start justify-between">
                    <span className="text-xs font-medium text-slate-400">{card.label}</span>
                    <div className={`rounded-lg border bg-slate-900/60 p-2 ${card.accent}`}>
                      <card.icon className="h-4 w-4" />
                    </div>
                  </div>
                  <div className="mt-3 font-display text-3xl font-bold text-white">{card.value}</div>
                  <div className="mt-1.5 flex items-center justify-between text-[11px]">
                    <span className="text-slate-400">{card.sub}</span>
                    <span className="font-mono text-amber-300/90">DEMO</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section id="features" className="mx-auto max-w-7xl px-5 py-20 lg:px-8">
        <div className="text-center max-w-2xl mx-auto">
          <p className="text-xs font-mono uppercase tracking-[0.22em] text-cyan-300">Platform Capabilities</p>
          <h2 className="mt-3 font-display text-3xl sm:text-4xl font-bold text-white">
            Built for Modern Financial Crime Investigators
          </h2>
          <p className="mt-3 text-slate-400">
            Financial fraud rarely lives in a single transaction. MuleTrace connects behavioural ML, graph topology,
            scam reports, and KYC signals into one explainable workspace.
          </p>
        </div>

        <div className="mt-12 grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map((f) => (
            <div key={f.title} className="glass-card-hover rounded-2xl p-6">
              <div className={`inline-flex h-11 w-11 items-center justify-center rounded-xl border ${f.color}`}>
                <f.icon className="h-5 w-5" />
              </div>
              <h3 className="mt-4 font-display text-lg font-semibold text-white">{f.title}</h3>
              <p className="mt-2 text-sm text-slate-400 leading-relaxed">{f.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Technology Section */}
      <section id="technology" className="border-y border-cyan-500/10 bg-[#070C1E]/55">
        <div className="mx-auto max-w-7xl px-5 py-20 lg:px-8">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
            <div className="max-w-2xl">
              <p className="text-xs font-mono uppercase tracking-[0.22em] text-purple-300">Architecture & Stack</p>
              <h2 className="mt-3 font-display text-3xl sm:text-4xl font-bold text-white">
                End-to-End Pipeline: Data → Graph → ML → Human Review
              </h2>
              <p className="mt-3 text-slate-400">
                Engineered around chronological, leakage-free feature extraction, transparent ensemble scoring,
                and real NetworkX graph analytics over masked synthetic accounts.
              </p>
            </div>
            <button onClick={onExploreDashboard} className="btn-secondary shrink-0 self-start">
              Inspect Live Models
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>

          <div className="mt-10 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {TECH_STACK.map((t) => (
              <div key={t.group} className="glass-card rounded-2xl p-5">
                <div className="flex items-center gap-2 text-cyan-300 text-xs font-mono uppercase tracking-wider">
                  <Database className="h-3.5 w-3.5" />
                  {t.group}
                </div>
                <ul className="mt-4 space-y-2">
                  {t.items.map((it) => (
                    <li key={it} className="flex items-center gap-2 text-sm text-slate-200">
                      <span className="h-1.5 w-1.5 rounded-full bg-gradient-to-r from-cyan-400 to-purple-400" />
                      {it}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>

          {/* Pipeline strip */}
          <div className="mt-8 glass-card rounded-2xl p-5 overflow-x-auto">
            <div className="flex items-center justify-between gap-3 min-w-[740px] text-xs">
              {[
                ['1. Synthetic Input', 'Masked IDs & schema'],
                ['2. Feature Engine', 'Velocity & pass-through'],
                ['3. ML Scoring', 'Isolation Forest + RF'],
                ['4. Graph Engine', 'NetworkX clusters'],
                ['5. Explainable Alert', 'Component breakdown'],
                ['6. Human Review', 'Notes & audit trail'],
              ].map(([step, detail], idx, arr) => (
                <div key={step} className="flex items-center gap-3 flex-1">
                  <div className="rounded-xl border border-cyan-400/25 bg-slate-950/60 px-3 py-2.5 flex-1 text-center">
                    <div className="font-semibold text-cyan-200">{step}</div>
                    <div className="text-[11px] text-slate-400 mt-0.5">{detail}</div>
                  </div>
                  {idx < arr.length - 1 && <ArrowRight className="h-4 w-4 text-cyan-500/60 shrink-0" />}
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* About Section */}
      <section id="about" className="mx-auto max-w-7xl px-5 py-20 lg:px-8">
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 items-center">
          <div className="lg:col-span-7">
            <p className="text-xs font-mono uppercase tracking-[0.22em] text-cyan-300">About MuleTrace India</p>
            <h2 className="mt-3 font-display text-3xl sm:text-4xl font-bold text-white">
              Protecting Innocent Account Holders & Empowering Analysts
            </h2>
            <p className="mt-4 text-base text-slate-300 leading-relaxed">
              MuleTrace India is an AI-powered financial intelligence platform designed to identify suspicious
              financial activities and uncover coordinated mule-account networks. By combining machine learning,
              graph analytics and transaction monitoring, MuleTrace helps investigators understand complex financial
              relationships and prioritise suspicious cases.
            </p>
            <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="rounded-xl border border-emerald-400/25 bg-emerald-500/5 p-4">
                <div className="text-sm font-semibold text-emerald-300">Responsible AI Guardrails</div>
                <p className="mt-1 text-xs text-slate-400 leading-relaxed">
                  A mule account holder may themselves be a victim of fake job scams or social engineering.
                  Scores are investigation leads — never automated guilt verdicts.
                </p>
              </div>
              <div className="rounded-xl border border-purple-400/25 bg-purple-500/5 p-4">
                <div className="text-sm font-semibold text-purple-300">Benchmark Research Context</div>
                <p className="mt-1 text-xs text-slate-400 leading-relaxed">
                  Informed by research concepts from PaySim, IEEE-CIS, and Elliptic datasets, demonstrated
                  here using a fully synthetic, PII-free Indian-style sandbox.
                </p>
              </div>
            </div>
          </div>

          <div className="lg:col-span-5 glass-card rounded-2xl p-6 space-y-4">
            <div className="text-xs font-mono uppercase tracking-wider text-cyan-300">Demo Access Credentials</div>
            <div className="rounded-xl bg-slate-950/70 border border-slate-800 p-4">
              <div className="flex items-center justify-between">
                <span className="text-sm font-semibold text-white">Analyst Account</span>
                <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-cyan-500/20 text-cyan-300">ANALYST</span>
              </div>
              <div className="mt-2 font-mono text-xs text-slate-300">analyst@muletrace.demo</div>
              <div className="font-mono text-xs text-slate-400">Password: <span className="text-cyan-200">Analyst@2027</span></div>
            </div>
            <div className="rounded-xl bg-slate-950/70 border border-slate-800 p-4">
              <div className="flex items-center justify-between">
                <span className="text-sm font-semibold text-white">Admin Account</span>
                <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-purple-500/20 text-purple-300">ADMIN</span>
              </div>
              <div className="mt-2 font-mono text-xs text-slate-300">admin@muletrace.demo</div>
              <div className="font-mono text-xs text-slate-400">Password: <span className="text-purple-200">Admin@2027</span></div>
            </div>
            <button onClick={onOpenAuth} className="btn-primary w-full">
              Sign In to Dashboard
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </section>

      {/* Contact Section */}
      <section id="contact" className="border-t border-cyan-500/10 bg-[#070C1E]/55">
        <div className="mx-auto max-w-4xl px-5 py-20 lg:px-8">
          <div className="text-center">
            <p className="text-xs font-mono uppercase tracking-[0.22em] text-cyan-300">Contact & Feedback</p>
            <h2 className="mt-3 font-display text-3xl font-bold text-white">Connect With the MuleTrace Team</h2>
            <p className="mt-2 text-sm text-slate-400">
              Questions about the architecture, evaluation benchmarks, or hackathon demo? Drop a note in our local sandbox.
            </p>
          </div>

          <form onSubmit={handleContact} className="mt-10 glass-card rounded-2xl p-6 sm:p-8 space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="text-xs font-medium text-slate-300">Full Name</label>
                <input
                  required
                  value={contactForm.name}
                  onChange={(e) => setContactForm((p) => ({ ...p, name: e.target.value }))}
                  placeholder="Rohan Kulkarni"
                  className="cyber-input mt-1.5"
                />
              </div>
              <div>
                <label className="text-xs font-medium text-slate-300">Email Address</label>
                <input
                  required
                  type="email"
                  value={contactForm.email}
                  onChange={(e) => setContactForm((p) => ({ ...p, email: e.target.value }))}
                  placeholder="rohan@example.edu"
                  className="cyber-input mt-1.5"
                />
              </div>
            </div>
            <div>
              <label className="text-xs font-medium text-slate-300">Institution / Organization (Optional)</label>
              <input
                value={contactForm.organization}
                onChange={(e) => setContactForm((p) => ({ ...p, organization: e.target.value }))}
                placeholder="DYPIT Pimpri / Cybersecurity Club"
                className="cyber-input mt-1.5"
              />
            </div>
            <div>
              <label className="text-xs font-medium text-slate-300">Message</label>
              <textarea
                required
                rows={4}
                value={contactForm.message}
                onChange={(e) => setContactForm((p) => ({ ...p, message: e.target.value }))}
                placeholder="Share your feedback or demo inquiry..."
                className="cyber-input mt-1.5"
              />
            </div>

            {contactState.status === 'success' && (
              <div className="rounded-xl border border-emerald-400/35 bg-emerald-500/10 px-4 py-2.5 text-xs text-emerald-200">
                {contactState.msg}
              </div>
            )}
            {contactState.status === 'error' && (
              <div className="rounded-xl border border-rose-400/35 bg-rose-500/10 px-4 py-2.5 text-xs text-rose-200">
                {contactState.msg}
              </div>
            )}

            <button type="submit" disabled={contactState.status === 'loading'} className="btn-primary w-full sm:w-auto">
              <Send className="h-4 w-4" />
              {contactState.status === 'loading' ? 'Sending...' : 'Send Message'}
            </button>
          </form>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-slate-800/80 bg-[#040610]">
        <div className="mx-auto max-w-7xl px-5 py-8 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <Logo size={30} />
            <span className="hidden sm:inline text-slate-600">|</span>
            <p className="text-xs text-slate-400">
              Synthetic research prototype — not a substitute for bank compliance or law enforcement.
            </p>
          </div>
          <div className="flex items-center gap-2 text-xs text-slate-500 font-mono">
            <Mail className="h-3.5 w-3.5 text-cyan-400/70" />
            demo@muletrace.india (Sandbox)
          </div>
        </div>
      </footer>
    </div>
  );
}
