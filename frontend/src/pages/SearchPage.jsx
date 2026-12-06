import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { List, Map as MapIcon, PhoneCall, AlertTriangle, SearchX, Search, Mic, MicOff } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { useLocationContext } from '../context/LocationContext';
import { useSocket } from '../context/SocketContext';
import { useVoiceSearch } from '../hooks/useVoiceSearch';
import { fetchNearbyHospitals, fetchPublicMeta } from '../services/publicApi';
import HospitalCard from '../components/HospitalCard';
import HospitalMap from '../components/HospitalMap';

const VIEW_VARIANTS = {
  hidden: { opacity: 0, y: 10 },
  visible: { opacity: 1, y: 0 },
};

export default function SearchPage() {
  const { t } = useTranslation();
  const { location, setPincodeLocation } = useLocationContext();
  const socket = useSocket();
  const [searchParams, setSearchParams] = useSearchParams();
  const { listening, startListening } = useVoiceSearch((text) => {
    const digitsOnly = text.replace(/\s+/g, '');
    const pinMatch = digitsOnly.match(/\b(\d{6})\b/);
    if (pinMatch) {
      setPincodeLocation(pinMatch[1]);
      return;
    }
    updateFilter('q', text);
  });
  const [viewMode, setViewMode] = useState('list');
  const [schemes, setSchemes] = useState([]);
  const [data, setData] = useState(null);
  const [offlineMode, setOfflineMode] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const filters = {
    radius: searchParams.get('radius') || (location.mode === 'pincode' ? '25' : '10'),
    resourceType: searchParams.get('resourceType') || '',
    emergencyType: searchParams.get('emergencyType') || '',
    type: searchParams.get('type') || '',
    scheme: searchParams.get('scheme') || '',
    openNow: searchParams.get('openNow') || '',
    is24x7: searchParams.get('is24x7') || '',
    q: searchParams.get('q') || '',
  };

  function updateFilter(key, value) {
    const next = new URLSearchParams(searchParams);
    if (value) next.set(key, value);
    else next.delete(key);
    setSearchParams(next);
  }

  useEffect(() => {
    fetchPublicMeta()
      .then((m) => setSchemes(m.schemes || []))
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (!socket) return;
    function onResourceUpdated(payload) {
      setData((prev) => {
        if (!prev?.hospitals) return prev;
        return {
          ...prev,
          hospitals: prev.hospitals.map((h) => {
            if (String(h._id) !== String(payload.hospitalId)) return h;
            const nextResources = { ...h.resources };
            if (payload.type) {
              nextResources[payload.type] = {
                total: payload.total,
                available: payload.available,
                updated_at: payload.updated_at,
              };
            }
            return {
              ...h,
              resources: nextResources,
              freshness: payload.freshness || h.freshness,
            };
          }),
        };
      });
    }
    socket.on('resource:updated', onResourceUpdated);
    return () => socket.off('resource:updated', onResourceUpdated);
  }, [socket]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    fetchNearbyHospitals({
      lat: location.lat ?? undefined,
      lng: location.lng ?? undefined,
      pincode: location.pincode || undefined,
      ...filters,
    })
      .then((res) => {
        if (active) {
          setData(res);
          setOfflineMode(false);
          try {
            localStorage.setItem('pf_last_search', JSON.stringify(res));
          } catch {
            // ignore storage quota
          }
        }
      })
      .catch((err) => {
        if (active) {
          try {
            const cached = localStorage.getItem('pf_last_search');
            if (cached) {
              setData(JSON.parse(cached));
              setOfflineMode(true);
              return;
            }
          } catch {
            // ignore parse error
          }
          setError(err.response?.data?.error || 'Failed to search hospitals');
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [
    location.lat,
    location.lng,
    location.pincode,
    filters.radius,
    filters.resourceType,
    filters.emergencyType,
    filters.type,
    filters.scheme,
    filters.openNow,
    filters.is24x7,
    filters.q,
  ]);

  return (
    <div className="space-y-4">
      <motion.div
        initial="hidden"
        animate="visible"
        className="flex flex-wrap items-center justify-between gap-3"
      >
        <div>
          <h1 className="text-xl font-bold text-slate-900">{t('find_nearby_title')}</h1>
          <p className="text-sm text-slate-600">{t('find_nearby_sub')}</p>
        </div>

        <div className="flex lg:hidden rounded-xl border border-slate-300 bg-white overflow-hidden">
          <button
            type="button"
            onClick={() => setViewMode('list')}
            className={`min-h-11 px-4 text-sm font-semibold flex items-center gap-1.5 ${
              viewMode === 'list' ? 'bg-blue-50 text-blue-600' : 'text-slate-700 hover:bg-slate-100'
            }`}
          >
            <List className="w-4 h-4" />
            <span>{t('list')}</span>
          </button>
          <button
            type="button"
            onClick={() => setViewMode('map')}
            className={`min-h-11 px-4 text-sm font-semibold flex items-center gap-1.5 ${
              viewMode === 'map' ? 'bg-blue-50 text-blue-600' : 'text-slate-700 hover:bg-slate-100'
            }`}
          >
            <MapIcon className="w-4 h-4" />
            <span>{t('map')}</span>
          </button>
        </div>
      </motion.div>

      {/* Filters */}
      <motion.div
        initial="hidden"
        animate="visible"
        className="bg-white border border-slate-200 rounded-xl p-3.5 shadow-sm space-y-2.5"
      >
        <div className="flex items-center gap-2">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={filters.q}
              onChange={(e) => updateFilter('q', e.target.value)}
              placeholder={t('search_placeholder')}
              className="w-full min-h-11 pl-9 pr-3 rounded-lg border border-slate-300 bg-slate-50 focus:bg-white focus:border-blue-500 outline-none text-sm transition-all"
            />
          </div>
          <button
            type="button"
            onClick={startListening}
            title={t('voice_search_title')}
            className={`min-h-11 px-3 rounded-lg border text-xs font-semibold flex items-center gap-1 ${
              listening ? 'bg-red-50 border-[#DC2626] text-[#DC2626]' : 'bg-white border-slate-300 text-slate-700'
            }`}
          >
            {listening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4 text-[#1D4ED8]" />}
            <span>{listening ? t('listening') : t('voice')}</span>
          </button>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
          <select
            aria-label="Radius"
            value={filters.radius}
            onChange={(e) => updateFilter('radius', e.target.value)}
            className="min-h-11 px-3 rounded-lg border border-slate-300 bg-white text-sm font-medium transition-colors"
          >
            <option value="2">{t('within_2')}</option>
            <option value="5">{t('within_5')}</option>
            <option value="10">{t('within_10')}</option>
            <option value="25">{t('within_25')}</option>
          </select>

          <select
            aria-label="Resource Type"
            value={filters.resourceType}
            onChange={(e) => updateFilter('resourceType', e.target.value)}
            className="min-h-11 px-3 rounded-lg border border-slate-300 bg-white text-sm font-medium transition-colors"
          >
            <option value="">{t('all_resources')}</option>
            <option value="icu">{t('icu_bed')}</option>
            <option value="ventilator">{t('ventilator_opt')}</option>
            <option value="oxygen">{t('oxygen_bed')}</option>
            <option value="general">{t('general_bed')}</option>
            <option value="nicu">{t('nicu_bed')}</option>
            <option value="emergency">{t('emergency_bed')}</option>
          </select>

          <select
            aria-label="Emergency Type"
            value={filters.emergencyType}
            onChange={(e) => updateFilter('emergencyType', e.target.value)}
            className="min-h-11 px-3 rounded-lg border border-slate-300 bg-white text-sm font-medium transition-colors"
          >
            <option value="">{t('all_emergencies')}</option>
            <option value="accident">{t('em_short_accident')}</option>
            <option value="heart">{t('em_short_heart')}</option>
            <option value="stroke">{t('em_short_stroke')}</option>
            <option value="delivery">{t('em_short_delivery')}</option>
            <option value="child">{t('em_short_child')}</option>
            <option value="burn">{t('em_short_burn')}</option>
            <option value="breathing">{t('em_short_breathing')}</option>
          </select>

          <select
            aria-label="Hospital Type"
            value={filters.type}
            onChange={(e) => updateFilter('type', e.target.value)}
            className="min-h-11 px-3 rounded-lg border border-slate-300 bg-white text-sm font-medium transition-colors"
          >
            <option value="">{t('govt_and_private')}</option>
            <option value="government">{t('type_government')}</option>
            <option value="private">{t('type_private')}</option>
            <option value="trust">{t('type_trust')}</option>
          </select>

          <select
            aria-label="Scheme"
            value={filters.scheme}
            onChange={(e) => updateFilter('scheme', e.target.value)}
            className="min-h-11 px-3 rounded-lg border border-slate-300 bg-white text-sm font-medium transition-colors"
          >
            <option value="">{t('any_scheme')}</option>
            {schemes.map((s) => (
              <option key={s._id} value={s.name}>
                {s.name}
              </option>
            ))}
          </select>

          <div className="flex items-center gap-3 px-2">
            <label className="flex items-center gap-1.5 text-sm font-medium cursor-pointer">
              <input
                type="checkbox"
                checked={filters.openNow === 'true'}
                onChange={(e) => updateFilter('openNow', e.target.checked ? 'true' : '')}
                className="w-4 h-4 accent-blue-600"
              />
              <span>{t('open_label')}</span>
            </label>
            <label className="flex items-center gap-1.5 text-sm font-medium cursor-pointer">
              <input
                type="checkbox"
                checked={filters.is24x7 === 'true'}
                onChange={(e) => updateFilter('is24x7', e.target.checked ? 'true' : '')}
                className="w-4 h-4 accent-blue-600"
              />
              <span>24x7</span>
            </label>
          </div>
        </div>
      </motion.div>

      {offlineMode && (
        <div className="bg-amber-50 border border-amber-200 rounded-xl p-3 text-xs font-semibold text-[#B45309] flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 shrink-0" />
          <span>{t('offline_banner')}</span>
        </div>
      )}

      {loading ? (
        <AnimatePresence>
          <motion.div
            key="loading"
            initial="hidden"
            animate="visible"
            exit="hidden"
            className="grid grid-cols-1 lg:grid-cols-12 gap-4"
          >
            <div className="lg:col-span-6 space-y-3">
              {[1, 2, 3].map((i) => (
                <div key={i} className="h-44 bg-white border border-slate-200 rounded-xl animate-pulse" />
              ))}
            </div>
            <div className="hidden lg:block lg:col-span-6 h-[500px] bg-slate-200 rounded-xl animate-pulse" />
          </motion.div>
        </AnimatePresence>
      ) : error ? (
        <motion.div
          initial="hidden"
          animate="visible"
          className="bg-amber-50 border border-amber-200 rounded-xl p-4 text-[#B45309] flex items-center gap-2"
        >
          <AlertTriangle className="w-5 h-5" />
          <span>{error}</span>
        </motion.div>
      ) : data?.hospitals?.length === 0 ? (
        <motion.div
          initial="hidden"
          animate="visible"
          className="bg-white border border-slate-200 rounded-xl p-8 text-center space-y-4"
        >
          <SearchX className="w-10 h-10 text-slate-400 mx-auto" />
          <div>
            <h2 className="text-lg font-bold text-slate-900">
              {t('no_hospitals_title')} {filters.radius} km
            </h2>
            <p className="text-sm text-slate-600 mt-1">{t('no_hospitals_sub')}</p>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-3">
            {Number(filters.radius) < 25 && (
              <button
                type="button"
                onClick={() => updateFilter('radius', '25')}
                className="min-h-12 px-5 rounded-xl bg-blue-600 text-white font-semibold shadow-lg shadow-blue-500/30 hover:bg-blue-700 transition-all"
              >
                {t('try_25_km')}
              </button>
            )}
            <a
              href="tel:108"
              className="min-h-12 px-5 rounded-xl bg-[#DC2626] text-white font-bold flex items-center gap-2"
            >
              <PhoneCall className="w-5 h-5" />
              <span>{t('call_108')}</span>
            </a>
          </div>
        </motion.div>
      ) : (
        <AnimatePresence>
          <motion.div
            key="results"
            initial="hidden"
            animate="visible"
            exit="hidden"
            className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start"
          >
            <div
              className={`lg:col-span-6 space-y-3 ${viewMode === 'map' ? 'hidden lg:block' : ''}`}
            >
              <p className="text-sm text-slate-600 font-medium">
                {t('found_count_prefix')} <strong>{data.count}</strong> {t('found_count_suffix')} {data.radius} km
              </p>
              {data.hospitals.map((h) => (
                <HospitalCard
                  key={h._id}
                  hospital={h}
                  highlightResource={filters.resourceType}
                />
              ))}
            </div>

            <div
              className={`lg:col-span-6 lg:sticky lg:top-36 ${
                viewMode === 'list' ? 'hidden lg:block' : ''
              }`}
            >
              <HospitalMap center={data.center} hospitals={data.hospitals} />
            </div>
          </motion.div>
        </AnimatePresence>
      )}
    </div>
  );
}
