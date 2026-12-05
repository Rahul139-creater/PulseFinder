import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { PhoneCall, Navigation, ArrowLeft, AlertTriangle, Stethoscope, Droplet } from 'lucide-react';
import { fetchHospitalDetail } from '../services/publicApi';
import { useSocket } from '../context/SocketContext';
import { FreshnessBadge, OpenStatusBadge, TrustBadge } from '../components/StatusBadges';

const RESOURCE_LABEL_KEYS = {
  general: 'general_beds',
  icu: 'icu_beds',
  nicu: 'nicu_beds',
  emergency: 'emergency_beds',
  ventilator: 'ventilators',
  oxygen: 'oxygen_beds',
};

export default function HospitalDetailPage() {
  const { t, i18n } = useTranslation();
  const { slug } = useParams();
  const socket = useSocket();
  const [hospital, setHospital] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    setLoading(true);
    setError('');
    fetchHospitalDetail(slug)
      .then(setHospital)
      .catch((err) => setError(err.response?.data?.error || 'Hospital not found'))
      .finally(() => setLoading(false));
  }, [slug]);

  useEffect(() => {
    if (!socket) return;
    function onResourceUpdated(payload) {
      setHospital((prev) => {
        if (!prev || String(prev._id) !== String(payload.hospitalId)) return prev;
        const nextResources = { ...prev.resources };
        if (payload.type) {
          nextResources[payload.type] = {
            total: payload.total,
            available: payload.available,
            updated_at: payload.updated_at,
          };
        }
        return {
          ...prev,
          resources: nextResources,
          freshness: payload.freshness || prev.freshness,
        };
      });
    }
    socket.on('resource:updated', onResourceUpdated);
    return () => socket.off('resource:updated', onResourceUpdated);
  }, [socket]);

  if (loading) {
    return <div className="h-64 bg-white border border-slate-200 rounded-xl animate-pulse" />;
  }

  if (error || !hospital) {
    return (
      <div className="bg-amber-50 border border-amber-200 rounded-xl p-6 text-center space-y-3">
        <AlertTriangle className="w-8 h-8 text-[#B45309] mx-auto" />
        <p className="font-semibold text-slate-900">{error || 'Hospital not found'}</p>
        <Link to="/search" className="inline-block text-[#1D4ED8] font-semibold underline">
          {t('back_to_search')}
        </Link>
      </div>
    );
  }

  const [lng, lat] = hospital.location?.coordinates || [77.209, 28.6139];
  const directionsUrl = `https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}`;
  const displayName =
    i18n.language === 'hi'
      ? t(`hospitals_hi.${hospital.slug}`, { defaultValue: hospital.name })
      : hospital.name;

  return (
    <div className="space-y-5">
      <Link
        to="/search"
        className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#1D4ED8] hover:underline"
      >
        <ArrowLeft className="w-4 h-4" />
        <span>{t('back_to_search')}</span>
      </Link>

      {/* Header Card */}
      <section className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <span className="text-xs font-semibold uppercase tracking-wide px-2 py-0.5 rounded bg-slate-100 text-slate-700">
              {t(`type_${hospital.type}`, { defaultValue: hospital.type })}
            </span>
            <h1 className="text-2xl font-bold text-slate-900 mt-1">{displayName}</h1>
            <p className="text-sm text-slate-600 mt-1">
              {hospital.address} — {hospital.pincode}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <OpenStatusBadge isOpen={hospital.is_open_now} is24x7={hospital.is_24x7} />
            <FreshnessBadge freshness={hospital.freshness} />
            <TrustBadge score={hospital.trust_score} />
          </div>
        </div>

        <div className="bg-amber-50 border border-amber-200 rounded-lg px-3.5 py-2 text-sm text-[#B45309] font-medium">
          {t('disclaimer')}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <a
            href={`tel:${hospital.emergency_phone || hospital.phone}`}
            className="min-h-12 px-4 rounded-xl bg-[#1D4ED8] text-white font-bold flex items-center justify-center gap-2 hover:bg-blue-800"
          >
            <PhoneCall className="w-5 h-5" />
            <span>{t('call_emergency')} ({hospital.emergency_phone || hospital.phone})</span>
          </a>
          <a
            href={directionsUrl}
            target="_blank"
            rel="noreferrer"
            className="min-h-12 px-4 rounded-xl border border-slate-300 bg-white text-slate-800 font-bold flex items-center justify-center gap-2 hover:bg-slate-50"
          >
            <Navigation className="w-5 h-5 text-[#1D4ED8]" />
            <span>{t('open_maps')}</span>
          </a>
        </div>
      </section>

      {/* Live Resources */}
      <section className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm">
        <h2 className="text-lg font-bold text-slate-900 mb-3">{t('bed_status_title')}</h2>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
          {Object.entries(RESOURCE_LABEL_KEYS).map(([key, labelKey]) => {
            const r = hospital.resources?.[key] || { available: 0, total: 0 };
            return (
              <div key={key} className="border border-slate-200 rounded-xl p-3 bg-slate-50">
                <div className="text-xs font-semibold text-slate-600">{t(labelKey)}</div>
                <div className="mt-1 flex items-baseline gap-1.5">
                  <span
                    className={`text-2xl font-bold ${
                      r.available > 0 ? 'text-[#15803D]' : 'text-slate-500'
                    }`}
                  >
                    {r.available}
                  </span>
                  <span className="text-xs text-slate-500">/ {r.total} {t('total')}</span>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Departments & Schemes */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <section className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm space-y-3">
          <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
            <Stethoscope className="w-5 h-5 text-[#1D4ED8]" />
            <span>{t('departments_title')}</span>
          </h2>
          {hospital.departments?.length ? (
            <ul className="space-y-2.5">
              {hospital.departments.map((d) => (
                <li key={d._id} className="border border-slate-200 rounded-xl p-3">
                  <div className="font-semibold text-slate-900">{d.name}</div>
                  {d.doctor_on_duty && (
                    <div className="text-sm text-slate-600">{t('on_duty')}: {d.doctor_on_duty}</div>
                  )}
                  <div className="flex flex-wrap gap-1.5 mt-1.5">
                    {d.emergency_types?.map((et) => (
                      <span
                        key={et}
                        className="text-xs px-2 py-0.5 rounded bg-blue-50 text-[#1D4ED8] font-medium"
                      >
                        {t(`em_short_${et}`, { defaultValue: et })}
                      </span>
                    ))}
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-slate-500">{t('no_departments')}</p>
          )}
        </section>

        <section className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm space-y-4">
          <div>
            <h2 className="text-lg font-bold text-slate-900 mb-2">{t('schemes_title')}</h2>
            <div className="flex flex-wrap gap-2">
              {hospital.schemes?.length ? (
                hospital.schemes.map((s) => (
                  <span
                    key={s}
                    className="px-3 py-1 rounded-full bg-emerald-50 text-[#15803D] border border-emerald-200 text-xs font-semibold"
                  >
                    {s}
                  </span>
                ))
              ) : (
                <span className="text-sm text-slate-500">{t('contact_billing')}</span>
              )}
            </div>
          </div>

          <div>
            <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2 mb-2">
              <Droplet className="w-5 h-5 text-[#DC2626]" />
              <span>{t('blood_stock_title')}</span>
            </h2>
            <div className="grid grid-cols-4 gap-2">
              {(hospital.blood_stock || [])
                .filter((b) => b.component === 'whole_blood')
                .map((b) => (
                  <div
                    key={`${b.group}-${b.component}`}
                    className="border border-slate-200 rounded-lg p-2 text-center bg-slate-50"
                  >
                    <div className="text-xs font-bold text-slate-800">{b.group}</div>
                    <div
                      className={`text-sm font-bold ${
                        b.units > 0 ? 'text-[#15803D]' : 'text-slate-400'
                      }`}
                    >
                      {b.units} u
                    </div>
                  </div>
                ))}
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
