import Logo from './Logo';

export default function LoadingScreen({ label = 'Initializing MuleTrace intelligence engine...' }) {
  return (
    <div className="flex min-h-[340px] w-full flex-col items-center justify-center gap-5 py-12">
      <div className="relative">
        <div className="absolute -inset-4 rounded-full border border-cyan-400/20 animate-ping" />
        <div className="absolute -inset-2 rounded-2xl border-2 border-cyan-400/40 border-t-purple-400 animate-spin" />
        <Logo compact size={48} />
      </div>
      <div className="text-center">
        <p className="text-sm font-medium text-cyan-200">{label}</p>
        <p className="mt-1 text-xs font-mono text-slate-500">SYNTHETIC DEMO • SCIKIT-LEARN + NETWORKX</p>
      </div>
    </div>
  );
}
