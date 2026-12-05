import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Droplet, PhoneCall, Navigation, AlertTriangle, SearchX } from 'lucide-react';
import { useLocationContext } from '../context/LocationContext';
import { fetchBloodSearch } from '../services/publicApi';
import { FreshnessBadge } from '../components/StatusBadges';

const BLOOD_GROUPS = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'];
const COMPONENTS = [
  { key: 'whole_blood', labelKey: 'whole_blood' },
  { key: 'packed_rbc', labelKey: 'packed_rbc' },
  { key: 'plasma', labelKey: 'plasma' },
  { key: 'platelets', labelKey: 'platelets' },
];

export default function BloodSearchPage() {
  const { t, i18n } = useTranslation();
  const { location } = useLocationContext();
  const [group, setGroup] = useState('O+');
  const [component, setComponent] = useState('whole_blood');
  const [radius, setRadius] = useState('25');
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    setLoading(true);
    setError('');
    fetchBloodSearch({
      lat: location.lat ?? undefined,
      lng: location.lng ?? undefined,
      pincode: location.pincode || undefined,
      group,
      component,
      radius,
    })
      .then(setData)
      .catch((err) => setError(err.response?.data?.error || 'Failed to search blood stock'))
      .finally(() => setLoading(false));
  }, [location.lat, location.lng, location.pincode, group, component, radius]);

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-xl font-bold text-slate-900 flex items-center gap-2">
          <Droplet className="w-6 h-6 text-[#DC2626]" />
          <span>{t('blood_title')}</span>
        </h1>
        <p className="text-sm text-slate-600">{t('blood_sub')}</p>
      </div>

      {/* Filters */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm space-y-3">
        <div>
          <label className="block text-xs font-semibold text-slate-600 mb-1.5">{t('blood_group')}</label>
          <div className="flex flex-wrap gap-2">
            {BLOOD_GROUPS.map((g) => (
              <button
                key={g}
                type="button"
                onClick={() => setGroup(g)}
                className={`min-h-11 min-w-12 px-3 rounded-lg font-bold text-sm border transition ${
                  group === g
                    ? 'bg-[#1D4ED8] text-white border-[#1D4ED8]'
                    : 'bg-white text-slate-800 border-slate-300 hover:bg-slate-50'
                }`}
              >
                {g}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">{t('component')}</label>
            <select
              value={component}
              onChange={(e) => setComponent(e.target.value)}
              className="w-full min-h-11 px-3 rounded-lg border border-slate-300 bg-white text-sm font-medium"
            >
              {COMPONENTS.map((c) => (
                <option key={c.key} value={c.key}>
                  {t(c.labelKey)}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">{t('radius_label')}</label>
            <select
              value={radius}
              onChange={(e) => setRadius(e.target.value)}
              className="w-full min-h-11 px-3 rounded-lg border border-slate-300 bg-white text-sm font-medium"
            >
              <option value="5">{t('within_5')}</option>
              <option value="10">{t('within_10')}</option>
              <option value="25">{t('within_25')}</option>
              <option value="50">{t('within_50')}</option>
            </select>
          </div>
        </div>
      </div>

      {/* Results */}
      {loading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-32 bg-white border border-slate-200 rounded-xl animate-pulse" />
          ))}
        </div>
      ) : error ? (
        <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 text-[#B45309] flex items-center gap-2">
          <AlertTriangle className="w-5 h-5" />
          <span>{error}</span>
        </div>
      ) : data?.results?.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-8 text-center space-y-3">
          <SearchX className="w-10 h-10 text-slate-400 mx-auto" />
          <p className="font-semibold text-slate-800">
            {t('no_blood_found')} {radius} km ({group})
          </p>
          <div className="flex flex-wrap justify-center gap-3">
            {Number(radius) < 50 && (
              <button
                type="button"
                onClick={() => setRadius('50')}
                className="min-h-12 px-5 rounded-xl bg-[#1D4ED8] text-white font-semibold"
              >
                {t('expand_50_km')}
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
        </div>
      ) : (
        <div className="space-y-3">
          <p className="text-sm text-slate-600">
            <strong>{data.count}</strong> {t('found_blood')} (<strong>{group}</strong>)
          </p>
          {data.results.map((item) => {
            const [lng, lat] = item.location?.coordinates || [77.209, 28.6139];
            const units = item.stocks.reduce((sum, s) => sum + s.units, 0);
            const displayName =
              i18n.language === 'hi'
                ? t(`hospitals_hi.${item.slug}`, { defaultValue: item.name })
                : item.name;
            return (
              <div
                key={item._id}
                className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="px-2.5 py-0.5 rounded-full bg-emerald-50 text-[#15803D] border border-emerald-200 text-xs font-bold">
                      {units} {t('units')} ({group})
                    </span>
                    <span className="text-xs font-bold text-[#1D4ED8]">{item.distance_km} km</span>
                    <FreshnessBadge freshness={item.freshness} />
                  </div>
                  <Link
                    to={`/hospital/${item.slug}`}
                    className="block text-lg font-bold text-slate-900 hover:text-[#1D4ED8]"
                  >
                    {displayName}
                  </Link>
                  <p className="text-sm text-slate-600">{item.address}</p>
                </div>

                <div className="flex gap-2 shrink-0">
                  <a
                    href={`tel:${item.emergency_phone || item.phone}`}
                    className="min-h-12 px-4 rounded-lg bg-[#1D4ED8] text-white font-semibold text-sm flex items-center gap-1.5"
                  >
                    <PhoneCall className="w-4 h-4" />
                    <span>{t('call')}</span>
                  </a>
                  <a
                    href={`https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}`}
                    target="_blank"
                    rel="noreferrer"
                    className="min-h-12 px-4 rounded-lg border border-slate-300 bg-white text-slate-800 font-semibold text-sm flex items-center gap-1.5"
                  >
                    <Navigation className="w-4 h-4 text-[#1D4ED8]" />
                    <span>{t('directions')}</span>
                  </a>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
