export default function Logo({ compact = false, size = 36 }) {
  return (
    <div className="inline-flex items-center gap-2.5 select-none">
      <div
        style={{ width: size, height: size }}
        className="relative flex items-center justify-center rounded-xl bg-gradient-to-br from-cyan-500/20 via-blue-600/20 to-purple-600/25 border border-cyan-400/40 shadow-neon shrink-0"
      >
        <svg viewBox="0 0 40 40" className="w-[78%] h-[78%]" fill="none">
          <defs>
            <linearGradient id="mtGrad" x1="4" y1="4" x2="36" y2="36" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#00E5FF" />
              <stop offset="55%" stopColor="#3B82F6" />
              <stop offset="100%" stopColor="#A855F7" />
            </linearGradient>
          </defs>
          <path
            d="M20 3.5L33.5 9.2V19.6C33.5 27.9 27.6 34.4 20 36.8C12.4 34.4 6.5 27.9 6.5 19.6V9.2L20 3.5Z"
            stroke="url(#mtGrad)"
            strokeWidth="2.2"
            fill="rgba(0,229,255,0.08)"
          />
          <path
            d="M13 22L20 13L27 20L20 28L13 22Z"
            stroke="#38BDF8"
            strokeWidth="1.6"
            strokeDasharray="2 1.5"
            opacity="0.85"
          />
          <circle cx="20" cy="13" r="2.6" fill="#00E5FF" />
          <circle cx="13" cy="22" r="2.4" fill="#60A5FA" />
          <circle cx="27" cy="20" r="2.4" fill="#A855F7" />
          <circle cx="20" cy="28" r="2.4" fill="#F43F5E" />
        </svg>
      </div>
      {!compact && (
        <div className="leading-tight">
          <div className="font-display font-bold tracking-tight text-base text-white">
            MuleTrace <span className="text-gradient">India</span>
          </div>
          <div className="text-[10px] font-mono uppercase tracking-[0.18em] text-cyan-300/75">
            FinCrime AI Engine
          </div>
        </div>
      )}
    </div>
  );
}
