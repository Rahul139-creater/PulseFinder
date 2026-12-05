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
  Flame,
  Ambulance,
  Stethoscope,
  Megaphone,
  ChevronRight,
} from 'lucide-react';
import { fetchPublicMeta, fetchHospitalSuggestions } from '../services/publicApi';

const EMERGENCY_TILES = [
  { key: 'accident', labelKey: 'em_accident', icon: Ambulance },
  { key: 'heart', labelKey: 'em_heart', icon: HeartPulse },
  { key: 'stroke', labelKey: 'em_stroke', icon: Brain },
  { key: 'delivery', labelKey: 'em_delivery', icon: Baby },
  { key: 'child', labelKey: 'em_child', icon: Stethoscope },
  { key: 'burn', labelKey: 'em_burn', icon: Flame },
  { key: 'breathing', labelKey: 'em_breathing', icon: Wind },
];

export default function HomePage() {
  const { t, i18n } = useTranslation();
  const [query, setQuery] = useState('');
  const [suggestions, setSuggestions] = useState([]);
  const [showSuggest, setShowSuggest] = useState(false);
  const [announcements, setAnnouncements] = useState([]);
  const navigate = useNavigate();

  useEffect(() => {
    fetchPublicMeta()
      .then((data) => setAnnouncements(data.announcements || []))
      .catch(() => {});
  }, []);

  useEffect(() => {
    const clean = query.trim();
    if (clean.length < 2) {
      setSuggestions([]);
      return;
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

  return (
    <div className="space-y-6">
      {/* Announcement Banner */}
      {announcements.length > 0 && (
        <div className="bg-blue-50 border border-blue-200 rounded-xl p-3.5 flex items-start gap-2.5 text-sm text-slate-800">
          <Megaphone className="w-5 h-5 text-[#1D4ED8] shrink-0 mt-0.5" />
          <p>{i18n.language === 'hi' ? announcements[0].text_hi : announcements[0].text_en}</p>
        </div>
      )}

      {/* Large Red SOS Button */}
      <section className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm text-center space-y-4">
        <Link
          to="/sos"
          className="w-full min-h-16 py-4 px-6 rounded-2xl bg-[#DC2626] hover:bg-red-700 text-white font-bold text-xl flex items-center justify-center gap-3 shadow-md transition"
        >
          <AlertOctagon className="w-8 h-8 shrink-0" />
          <span>{t('sos_cta')}</span>
        </Link>
        <p className="text-sm text-slate-600">{t('sos_sub')}</p>

        {/* Quick Search Bar with Live Autocomplete */}
        <div className="relative pt-1">
          <form onSubmit={handleSearchSubmit} className="flex flex-col sm:flex-row gap-2">
            <div className="relative flex-1">
              <Search className="w-5 h-5 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={query}
                onFocus={() => suggestions.length && setShowSuggest(true)}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={t('search_placeholder')}
                className="w-full min-h-12 pl-11 pr-4 rounded-xl border border-slate-300 bg-slate-50 focus:bg-white focus:border-[#1D4ED8] outline-none text-base"
              />
            </div>
            <button
              type="submit"
              className="min-h-12 px-6 rounded-xl bg-[#1D4ED8] text-white font-semibold hover:bg-blue-800"
            >
              {t('search_btn')}
            </button>
          </form>

          {showSuggest && suggestions.length > 0 && (
            <div className="absolute left-0 right-0 mt-1 bg-white border border-slate-200 rounded-xl shadow-lg z-20 text-left overflow-hidden">
              {suggestions.map((item) => (
                <Link
                  key={item._id}
                  to={`/hospital/${item.slug}`}
                  onClick={() => setShowSuggest(false)}
                  className="px-4 py-3 flex items-center justify-between hover:bg-blue-50 border-b border-slate-100 last:border-b-0"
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
                className="w-full px-4 py-2.5 bg-slate-50 text-xs font-semibold text-[#1D4ED8] hover:bg-slate-100 text-center"
              >
                {t('see_all_matching')}: &ldquo;{query.trim()}&rdquo;
              </button>
            </div>
          )}
        </div>
      </section>

      {/* Four Primary Tiles */}
      <section>
        <h2 className="text-lg font-bold text-slate-900 mb-3">{t('quick_finder')}</h2>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <Link
            to="/search?resourceType=icu"
            className="min-h-28 bg-white border border-slate-200 hover:border-[#1D4ED8] rounded-xl p-4 flex flex-col items-center justify-center gap-2 text-center shadow-sm transition"
          >
            <div className="w-12 h-12 rounded-xl bg-blue-50 text-[#1D4ED8] flex items-center justify-center">
              <BedDouble className="w-6 h-6" />
            </div>
            <span className="font-bold text-slate-900">{t('tile_bed_icu')}</span>
          </Link>

          <Link
            to="/search?resourceType=ventilator"
            className="min-h-28 bg-white border border-slate-200 hover:border-[#1D4ED8] rounded-xl p-4 flex flex-col items-center justify-center gap-2 text-center shadow-sm transition"
          >
            <div className="w-12 h-12 rounded-xl bg-blue-50 text-[#1D4ED8] flex items-center justify-center">
              <Wind className="w-6 h-6" />
            </div>
            <span className="font-bold text-slate-900">{t('tile_ventilator')}</span>
          </Link>

          <Link
            to="/blood"
            className="min-h-28 bg-white border border-slate-200 hover:border-[#1D4ED8] rounded-xl p-4 flex flex-col items-center justify-center gap-2 text-center shadow-sm transition"
          >
            <div className="w-12 h-12 rounded-xl bg-blue-50 text-[#1D4ED8] flex items-center justify-center">
              <Droplet className="w-6 h-6" />
            </div>
            <span className="font-bold text-slate-900">{t('tile_blood')}</span>
          </Link>

          <Link
            to="/search"
            className="min-h-28 bg-white border border-slate-200 hover:border-[#1D4ED8] rounded-xl p-4 flex flex-col items-center justify-center gap-2 text-center shadow-sm transition"
          >
            <div className="w-12 h-12 rounded-xl bg-blue-50 text-[#1D4ED8] flex items-center justify-center">
              <Building2 className="w-6 h-6" />
            </div>
            <span className="font-bold text-slate-900">{t('tile_all')}</span>
          </Link>
        </div>
      </section>

      {/* Emergency Type Search */}
      <section>
        <h2 className="text-lg font-bold text-slate-900 mb-3">{t('emergency_type_title')}</h2>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
          {EMERGENCY_TILES.map(({ key, labelKey, icon: Icon }) => (
            <Link
              key={key}
              to={`/search?emergencyType=${key}`}
              className="min-h-14 bg-white border border-slate-200 hover:border-[#1D4ED8] rounded-xl p-3.5 flex items-center gap-3 shadow-sm transition"
            >
              <div className="w-10 h-10 rounded-lg bg-slate-100 text-[#1D4ED8] flex items-center justify-center shrink-0">
                <Icon className="w-5 h-5" />
              </div>
              <span className="font-semibold text-sm text-slate-800">{t(labelKey)}</span>
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
