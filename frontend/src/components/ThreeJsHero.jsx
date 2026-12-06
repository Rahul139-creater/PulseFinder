import { motion } from 'framer-motion';
import { Link, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
  AlertOctagon,
  Search,
  HeartPulse,
  BedDouble,
  Droplet,
  Navigation,
  ShieldCheck,
  Building2,
  Activity,
} from 'lucide-react';

export default function ThreeJsHero({ onStartSOS }) {
  const { t } = useTranslation();
  const navigate = useNavigate();

  function handleSosClick() {
    if (typeof onStartSOS === 'function') {
      onStartSOS();
    } else {
      navigate('/sos');
    }
  }

  return (
    <section className="relative -mx-4 sm:-mx-6 lg:-mx-8 -mt-4 lg:-mt-6 overflow-hidden bg-gradient-to-b from-blue-50/80 via-white to-slate-50 border-b border-blue-100/70 py-14 lg:py-20">
      {/* Subtle clinical grid + glowing ambient blue orbs */}
      <div className="absolute inset-0 bg-medical-grid opacity-75 pointer-events-none" />
      <div className="absolute -top-24 left-1/4 w-[28rem] h-[28rem] bg-blue-200/35 rounded-full blur-[120px] -translate-x-1/2 pointer-events-none" />
      <div className="absolute top-1/3 right-10 w-80 h-80 bg-sky-200/35 rounded-full blur-[100px] pointer-events-none" />
      <div className="absolute bottom-0 left-1/2 w-96 h-72 bg-indigo-100/30 rounded-full blur-[100px] pointer-events-none" />

      <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-8 items-center">
          {/* LEFT: Hero Copy & Actions */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, ease: 'easeOut' }}
            className="lg:col-span-6 space-y-6"
          >
            <div className="inline-flex items-center gap-2.5 px-3.5 py-1.5 rounded-full bg-white/90 backdrop-blur-md text-blue-700 text-xs sm:text-sm font-semibold border border-blue-200/80 shadow-sm shadow-blue-100/60">
              <span className="relative flex h-2.5 w-2.5">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-blue-500 opacity-75" />
                <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-blue-600" />
              </span>
              <span>{t('hero_badge')}</span>
            </div>

            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold text-slate-900 leading-[1.1] tracking-tight">
              {t('hero_title_1')}{' '}
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-700 via-blue-600 to-sky-500">
                {t('hero_title_2')}
              </span>
            </h1>

            <p className="text-base sm:text-lg text-slate-600 leading-relaxed max-w-xl">
              {t('hero_sub')}
            </p>

            <div className="flex flex-wrap items-center gap-3.5 pt-1">
              <button
                type="button"
                onClick={handleSosClick}
                className="group relative px-7 py-4 rounded-2xl bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800 text-white font-bold text-base sm:text-lg shadow-xl shadow-blue-600/30 transition-all hover:-translate-y-0.5 active:scale-95 flex items-center gap-2.5"
              >
                <span className="w-7 h-7 rounded-lg bg-red-500 text-white flex items-center justify-center shadow-sm">
                  <AlertOctagon className="w-4 h-4" />
                </span>
                <span>{t('hero_start_sos')}</span>
              </button>

              <Link
                to="/search"
                className="px-7 py-4 rounded-2xl border border-blue-200 bg-white/90 backdrop-blur-md text-slate-800 font-bold text-base sm:text-lg shadow-sm hover:bg-blue-50/70 hover:border-blue-300 transition-all hover:-translate-y-0.5 active:scale-95 flex items-center gap-2"
              >
                <Search className="w-5 h-5 text-blue-600" />
                <span>{t('hero_search_hospitals')}</span>
              </Link>
            </div>

            <div className="pt-2 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs sm:text-sm text-slate-600 font-medium">
              <div className="flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-emerald-500" />
                <span>{t('hero_24x7')}</span>
              </div>
              <div className="hidden sm:block w-px h-4 bg-slate-300" />
              <div className="flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-blue-600" />
                <span>{t('hero_realtime_beds')}</span>
              </div>
              <div className="hidden sm:block w-px h-4 bg-slate-300" />
              <div className="flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-sky-500" />
                <span>{t('hero_verified_blood')}</span>
              </div>
            </div>
          </motion.div>

          {/* RIGHT: Interactive Blue-White Medical Emergency Command Visual */}
          <motion.div
            initial={{ opacity: 0, scale: 0.94 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.6, delay: 0.1, ease: 'easeOut' }}
            className="lg:col-span-6 relative h-[23rem] sm:h-[26rem] flex items-center justify-center"
          >
            {/* Concentric Pulsing Radar Rings */}
            <motion.div
              animate={{ scale: [0.95, 1.15, 0.95], opacity: [0.45, 0.15, 0.45] }}
              transition={{ duration: 4.5, repeat: Infinity, ease: 'easeInOut' }}
              className="absolute w-72 h-72 sm:w-88 sm:h-88 rounded-full border border-blue-300/60 bg-blue-100/15"
            />
            <motion.div
              animate={{ scale: [1, 1.28, 1], opacity: [0.3, 0.05, 0.3] }}
              transition={{ duration: 4.5, delay: 1.2, repeat: Infinity, ease: 'easeInOut' }}
              className="absolute w-72 h-72 sm:w-88 sm:h-88 rounded-full border border-sky-300/50"
            />

            {/* Floating Card: Top Left - Blood Bank */}
            <motion.div
              animate={{ y: [-7, 7, -7] }}
              transition={{ duration: 5.2, repeat: Infinity, ease: 'easeInOut' }}
              className="hidden sm:flex absolute top-3 left-0 xl:left-2 z-20 bg-white/90 backdrop-blur-xl border border-blue-100 rounded-2xl px-4 py-3 shadow-lg shadow-blue-900/10 items-center gap-3"
            >
              <div className="w-10 h-10 rounded-xl bg-rose-50 border border-rose-100 text-rose-600 flex items-center justify-center">
                <Droplet className="w-5 h-5" />
              </div>
              <div>
                <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                  {t('hero_blood_stock')}
                </div>
                <div className="text-sm font-bold text-slate-900">{t('hero_blood_ready')}</div>
              </div>
            </motion.div>

            {/* Floating Card: Top Right - Verified Hospitals */}
            <motion.div
              animate={{ y: [6, -6, 6] }}
              transition={{ duration: 4.8, repeat: Infinity, ease: 'easeInOut' }}
              className="hidden sm:flex absolute top-6 right-0 xl:right-2 z-20 bg-white/90 backdrop-blur-xl border border-blue-100 rounded-2xl px-4 py-2.5 shadow-lg shadow-blue-900/10 items-center gap-2.5"
            >
              <div className="w-8 h-8 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center">
                <ShieldCheck className="w-4 h-4" />
              </div>
              <div>
                <div className="text-xs font-bold text-slate-900">{t('hero_15_hospitals')}</div>
                <div className="text-[11px] text-emerald-600 font-semibold">{t('hero_live_verified')}</div>
              </div>
            </motion.div>

            {/* Central Hospital Live Monitor Card */}
            <div className="relative z-10 w-full max-w-sm rounded-3xl bg-white/95 backdrop-blur-xl border border-blue-100 shadow-2xl shadow-blue-900/10 p-5 sm:p-6">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-3">
                  <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-blue-600 to-blue-700 text-white flex items-center justify-center shadow-md shadow-blue-500/30">
                    <Building2 className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="text-[11px] font-bold uppercase tracking-wider text-blue-600">
                      {t('hero_grid_label')}
                    </div>
                    <div className="text-sm font-bold text-slate-900">
                      {t('hero_telemetry')}
                    </div>
                  </div>
                </div>
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 text-[11px] font-bold border border-emerald-200">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                  {t('hero_live')}
                </span>
              </div>

              {/* Animated ECG Monitor Strip */}
              <div className="rounded-2xl bg-gradient-to-br from-[#0B2259] to-[#1E3A8A] p-3.5 text-white mb-4 shadow-inner">
                <div className="flex items-center justify-between text-[11px] text-sky-200 mb-1">
                  <span className="flex items-center gap-1.5 font-medium">
                    <HeartPulse className="w-3.5 h-3.5 text-rose-400 animate-pulse" />
                    {t('hero_pulse_monitor')}
                  </span>
                  <span className="font-mono text-emerald-300 font-semibold">{t('hero_sync_ok')}</span>
                </div>
                <svg viewBox="0 0 260 52" className="w-full h-11 overflow-visible">
                  <path
                    d="M0 28 L42 28 L52 28 L60 16 L68 38 L78 6 L88 46 L98 24 L106 28 L156 28 L166 16 L174 38 L184 6 L194 46 L204 24 L212 28 L260 28"
                    fill="none"
                    stroke="rgba(125, 211, 252, 0.22)"
                    strokeWidth="2"
                  />
                  <path
                    d="M0 28 L42 28 L52 28 L60 16 L68 38 L78 6 L88 46 L98 24 L106 28 L156 28 L166 16 L174 38 L184 6 L194 46 L204 24 L212 28 L260 28"
                    fill="none"
                    stroke="#38BDF8"
                    strokeWidth="2.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    className="animate-ecg"
                  />
                </svg>
              </div>

              {/* Resource Status Bars */}
              <div className="space-y-2.5">
                {[
                  { label: t('hero_icu_avail'), pct: 78, count: '200+', bar: 'bg-blue-600' },
                  { label: t('hero_oxy_vent'), pct: 64, count: '95+', bar: 'bg-sky-500' },
                  { label: t('hero_blood_active'), pct: 86, count: '500+', bar: 'bg-indigo-600' },
                ].map((item, idx) => (
                  <div key={item.label} className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-medium text-slate-600 flex items-center gap-1.5">
                        <Activity className="w-3.5 h-3.5 text-blue-600" />
                        {item.label}
                      </span>
                      <span className="font-bold text-slate-900">{item.count}</span>
                    </div>
                    <div className="h-2 rounded-full bg-blue-50 overflow-hidden">
                      <motion.div
                        initial={{ width: 0 }}
                        animate={{ width: `${item.pct}%` }}
                        transition={{ duration: 0.9, delay: 0.3 + idx * 0.15, ease: 'easeOut' }}
                        className={`h-full rounded-full ${item.bar}`}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Floating Card: Bottom Right - Nearest Trauma */}
            <motion.div
              animate={{ y: [-5, 6, -5] }}
              transition={{ duration: 4.5, delay: 0.8, repeat: Infinity, ease: 'easeInOut' }}
              className="hidden sm:flex absolute bottom-2 right-0 xl:right-3 z-20 bg-white/95 backdrop-blur-xl border border-blue-100 rounded-2xl px-4 py-2.5 shadow-lg shadow-blue-900/10 items-center gap-2.5"
            >
              <div className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center">
                <Navigation className="w-4 h-4" />
              </div>
              <div>
                <div className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
                  <span>{t('hero_1_4_km')}</span>
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                </div>
                <div className="text-[11px] text-slate-500">{t('hero_avg_dispatch')}</div>
              </div>
            </motion.div>

            {/* Floating Card: Bottom Left - Bed Hold */}
            <motion.div
              animate={{ y: [5, -5, 5] }}
              transition={{ duration: 5.4, delay: 0.4, repeat: Infinity, ease: 'easeInOut' }}
              className="hidden sm:flex absolute bottom-4 left-2 xl:left-4 z-20 bg-blue-600 text-white rounded-2xl px-3.5 py-2 shadow-lg shadow-blue-600/30 items-center gap-2"
            >
              <BedDouble className="w-4 h-4 text-sky-200" />
              <span className="text-xs font-bold">{t('hero_instant_hold')}</span>
            </motion.div>
          </motion.div>
        </div>
      </div>
    </section>
  );
}
