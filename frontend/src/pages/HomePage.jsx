import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
  AlertOctagon,
  BedDouble,
  Wind,
  Droplet,
  Building2,
  Search,
  HeartPulse,
  Brain,
  Baby,
  Stethoscope,
  Flame,
  Megaphone,
  ChevronRight,
  Ambulance,
  Activity,
  TrendingUp,
  Users,
  ShieldCheck,
  Mic,
  MicOff,
} from 'lucide-react';
import { useVoiceSearch } from '../hooks/useVoiceSearch';
import { useLocationContext } from '../context/LocationContext';
import { AnimatePresence, motion } from 'framer-motion';
import { cn } from '@/lib/utils';
import { fetchPublicMeta, fetchHospitalSuggestions } from '../services/publicApi';
import ThreeJsHero from '../components/ThreeJsHero';

const EMERGENCY_TILES = [
  { key: 'accident', labelKey: 'em_accident', icon: Ambulance, color: 'bg-red-50 text-red-600 border-red-100 hover:border-red-300' },
  { key: 'heart', labelKey: 'em_heart', icon: HeartPulse, color: 'bg-rose-50 text-rose-600 border-rose-100 hover:border-rose-300' },
  { key: 'stroke', labelKey: 'em_stroke', icon: Brain, color: 'bg-purple-50 text-purple-600 border-purple-100 hover:border-purple-300' },
  { key: 'delivery', labelKey: 'em_delivery', icon: Baby, color: 'bg-pink-50 text-pink-600 border-pink-100 hover:border-pink-300' },
  { key: 'child', labelKey: 'em_child', icon: Stethoscope, color: 'bg-indigo-50 text-indigo-600 border-indigo-100 hover:border-indigo-300' },
  { key: 'burn', labelKey: 'em_burn', icon: Flame, color: 'bg-orange-50 text-orange-600 border-orange-100 hover:border-orange-300' },
  { key: 'breathing', labelKey: 'em_breathing', icon: Wind, color: 'bg-blue-50 text-blue-600 border-blue-100 hover:border-blue-300' },
];

