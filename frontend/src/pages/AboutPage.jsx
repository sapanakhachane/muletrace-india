import { Database, Info, Lock, Scale, ShieldCheck, AlertTriangle } from 'lucide-react';

export default function AboutPage() {
  return (
    <div className="space-y-6 page-enter max-w-5xl">
      <div>
        <h1 className="font-display text-2xl sm:text-3xl font-bold text-white flex items-center gap-2.5">
          <Info className="h-7 w-7 text-cyan-300" />
          About MuleTrace India
        </h1>
        <p className="mt-3 text-base text-slate-300 leading-relaxed">
          MuleTrace India is an AI-powered financial intelligence platform designed to identify suspicious
          financial activities and uncover coordinated mule-account networks. By combining machine learning,
          graph analytics and transaction monitoring, MuleTrace helps investigators understand complex financial
          relationships and prioritise suspicious cases.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <div className="glass-card rounded-2xl p-5 space-y-2.5">
          <div className="flex items-center gap-2 text-emerald-300 font-semibold text-sm">
            <Scale className="h-4 w-4" />
            Responsible AI & Human Oversight
          </div>
          <p className="text-xs text-slate-300 leading-relaxed">
            A money mule account may belong to an innocent victim deceived by fake employment offers,
            commission lures, or social engineering. MuleTrace never automatically labels anyone as a
            criminal or freezes real accounts — every alert provides explainable indicators for human review.
          </p>
        </div>

        <div className="glass-card rounded-2xl p-5 space-y-2.5">
          <div className="flex items-center gap-2 text-cyan-300 font-semibold text-sm">
            <Lock className="h-4 w-4" />
            Privacy & Synthetic Data Safeguards
          </div>
          <p className="text-xs text-slate-300 leading-relaxed">
            This prototype runs strictly on deterministic synthetic Indian-style transactions with masked
            pseudonymous account tokens (<span className="font-mono text-cyan-200">MT-XXXX-...</span>).
            Zero real Aadhaar numbers, PAN cards, UPI IDs, bank statements, or private messages are used.
          </p>
        </div>

        <div className="glass-card rounded-2xl p-5 space-y-2.5">
          <div className="flex items-center gap-2 text-purple-300 font-semibold text-sm">
            <Database className="h-4 w-4" />
            Research Dataset Context (FZ-2)
          </div>
          <ul className="text-xs text-slate-300 space-y-1.5 list-disc list-inside">
            <li><strong className="text-white">PaySim:</strong> Synthetic mobile-money transfer simulation concepts.</li>
            <li><strong className="text-white">IEEE-CIS:</strong> Tabular e-commerce fraud benchmark concepts.</li>
            <li><strong className="text-white">Elliptic:</strong> Graph-based illicit cluster classification concepts.</li>
          </ul>
        </div>

        <div className="glass-card rounded-2xl p-5 space-y-2.5">
          <div className="flex items-center gap-2 text-amber-300 font-semibold text-sm">
            <AlertTriangle className="h-4 w-4" />
            Known Risks & Limitations
          </div>
          <ul className="text-xs text-slate-300 space-y-1.5 list-disc list-inside">
            <li>Public/synthetic benchmarks do not fully capture live Indian UPI patterns.</li>
            <li>Shared counterparties or devices can have legitimate explanations.</li>
            <li>Real-world deployment requires institutional access, encryption, and legal review.</li>
          </ul>
        </div>
      </div>

      <div className="glass-card rounded-2xl p-5 flex items-start gap-3 border border-cyan-400/25">
        <ShieldCheck className="h-5 w-5 text-cyan-300 shrink-0 mt-0.5" />
        <div className="text-xs text-slate-300 leading-relaxed">
          <strong className="text-white">Regulatory Context:</strong> Informed by publicly available RBI KYC
          directions and BE(A)WARE consumer-awareness guidance warning citizens against renting or sharing
          bank accounts for commission transfers. This student hackathon prototype is strictly for defensive
          investigation demonstration and is not a substitute for bank compliance, legal advice, or law enforcement.
        </div>
      </div>
    </div>
  );
}
