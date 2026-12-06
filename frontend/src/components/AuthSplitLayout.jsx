import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  Activity,
  ArrowLeft,
  BedDouble,
  Droplet,
  HeartPulse,
  ShieldCheck,
  Clock,
  Building2,
} from 'lucide-react';

export default function AuthSplitLayout({
  children,
  badge = 'Emergency Care Network',
  mottoTitle = 'Every Second Counts in an Emergency.',
  mottoSubtitle = 'Connect instantly to live ICU beds, ventilators, oxygen support, and verified blood banks near you.',
}) {
  return (
    <div className="min-h-screen lg:h-screen w-full grid grid-cols-1 lg:grid-cols-2 lg:overflow-hidden bg-white">
      {/* LEFT 50%: Hospital / Emergency Graphic Illustration */}
      <aside className="relative hidden lg:flex flex-col justify-between p-8 xl:p-12 bg-gradient-to-br from-[#0B2259] via-[#1D4ED8] to-[#2563EB] text-white overflow-hidden">
        {/* Clean subtle medical grid + soft ambient glow (no bubble particles) */}
        <div className="absolute inset-0 bg-medical-grid-dark opacity-50 pointer-events-none" />
        <div className="absolute -top-28 -left-24 w-96 h-96 rounded-full bg-sky-400/20 blur-3xl pointer-events-none" />
        <div className="absolute -bottom-32 -right-20 w-[28rem] h-[28rem] rounded-full bg-indigo-400/25 blur-3xl pointer-events-none" />

        {/* Brand Header */}
        <div className="relative z-10 flex items-center">
          <Link to="/" className="flex items-center gap-3 group">
            <div className="relative w-10 h-10 rounded-2xl bg-white/15 backdrop-blur-md border border-white/25 flex items-center justify-center shadow-lg group-hover:scale-105 transition-transform">
              <Activity className="w-5 h-5 text-white" />
              <span className="absolute -right-1 -bottom-1 w-2.5 h-2.5 rounded-full bg-emerald-400 ring-2 ring-[#1D4ED8] animate-pulse" />
            </div>
            <div>
              <div className="text-lg font-bold tracking-tight leading-tight">PulseFinder</div>
              <div className="text-[10px] uppercase tracking-widest text-blue-200 font-semibold">
                {badge}
              </div>
            </div>
          </Link>
        </div>

        {/* Center Graphic Illustration (clean, zero overlapping) */}
        <div className="relative z-10 my-auto flex flex-col items-center gap-5">
          {/* Top Feature Pills Row */}
          <div className="flex items-center justify-center gap-3 w-full max-w-md">
            <motion.div
              animate={{ y: [-4, 4, -4] }}
              transition={{ duration: 4.8, repeat: Infinity, ease: 'easeInOut' }}
              className="flex-1 bg-white/12 backdrop-blur-xl border border-white/20 rounded-2xl px-3.5 py-2.5 shadow-lg flex items-center gap-2.5"
            >
              <div className="w-8 h-8 rounded-xl bg-white/20 flex items-center justify-center shrink-0">
                <BedDouble className="w-4 h-4 text-sky-200" />
              </div>
              <div className="min-w-0">
                <div className="text-[11px] text-blue-100 font-medium truncate">ICU &amp; Ventilators</div>
                <div className="text-xs font-bold text-white truncate">Live Availability</div>
              </div>
            </motion.div>

            <motion.div
              animate={{ y: [4, -4, 4] }}
              transition={{ duration: 5.2, repeat: Infinity, ease: 'easeInOut' }}
              className="flex-1 bg-white/12 backdrop-blur-xl border border-white/20 rounded-2xl px-3.5 py-2.5 shadow-lg flex items-center gap-2.5"
            >
              <div className="w-8 h-8 rounded-xl bg-rose-400/25 border border-rose-300/30 flex items-center justify-center shrink-0">
                <Droplet className="w-4 h-4 text-rose-200" />
              </div>
              <div className="min-w-0">
                <div className="text-[11px] text-blue-100 font-medium truncate">Blood Bank</div>
                <div className="text-xs font-bold text-white truncate">500+ Units Tracked</div>
              </div>
            </motion.div>
          </div>

          {/* Central Hospital & ECG Illustration Card with Subtle Radar Ring */}
          <div className="relative flex items-center justify-center">
            <motion.div
              animate={{ scale: [0.96, 1.12, 0.96], opacity: [0.32, 0.08, 0.32] }}
              transition={{ duration: 4.5, repeat: Infinity, ease: 'easeInOut' }}
              className="absolute w-72 h-72 rounded-full border border-white/25 pointer-events-none"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.94 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.5 }}
              className="relative w-72 rounded-3xl bg-white text-slate-900 p-4 shadow-2xl shadow-blue-950/40 border border-white"
            >
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-xl bg-blue-600 text-white flex items-center justify-center shadow-md shadow-blue-500/30">
                    <Building2 className="w-4 h-4" />
                  </div>
                  <div>
                    <div className="text-[10px] font-bold text-blue-600 uppercase tracking-wider">
                      PulseNet AI
                    </div>
                    <div className="text-sm font-bold text-slate-900">Emergency Hub</div>
                  </div>
                </div>
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 text-[11px] font-bold border border-emerald-200">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                  24×7
                </span>
              </div>

              <div className="rounded-2xl bg-slate-900 p-3 relative overflow-hidden">
                <div className="flex items-center justify-between text-[11px] text-sky-300 font-medium mb-1">
                  <span className="flex items-center gap-1">
                    <HeartPulse className="w-3.5 h-3.5 text-rose-400 animate-pulse" />
                    Live Vitals Feed
                  </span>
                  <span className="font-mono text-emerald-400">72 BPM</span>
                </div>
                <svg viewBox="0 0 240 50" className="w-full h-10 overflow-visible">
                  <path
                    d="M0 26 L38 26 L48 26 L56 15 L64 36 L74 6 L84 44 L94 22 L102 26 L145 26 L155 15 L163 36 L173 6 L183 44 L193 22 L201 26 L240 26"
                    fill="none"
                    stroke="rgba(56, 189, 248, 0.2)"
                    strokeWidth="2"
                  />
                  <path
                    d="M0 26 L38 26 L48 26 L56 15 L64 36 L74 6 L84 44 L94 22 L102 26 L145 26 L155 15 L163 36 L173 6 L183 44 L193 22 L201 26 L240 26"
                    fill="none"
                    stroke="#38BDF8"
                    strokeWidth="2.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    className="animate-ecg"
                  />
                </svg>
              </div>

              <div className="mt-3 grid grid-cols-3 gap-2 text-center">
                <div className="rounded-xl bg-blue-50 py-1.5 px-1">
                  <div className="text-xs font-extrabold text-blue-700">15+</div>
                  <div className="text-[10px] text-slate-500 font-medium">Hospitals</div>
                </div>
                <div className="rounded-xl bg-blue-50 py-1.5 px-1">
                  <div className="text-xs font-extrabold text-blue-700">200+</div>
                  <div className="text-[10px] text-slate-500 font-medium">ICU Beds</div>
                </div>
                <div className="rounded-xl bg-emerald-50 py-1.5 px-1">
                  <div className="text-xs font-extrabold text-emerald-700">&lt;5m</div>
                  <div className="text-[10px] text-slate-500 font-medium">Response</div>
                </div>
              </div>
            </motion.div>
          </div>

          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white/12 backdrop-blur-md border border-white/20 text-xs font-semibold text-white">
            <Clock className="w-3.5 h-3.5 text-emerald-300" />
            <span>Instant Bed Hold &amp; SOS Dispatch</span>
          </div>

          {/* Motto Copy */}
          <div className="max-w-md text-center space-y-1.5">
            <h2 className="text-2xl font-bold tracking-tight leading-snug text-white">
              {mottoTitle}
            </h2>
            <p className="text-xs xl:text-sm text-blue-100/90 leading-relaxed">{mottoSubtitle}</p>
          </div>
        </div>

        {/* Footer Trust Row */}
        <div className="relative z-10 flex items-center justify-between pt-4 border-t border-white/15 text-xs text-blue-100">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-emerald-300" />
            <span>OAuth 2.0 + Encrypted Sessions</span>
          </div>
          <span className="text-blue-200/80">PulseFinder • Emergency Care</span>
        </div>
      </aside>

      {/* RIGHT 50%: Zero-scrollbar Auth Form Side */}
      <main className="relative flex flex-col justify-center items-center px-4 py-4 sm:px-8 lg:px-10 lg:py-4 lg:h-screen lg:overflow-hidden bg-gradient-to-b from-blue-50/35 via-white to-slate-50">
        <div className="absolute inset-0 bg-medical-grid opacity-40 pointer-events-none" />

        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35, ease: 'easeOut' }}
          className="relative z-10 w-full max-w-md"
        >
          {/* Compact Top Navigation */}
          <div className="flex items-center justify-between mb-2.5">
            <Link
              to="/"
              className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold text-blue-600 hover:text-blue-700 transition-colors"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Back to Home</span>
            </Link>
            <div className="lg:hidden flex items-center gap-1.5">
              <div className="w-6 h-6 rounded-lg bg-blue-600 text-white flex items-center justify-center">
                <Activity className="w-3.5 h-3.5" />
              </div>
              <span className="text-xs font-bold text-slate-900">PulseFinder</span>
            </div>
          </div>

          {children}
        </motion.div>
      </main>
    </div>
  );
}
