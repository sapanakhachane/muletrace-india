import { useState } from 'react';
import { KeyRound, Lock, Mail, ShieldCheck, User, X } from 'lucide-react';
import Logo from '../components/Logo';
import { api } from '../api/client';

export default function AuthModal({ isOpen, onClose, onAuthSuccess }) {
  const [mode, setMode] = useState('login'); // 'login' | 'register' | 'forgot'
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('analyst@muletrace.demo');
  const [password, setPassword] = useState('Analyst@2027');
  const [role, setRole] = useState('Analyst');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');

  if (!isOpen) return null;

  const fillDemo = (targetRole) => {
    setMode('login');
    setError('');
    setInfo('');
    if (targetRole === 'Admin') {
      setEmail('admin@muletrace.demo');
      setPassword('Admin@2027');
      setRole('Admin');
    } else {
      setEmail('analyst@muletrace.demo');
      setPassword('Analyst@2027');
      setRole('Analyst');
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setInfo('');
    setLoading(true);
    try {
      if (mode === 'login') {
        const res = await api.login(email, password);
        onAuthSuccess(res.user, res.token);
      } else if (mode === 'register') {
        const res = await api.register({ full_name: fullName, email, password, role });
        onAuthSuccess(res.user, res.token);
      } else {
        const res = await api.forgotPassword(email);
        setInfo(res.message);
      }
    } catch (err) {
      setError(err.message || 'Authentication failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-md p-4">
      <div className="relative w-full max-w-md glass-card rounded-2xl p-6 sm:p-7 border border-cyan-400/30 shadow-neon page-enter">
        <button
          onClick={onClose}
          className="absolute right-4 top-4 rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white"
          aria-label="Close"
        >
          <X className="h-4 w-4" />
        </button>

        <div className="flex flex-col items-center text-center">
          <Logo size={40} />
          <h2 className="mt-4 font-display text-xl font-bold text-white">
            {mode === 'login' ? 'Secure Workspace Access' : mode === 'register' ? 'Create Demo Account' : 'Reset Demo Password'}
          </h2>
          <p className="mt-1 text-xs text-slate-400">
            Mock role-based session handling for demonstration
          </p>
        </div>

        {/* Quick Demo Role Buttons */}
        {mode !== 'forgot' && (
          <div className="mt-5 grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => fillDemo('Analyst')}
              className={`rounded-xl border px-3 py-2 text-xs font-medium transition-all ${
                email === 'analyst@muletrace.demo' && mode === 'login'
                  ? 'border-cyan-400/60 bg-cyan-500/15 text-cyan-200'
                  : 'border-slate-700/70 bg-slate-900/60 text-slate-300 hover:border-cyan-400/40'
              }`}
            >
              Demo Analyst Login
            </button>
            <button
              type="button"
              onClick={() => fillDemo('Admin')}
              className={`rounded-xl border px-3 py-2 text-xs font-medium transition-all ${
                email === 'admin@muletrace.demo' && mode === 'login'
                  ? 'border-purple-400/60 bg-purple-500/15 text-purple-200'
                  : 'border-slate-700/70 bg-slate-900/60 text-slate-300 hover:border-purple-400/40'
              }`}
            >
              Demo Admin Login
            </button>
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-5 space-y-3.5">
          {mode === 'register' && (
            <div>
              <label className="text-xs text-slate-300 font-medium">Full Name</label>
              <div className="relative mt-1">
                <User className="h-4 w-4 text-slate-500 absolute left-3.5 top-3" />
                <input
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Ananya Sharma"
                  className="cyber-input pl-10"
                />
              </div>
            </div>
          )}

          <div>
            <label className="text-xs text-slate-300 font-medium">Email Address</label>
            <div className="relative mt-1">
              <Mail className="h-4 w-4 text-slate-500 absolute left-3.5 top-3" />
              <input
                required
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="analyst@muletrace.demo"
                className="cyber-input pl-10"
              />
            </div>
          </div>

          {mode !== 'forgot' && (
            <div>
              <label className="text-xs text-slate-300 font-medium">Password</label>
              <div className="relative mt-1">
                <Lock className="h-4 w-4 text-slate-500 absolute left-3.5 top-3" />
                <input
                  required
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="cyber-input pl-10"
                />
              </div>
            </div>
          )}

          {mode === 'register' && (
            <div>
              <label className="text-xs text-slate-300 font-medium">Demo Role</label>
              <select
                value={role}
                onChange={(e) => setRole(e.target.value)}
                className="cyber-input mt-1"
              >
                <option value="Analyst">Analyst (Investigations & Notes)</option>
                <option value="Admin">Admin (Full Console & Audit Logs)</option>
              </select>
            </div>
          )}

          {error && (
            <div className="rounded-xl border border-rose-400/40 bg-rose-500/10 px-3 py-2 text-xs text-rose-200">
              {error}
            </div>
          )}
          {info && (
            <div className="rounded-xl border border-emerald-400/40 bg-emerald-500/10 px-3 py-2 text-xs text-emerald-200">
              {info}
            </div>
          )}

          <button type="submit" disabled={loading} className="btn-primary w-full py-2.5">
            {mode === 'login' ? (
              <><ShieldCheck className="h-4 w-4" />{loading ? 'Authenticating...' : 'Sign In to Console'}</>
            ) : mode === 'register' ? (
              <><User className="h-4 w-4" />{loading ? 'Creating...' : 'Register Demo Account'}</>
            ) : (
              <><KeyRound className="h-4 w-4" />{loading ? 'Sending...' : 'Simulate Password Reset'}</>
            )}
          </button>
        </form>

        <div className="mt-4 flex items-center justify-between text-xs text-slate-400">
          {mode === 'login' ? (
            <>
              <button onClick={() => { setMode('forgot'); setError(''); setInfo(''); }} className="hover:text-cyan-300">
                Forgot password?
              </button>
              <button onClick={() => { setMode('register'); setError(''); setInfo(''); }} className="text-cyan-300 hover:underline">
                Create account
              </button>
            </>
          ) : (
            <button onClick={() => { setMode('login'); setError(''); setInfo(''); }} className="text-cyan-300 hover:underline mx-auto">
              ← Back to Sign In
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
