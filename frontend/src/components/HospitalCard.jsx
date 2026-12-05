import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { PhoneCall, Navigation, BedDouble, Wind, Activity, ChevronRight } from 'lucide-react';
import { FreshnessBadge, OpenStatusBadge, TrustBadge } from './StatusBadges';

export default function HospitalCard({ hospital, highlightResource }) {
  const { t, i18n } = useTranslation();
  const [lng, lat] = hospital.location?.coordinates || [77.209, 28.6139];
  const directionsUrl = `https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}`;

  const icu = hospital.resources?.icu?.available ?? 0;
  const vent = hospital.resources?.ventilator?.available ?? 0;
  const gen = hospital.resources?.general?.available ?? 0;
  const oxy = hospital.resources?.oxygen?.available ?? 0;

  const displayName =
    i18n.language === 'hi'
      ? t(`hospitals_hi.${hospital.slug}`, { defaultValue: hospital.name })
      : hospital.name;

  return (
    <article className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm hover:border-blue-300 transition">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2 mb-1">
            <span className="text-xs font-semibold uppercase tracking-wide px-2 py-0.5 rounded bg-slate-100 text-slate-700">
              {t(`type_${hospital.type}`, { defaultValue: hospital.type })}
            </span>
            {hospital.distance_km !== null && (
              <span className="text-xs font-bold text-[#1D4ED8]">
                {hospital.distance_km} {t('km_away')}
              </span>
            )}
          </div>
          <Link
            to={`/hospital/${hospital.slug}`}
            className="text-lg font-bold text-slate-900 hover:text-[#1D4ED8] flex items-center gap-1"
          >
            <span>{displayName}</span>
            <ChevronRight className="w-4 h-4 shrink-0" />
          </Link>
          <p className="text-sm text-slate-600 mt-0.5">{hospital.address}</p>
        </div>
      </div>

      {/* Status badges */}
      <div className="flex flex-wrap items-center gap-2 mt-3">
        <OpenStatusBadge isOpen={hospital.is_open_now} is24x7={hospital.is_24x7} />
        <FreshnessBadge freshness={hospital.freshness} />
        <TrustBadge score={hospital.trust_score} />
      </div>

      {/* 3 key resource counts */}
      <div className="grid grid-cols-3 gap-2 mt-3">
        <div
          className={`rounded-lg p-2.5 border text-center ${
            highlightResource === 'icu'
              ? 'bg-blue-50 border-[#1D4ED8]'
              : 'bg-slate-50 border-slate-200'
          }`}
        >
          <div className="flex items-center justify-center gap-1 text-xs text-slate-600 font-medium">
            <BedDouble className="w-3.5 h-3.5 text-[#1D4ED8]" />
            <span>{t('res_icu')}</span>
          </div>
          <div className={`text-lg font-bold mt-0.5 ${icu > 0 ? 'text-[#15803D]' : 'text-slate-500'}`}>
            {icu}
          </div>
        </div>

        <div
          className={`rounded-lg p-2.5 border text-center ${
            highlightResource === 'ventilator'
              ? 'bg-blue-50 border-[#1D4ED8]'
              : 'bg-slate-50 border-slate-200'
          }`}
        >
          <div className="flex items-center justify-center gap-1 text-xs text-slate-600 font-medium">
            <Wind className="w-3.5 h-3.5 text-[#1D4ED8]" />
            <span>{t('res_ventilator')}</span>
          </div>
          <div className={`text-lg font-bold mt-0.5 ${vent > 0 ? 'text-[#15803D]' : 'text-slate-500'}`}>
            {vent}
          </div>
        </div>

        <div
          className={`rounded-lg p-2.5 border text-center ${
            highlightResource === 'oxygen' || highlightResource === 'general'
              ? 'bg-blue-50 border-[#1D4ED8]'
              : 'bg-slate-50 border-slate-200'
          }`}
        >
          <div className="flex items-center justify-center gap-1 text-xs text-slate-600 font-medium">
            <Activity className="w-3.5 h-3.5 text-[#1D4ED8]" />
            <span>{highlightResource === 'oxygen' ? t('res_oxygen') : t('res_general')}</span>
          </div>
          <div
            className={`text-lg font-bold mt-0.5 ${
              (highlightResource === 'oxygen' ? oxy : gen) > 0
                ? 'text-[#15803D]'
                : 'text-slate-500'
            }`}
          >
            {highlightResource === 'oxygen' ? oxy : gen}
          </div>
        </div>
      </div>

      {/* Actions */}
      <div className="grid grid-cols-2 gap-2.5 mt-3">
        <a
          href={`tel:${hospital.emergency_phone || hospital.phone}`}
          className="min-h-12 px-3 rounded-lg bg-[#1D4ED8] text-white font-semibold text-sm flex items-center justify-center gap-2 hover:bg-blue-800"
        >
          <PhoneCall className="w-4 h-4" />
          <span>{t('call_now')}</span>
        </a>
        <a
          href={directionsUrl}
          target="_blank"
          rel="noreferrer"
          className="min-h-12 px-3 rounded-lg border border-slate-300 bg-white text-slate-800 font-semibold text-sm flex items-center justify-center gap-2 hover:bg-slate-50"
        >
          <Navigation className="w-4 h-4 text-[#1D4ED8]" />
          <span>{t('directions')}</span>
        </a>
      </div>
    </article>
  );
}