export default function HomePage() {
  const { t, i18n } = useTranslation();
  const [query, setQuery] = useState('');
  const [suggestions, setSuggestions] = useState([]);
  const [showSuggest, setShowSuggest] = useState(false);
  const [announcements, setAnnouncements] = useState([]);
  const navigate = useNavigate();
  const { setPincodeLocation } = useLocationContext();
  const { listening, startListening } = useVoiceSearch((text) => {
    const digitsOnly = text.replace(/\s+/g, '');
    const pinMatch = digitsOnly.match(/\b(\d{6})\b/);
    if (pinMatch) {
      setPincodeLocation(pinMatch[1]);
      navigate('/search');
      return;
    }
    setQuery(text);
    navigate(`/search?q=${encodeURIComponent(text)}`);
  });

  useEffect(() => {
    fetchPublicMeta()
      .then((data) => setAnnouncements(data.announcements || []))
      .catch(() => {});
  }, []);

  useEffect(() => {
    const clean = query.trim();
    if (clean.length < 2) {
      setSuggestions([]);
      return undefined;
    }
    const timer = setTimeout(() => {
      fetchHospitalSuggestions(clean)
        .then((items) => {
          setSuggestions(items);
          setShowSuggest(true);
        })
        .catch(() => setSuggestions([]));
    }, 220);
    return () => clearTimeout(timer);
  }, [query]);

  function handleSearchSubmit(e) {
    e.preventDefault();
    setShowSuggest(false);
    navigate(`/search?q=${encodeURIComponent(query.trim())}`);
  }

  const statCards = [
    { label: t('hospitals_available'), value: '12+', icon: Activity, accent: 'from-blue-600 to-blue-400', iconBg: 'bg-blue-50 text-blue-600 border-blue-100' },
    { label: t('blood_units_available'), value: '500+', icon: Droplet, accent: 'from-rose-500 to-red-400', iconBg: 'bg-red-50 text-red-600 border-red-100' },
    { label: t('icu_beds_available'), value: '200+', icon: BedDouble, accent: 'from-indigo-600 to-sky-500', iconBg: 'bg-indigo-50 text-indigo-600 border-indigo-100' },
    { label: t('response_time'), value: '< 5 min', icon: TrendingUp, accent: 'from-emerald-500 to-teal-400', iconBg: 'bg-emerald-50 text-emerald-600 border-emerald-100' },
  ];

  return (
    <div className="space-y-8 pb-8">
      {/* Hero Section */}
      <ThreeJsHero onStartSOS={() => navigate('/sos')} />

      {/* Announcement Banner */}
      {announcements.length > 0 && (
        <div className="max-w-7xl mx-auto">
          <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-blue-50/90 border border-blue-200 rounded-2xl p-4 flex items-start gap-3 text-sm text-slate-800 shadow-sm"
          >
            <div className="w-8 h-8 rounded-xl bg-blue-600 text-white flex items-center justify-center shrink-0">
              <Megaphone className="w-4 h-4" />
            </div>
            <p className="pt-1 font-medium">
              {i18n.language === 'hi' ? announcements[0].text_hi : announcements[0].text_en}
            </p>
          </motion.div>
        </div>
      )}

      {/* Live Stats Row */}
      <section className="max-w-7xl mx-auto">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {statCards.map((stat, i) => (
            <motion.div
              key={stat.label}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ delay: i * 0.08, duration: 0.4 }}
              whileHover={{ y: -4 }}
              className="relative overflow-hidden bg-white border border-blue-100/80 rounded-2xl p-5 shadow-sm hover:shadow-lg hover:shadow-blue-900/5 transition-all"
            >
              <div className={`absolute top-0 inset-x-0 h-1 bg-gradient-to-r ${stat.accent}`} />
              <div className={cn('w-11 h-11 rounded-xl border flex items-center justify-center mb-3.5', stat.iconBg)}>
                <stat.icon className="w-5 h-5" />
              </div>
              <div className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
                {stat.value}
              </div>
              <div className="text-xs sm:text-sm text-slate-500 font-medium mt-0.5">{stat.label}</div>
            </motion.div>
          ))}
        </div>
      </section>

      {/* Emergency SOS Banner */}
      <motion.section
        initial={{ opacity: 0, y: 20 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.2 }}
        className="max-w-7xl mx-auto"
      >
        <div className="relative overflow-hidden bg-white border border-blue-100 rounded-3xl p-6 lg:p-8 shadow-md shadow-blue-900/5">
          <div className="absolute top-0 right-0 w-72 h-72 bg-red-100/50 rounded-full blur-[90px] -translate-y-1/3 translate-x-1/4 pointer-events-none" />
          <div className="absolute bottom-0 left-0 w-64 h-64 bg-blue-100/40 rounded-full blur-[90px] translate-y-1/3 -translate-x-1/4 pointer-events-none" />

          <div className="relative z-10 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
            <div className="space-y-2.5 max-w-2xl">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-red-50 text-red-600 text-xs font-bold uppercase tracking-wider border border-red-200">
                <span className="w-2 h-2 rounded-full bg-red-500 animate-ping" />
                <span>{t('one_tap_dispatch')}</span>
              </div>
              <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 leading-snug">
                {t('sos_sub')}
              </h2>
              <p className="text-sm text-slate-500 font-medium">
                {t('no_login_required')} • {t('top_3_hospitals')}
              </p>
            </div>

            <Link
              to="/sos"
              className="shrink-0 min-h-14 py-4 px-8 rounded-2xl bg-gradient-to-r from-[#DC2626] to-red-600 hover:from-red-700 hover:to-red-800 text-white font-bold text-lg flex items-center justify-center gap-3 shadow-xl shadow-red-500/25 transition-all hover:-translate-y-0.5 active:scale-95"
            >
              <AlertOctagon className="w-6 h-6" />
              <span>{t('sos_cta')}</span>
            </Link>
          </div>
        </div>
      </motion.section>

      {/* Quick Search Bar with Live Autocomplete */}
      <motion.section
        initial={{ opacity: 0, y: 20 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.2 }}
        className="max-w-7xl mx-auto"
      >
        <div className="relative overflow-hidden bg-white border border-blue-100 rounded-3xl p-6 lg:p-8 shadow-sm">
          <div className="flex items-center gap-3 mb-5">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-blue-600 to-blue-700 text-white flex items-center justify-center shadow-md shadow-blue-500/25">
              <Search className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-xl font-bold text-slate-900">{t('quick_search')}</h3>
              <p className="text-xs text-slate-500">
                {t('quick_search_sub')}
              </p>
            </div>
          </div>

          <form onSubmit={handleSearchSubmit} className="relative">
            <div className="flex flex-col sm:flex-row gap-2.5 p-2 rounded-2xl border border-blue-100 bg-slate-50/80 focus-within:bg-white focus-within:border-blue-400 focus-within:ring-4 focus-within:ring-blue-500/10 transition-all">
              <div className="relative flex-1">
                <Search className="w-5 h-5 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={query}
                  onFocus={() => suggestions.length && setShowSuggest(true)}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder={t('search_placeholder')}
                  className="w-full min-h-12 pl-11 pr-4 rounded-xl bg-transparent outline-none text-base text-slate-900 placeholder:text-slate-400"
                />
              </div>
              <button
                type="button"
                onClick={startListening}
                title={t('voice_search_title')}
                className={`min-h-12 px-4 rounded-xl border font-semibold flex items-center justify-center gap-1.5 transition ${
                  listening
                    ? 'bg-red-50 border-[#DC2626] text-[#DC2626]'
                    : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                }`}
              >
                {listening ? <MicOff className="w-5 h-5" /> : <Mic className="w-5 h-5 text-[#1D4ED8]" />}
                <span className="hidden sm:inline text-sm">{listening ? t('listening') : t('voice')}</span>
              </button>
              <button
                type="submit"
                className="min-h-12 px-8 rounded-xl bg-gradient-to-r from-blue-600 to-blue-700 text-white font-semibold hover:from-blue-700 hover:to-blue-800 shadow-md shadow-blue-500/25 transition-all active:scale-95"
              >
                {t('search_btn')}
              </button>
            </div>

            <AnimatePresence>
              {showSuggest && suggestions.length > 0 && (
                <motion.div
                  initial={{ opacity: 0, y: -8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  className="absolute left-0 right-0 mt-2 bg-white border border-blue-100 rounded-2xl shadow-xl z-20 text-left overflow-hidden"
                >
                  {suggestions.map((item) => (
                    <Link
                      key={item._id}
                      to={`/hospital/${item.slug}`}
                      onClick={() => setShowSuggest(false)}
                      className="px-4 py-3 flex items-center justify-between hover:bg-blue-50/70 border-b border-slate-100 last:border-b-0 transition-colors"
                    >
                      <div>
                        <div className="font-semibold text-slate-900 text-sm">
                          {i18n.language === 'hi'
                            ? t(`hospitals_hi.${item.slug}`, { defaultValue: item.name })
                            : item.name}
                        </div>
                        <div className="text-xs text-slate-500">
                          {item.address} ({item.pincode})
                        </div>
                      </div>
                      <ChevronRight className="w-4 h-4 text-slate-400 shrink-0" />
                    </Link>
                  ))}
                  <button
                    type="button"
                    onClick={handleSearchSubmit}
                    className="w-full px-4 py-2.5 bg-blue-50/60 text-xs font-semibold text-blue-600 hover:bg-blue-100/60 text-center border-t border-blue-100"
                  >
                    {t('see_all_matching')}: &ldquo;{query.trim()}&rdquo;
                  </button>
                </motion.div>
              )}
            </AnimatePresence>
          </form>
        </div>
      </motion.section>

      {/* Four Primary Tiles */}
      <motion.section
        initial={{ opacity: 0, y: 20 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.2 }}
        className="max-w-7xl mx-auto"
      >
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-blue-600 text-white flex items-center justify-center shadow-sm">
              <Activity className="w-4 h-4" />
            </div>
            <h2 className="text-xl font-bold text-slate-900">{t('quick_finder')}</h2>
          </div>
          <Link
            to="/search"
            className="text-sm font-semibold text-blue-600 hover:text-blue-700 flex items-center gap-1 transition-colors"
          >
            {t('view_all')} <ChevronRight className="w-4 h-4" />
          </Link>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            { to: '/search?resourceType=icu', label: t('tile_bed_icu'), icon: BedDouble, color: 'bg-blue-50 text-blue-600 border-blue-100' },
            { to: '/search?resourceType=ventilator', label: t('tile_ventilator'), icon: Wind, color: 'bg-sky-50 text-sky-600 border-sky-100' },
            { to: '/blood', label: t('tile_blood'), icon: Droplet, color: 'bg-rose-50 text-rose-600 border-rose-100' },
            { to: '/search', label: t('tile_all'), icon: Building2, color: 'bg-indigo-50 text-indigo-600 border-indigo-100' },
          ].map((tile) => (
            <motion.div key={tile.label} whileHover={{ y: -4 }} transition={{ duration: 0.2 }}>
              <Link
                to={tile.to}
                className="h-full bg-white border border-blue-100/80 hover:border-blue-300 rounded-2xl p-5 flex flex-col items-center justify-center gap-3 text-center shadow-sm hover:shadow-lg hover:shadow-blue-900/5 transition-all group"
              >
                <div className={cn('w-12 h-12 rounded-2xl border flex items-center justify-center transition-transform group-hover:scale-110', tile.color)}>
                  <tile.icon className="w-6 h-6" />
                </div>
                <span className="font-bold text-slate-900 text-sm group-hover:text-blue-600 transition-colors leading-tight">
                  {tile.label}
                </span>
              </Link>
            </motion.div>
          ))}
        </div>
      </motion.section>

      {/* Emergency Type Search */}
      <motion.section
        initial={{ opacity: 0, y: 20 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.2 }}
        className="max-w-7xl mx-auto"
      >
        <h2 className="text-xl font-bold text-slate-900 mb-5">{t('emergency_type_title')}</h2>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3.5">
          {EMERGENCY_TILES.map(({ key, labelKey, icon: Icon, color }) => (
            <motion.div key={key} whileHover={{ y: -3 }} transition={{ duration: 0.2 }}>
              <Link
                to={`/search?emergencyType=${key}`}
                className={cn(
                  'min-h-16 bg-white border rounded-2xl p-4 flex items-center gap-3.5 shadow-sm hover:shadow-md transition-all group',
                  color
                )}
              >
                <div className={cn(color, 'w-11 h-11 rounded-xl border flex items-center justify-center shrink-0 transition-transform group-hover:scale-105')}>
                  <Icon className="w-5 h-5" />
                </div>
                <span className="font-semibold text-sm text-slate-800 group-hover:text-slate-900 transition-colors">
                  {t(labelKey)}
                </span>
              </Link>
            </motion.div>
          ))}
        </div>
      </motion.section>

      {/* Blue-White Trust Banner with Subtle Faded Bubble Particles */}
      <motion.section
        initial={{ opacity: 0, y: 20 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.2 }}
        className="max-w-7xl mx-auto"
      >
        <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#0B2259] via-[#1D4ED8] to-[#2563EB] p-8 sm:p-10 text-center text-white shadow-xl shadow-blue-900/15">
          <div className="absolute inset-0 bg-medical-grid-dark opacity-60 pointer-events-none" />

          <div className="relative z-10 space-y-6">
            <h3 className="text-2xl sm:text-3xl font-bold tracking-tight">{t('trusted_by')}</h3>
            <div className="flex flex-wrap justify-center gap-4 sm:gap-6">
              {[
                { icon: ShieldCheck, label: t('govt_approved') },
                { icon: Users, label: t('hospitals_verified') },
                { icon: TrendingUp, label: t('real_time_updates') },
              ].map((item) => (
                <div
                  key={item.label}
                  className="flex items-center gap-2.5 px-5 py-3 rounded-2xl bg-white/12 backdrop-blur-md border border-white/20 text-sm font-semibold text-white shadow-sm"
                >
                  <item.icon className="w-5 h-5 text-sky-200" />
                  <span>{item.label}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </motion.section>
    </div>
  );
}
