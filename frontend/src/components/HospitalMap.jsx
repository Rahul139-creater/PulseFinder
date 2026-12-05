import { useEffect } from 'react';
import { MapContainer, TileLayer, Marker, Popup, useMap } from 'react-leaflet';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';

// Fix default Leaflet marker icon paths in Vite
import markerIcon2x from 'leaflet/dist/images/marker-icon-2x.png';
import markerIcon from 'leaflet/dist/images/marker-icon.png';
import markerShadow from 'leaflet/dist/images/marker-shadow.png';

delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: markerIcon2x,
  iconUrl: markerIcon,
  shadowUrl: markerShadow,
});

function RecenterMap({ center }) {
  const map = useMap();
  useEffect(() => {
    if (center?.lat && center?.lng) {
      map.setView([center.lat, center.lng], 12);
    }
  }, [center?.lat, center?.lng, map]);
  return null;
}

export default function HospitalMap({ center, hospitals = [] }) {
  const { t, i18n } = useTranslation();
  const mapCenter = [center?.lat || 28.6139, center?.lng || 77.209];

  return (
    <div className="w-full h-[420px] lg:h-[620px] rounded-xl overflow-hidden border border-slate-200 shadow-sm bg-slate-100">
      <MapContainer center={mapCenter} zoom={12} className="w-full h-full z-10">
        <RecenterMap center={center} />
        <TileLayer
          attribution="&copy; OpenStreetMap contributors"
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        {hospitals.map((h) => {
          const [lng, lat] = h.location?.coordinates || [];
          if (!lat || !lng) return null;
          return (
            <Marker key={h._id} position={[lat, lng]}>
              <Popup>
                <div className="text-sm space-y-1 min-w-44">
                  <div className="font-bold text-slate-900">
                    {i18n.language === 'hi'
                      ? t(`hospitals_hi.${h.slug}`, { defaultValue: h.name })
                      : h.name}
                  </div>
                  <div className="text-xs text-slate-600">{h.distance_km} {t('km_away')}</div>
                  <div className="text-xs">
                    {t('res_icu')}: <strong>{h.resources?.icu?.available ?? 0}</strong> | {t('res_ventilator')}:{' '}
                    <strong>{h.resources?.ventilator?.available ?? 0}</strong>
                  </div>
                  <div className="flex gap-2 pt-1">
                    <Link
                      to={`/hospital/${h.slug}`}
                      className="text-xs font-semibold text-[#1D4ED8] underline"
                    >
                      {t('details')}
                    </Link>
                    <a
                      href={`tel:${h.emergency_phone || h.phone}`}
                      className="text-xs font-semibold text-[#15803D] underline"
                    >
                      {t('call')}
                    </a>
                  </div>
                </div>
              </Popup>
            </Marker>
          );
        })}
      </MapContainer>
    </div>
  );
}
