import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { BedDouble, Wind, Activity, ChevronRight, PhoneCall, Navigation } from 'lucide-react';
import { FreshnessBadge, OpenStatusBadge, TrustBadge } from './StatusBadges';
import { Button } from '@/components/ui';
import { Badge } from '@/components/ui';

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

  const resourceTiles = [
    {
      key: 'icu',
      label: t('res_icu'),
      icon: <BedDouble className="w-4 h-4" />,
      count: icu,
      active: highlightResource === 'icu',
    },
    {
      key: 'ventilator',
      label: t('res_ventilator'),
      icon: <Wind className="w-4 h-4" />,
      count: vent,
      active: highlightResource === 'ventilator',
    },
    {
      key: 'general',
      label: highlightResource === 'oxygen' ? t('res_oxygen') : t('res_general'),
      icon: <Activity className="w-4 h-4" />,
      count: highlightResource === 'oxygen' ? oxy : gen,
      active: highlightResource === 'oxygen' || highlightResource === 'general',
    },
  ];

  return (
    <article
      className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm hover:border-blue-300 transition-colors"
    >
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2 mb-2">
            <Badge variant="outline" className="text-[10px] px-2 py-1">
              {t(`type_${hospital.type}`, { defaultValue: hospital.type })}
            </Badge>
            {hospital.distance_km !== null && (
              <span className="text-xs font-bold text-blue-600">
                {hospital.distance_km} {t('km_away')}
              </span>
            )}
          </div>
          <Link
            to={`/hospital/${hospital.slug}`}
            className="text-lg font-bold text-slate-900 hover:text-blue-600 flex items-center gap-1"
          >
            <span>{displayName}</span>
            <ChevronRight className="w-4 h-4 shrink-0" />
          </Link>
          <p className="text-sm text-slate-600 mt-0.5">{hospital.address}</p>
        </div>
      </div>

      {/* Status badges */}
      <div className="flex flex-wrap items-center gap-2 mt-2">
        <OpenStatusBadge isOpen={hospital.is_open_now} is24x7={hospital.is_24x7} />
        <FreshnessBadge freshness={hospital.freshness} />
        <TrustBadge score={hospital.trust_score} />
      </div>

      {/* 3 key resource counts */}
      <div className="grid grid-cols-3 gap-2 mt-3">
        {resourceTiles.map((tile) => (
          <div
            key={tile.key}
            className={`rounded-lg p-2.5 border text-center transition-colors ${
              tile.active
                ? 'bg-blue-50 border-blue-200'
                : 'bg-slate-50 border-slate-200'
            }`}
          >
            <div className="flex items-center justify-center gap-1.5 text-xs text-slate-600 font-medium">
              {tile.icon}
              <span>{tile.label}</span>
            </div>
            <div
              className={`text-lg font-bold mt-1 ${
                tile.count > 0 ? 'text-emerald-600' : 'text-slate-500'
              }`}
            >
              {tile.count}
            </div>
          </div>
        ))}
      </div>

      {/* Actions */}
      <div className="grid grid-cols-2 gap-2.5 mt-4">
        <Button asChild size="sm" className="w-full justify-center">
          <a
            href={`tel:${hospital.emergency_phone || hospital.phone}`}
            className="text-white text-sm font-semibold flex items-center justify-center gap-1.5"
          >
            <PhoneCall className="w-4 h-4" />
            {t('call_now')}
          </a>
        </Button>
        <Button asChild variant="outline" size="sm" className="w-full justify-center">
          <a
            href={directionsUrl}
            target="_blank"
            rel="noreferrer"
            className="text-slate-800 text-sm font-semibold flex items-center justify-center gap-1.5"
          >
            <Navigation className="w-4 h-4 text-[#1D4ED8]" />
            {t('directions')}
          </a>
        </Button>
      </div>
    </article>
  );
}
