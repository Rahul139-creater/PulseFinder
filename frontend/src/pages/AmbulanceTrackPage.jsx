import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { MapContainer, TileLayer, Marker, Popup, useMap } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import { Ambulance, PhoneCall, ArrowLeft, CheckCircle2 } from 'lucide-react';
import api from '../services/api';
import { useSocket } from '../context/SocketContext';

function Recenter({ pos }) {
  const map = useMap();
  useEffect(() => {
    if (pos) map.setView(pos, 13);
  }, [pos?.[0], pos?.[1], map]);
  return null;
}

export default function AmbulanceTrackPage() {
  const { t } = useTranslation();
  const { id } = useParams();
  const socket = useSocket();
  const [amb, setAmb] = useState(null);
  const [eta, setEta] = useState(12);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get(`/ambulances/${id}`)
      .then((res) => setAmb(res.data.ambulance))
      .finally(() => setLoading(false));
  }, [id]);

  useEffect(() => {
    if (!socket) return;
    function onLocation(payload) {
      if (String(payload.ambulanceId) !== String(id)) return;
      setEta(payload.eta_min ?? 0);
      setAmb((prev) =>
        prev
          ? {
              ...prev,
              status: payload.status,
              location: { type: 'Point', coordinates: payload.coordinates },
            }
          : prev
      );
    }
    socket.on('ambulance:location', onLocation);
    return () => socket.off('ambulance:location', onLocation);
  }, [socket, id]);

  if (loading) return <div className="h-72 bg-white rounded-xl animate-pulse" />;
  if (!amb) return <div className="p-6 bg-white rounded-xl">{t('ambulance_not_found')}</div>;

  const [lng, lat] = amb.location?.coordinates || [77.209, 28.6139];
  const [tLng, tLat] = amb.target_location?.coordinates || [77.209, 28.6139];

  return (
    <div className="max-w-3xl mx-auto space-y-4">
      <Link to="/sos" className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#1D4ED8]">
        <ArrowLeft className="w-4 h-4" />
        <span>{t('back_to_sos')}</span>
      </Link>

      <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-11 h-11 rounded-xl bg-red-50 text-[#DC2626] flex items-center justify-center">
              <Ambulance className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-lg font-bold text-slate-900">
                {t('sim_ambulance_tracking')} ({amb.vehicle_number})
              </h1>
              <p className="text-xs text-slate-600">
                {t('from_label')}: {amb.hospital_id?.name} • {t('driver_label')}: {amb.driver_name}
              </p>
            </div>
          </div>

          <span
            className={`px-3 py-1 rounded-full text-xs font-bold uppercase ${
              amb.status === 'arrived'
                ? 'bg-emerald-100 text-[#15803D]'
                : 'bg-blue-100 text-[#1D4ED8]'
            }`}
          >
            {amb.status === 'arrived' ? t('arrived') : `${amb.status} • ${t('eta_min', { min: eta })}`}
          </span>
        </div>

        {amb.status === 'arrived' && (
          <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-3 text-sm text-[#15803D] font-bold flex items-center gap-2">
            <CheckCircle2 className="w-5 h-5" />
            <span>{t('ambulance_arrived_msg')}</span>
          </div>
        )}

        <div className="h-80 rounded-xl overflow-hidden border border-slate-200">
          <MapContainer center={[lat, lng]} zoom={13} className="w-full h-full z-10">
            <Recenter pos={[lat, lng]} />
            <TileLayer
              attribution="&copy; OpenStreetMap contributors"
              url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
            />
            <Marker position={[lat, lng]}>
              <Popup>Ambulance {amb.vehicle_number} ({amb.status})</Popup>
            </Marker>
            <Marker position={[tLat, tLng]}>
              <Popup>{t('pickup_location')}</Popup>
            </Marker>
          </MapContainer>
        </div>

        <div className="flex justify-end">
          <a
            href={`tel:${amb.hospital_id?.emergency_phone || '108'}`}
            className="min-h-11 px-4 rounded-xl bg-[#DC2626] text-white text-sm font-bold flex items-center gap-2"
          >
            <PhoneCall className="w-4 h-4" />
            <span>{t('call_emergency_desk')}</span>
          </a>
        </div>
      </div>
    </div>
  );
}
