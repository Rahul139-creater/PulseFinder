import { useEffect, useState } from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import { MapContainer, TileLayer, CircleMarker, Popup } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import api from '../../services/api';

export default function SuperAnalyticsPage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get('/super/analytics')
      .then((res) => setData(res.data))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="h-64 bg-white rounded-xl animate-pulse" />;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">City Shortage &amp; Capacity Analytics</h1>
          <p className="text-xs text-slate-600">
            Unmet searches (0 results) by area and resource over the last 14 days.
          </p>
        </div>
        <div className="flex gap-3">
          <div className="bg-white border border-slate-200 rounded-xl px-4 py-2 text-center">
            <div className="text-[11px] font-semibold text-slate-500">14d Searches</div>
            <div className="text-lg font-bold text-[#1D4ED8]">{data?.totals?.searches14d ?? 0}</div>
          </div>
          <div className="bg-white border border-slate-200 rounded-xl px-4 py-2 text-center">
            <div className="text-[11px] font-semibold text-slate-500">Unmet Searches</div>
            <div className="text-lg font-bold text-[#DC2626]">{data?.totals?.unmet14d ?? 0}</div>
          </div>
        </div>
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-sm">
          <h2 className="text-base font-bold text-slate-900 mb-3">Unmet Searches by Area</h2>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data?.unmetByArea || []}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="area" tick={{ fontSize: 11 }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
                <Tooltip />
                <Bar dataKey="count" name="Unmet Searches" fill="#DC2626" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-sm">
          <h2 className="text-base font-bold text-slate-900 mb-3">Unmet Searches by Resource</h2>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data?.unmetByResource || []}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="resource" tick={{ fontSize: 11 }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
                <Tooltip />
                <Bar dataKey="count" name="Unmet Searches" fill="#B45309" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* City Map Coloured by Capacity */}
      <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-sm space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-base font-bold text-slate-900">City Capacity Map</h2>
          <div className="flex gap-3 text-xs font-semibold">
            <span className="text-[#15803D]">● &gt;40% Available</span>
            <span className="text-[#B45309]">● 15–40% Available</span>
            <span className="text-[#DC2626]">● &lt;15% Critical</span>
          </div>
        </div>
        <div className="h-80 rounded-xl overflow-hidden border border-slate-200">
          <MapContainer center={[28.6139, 77.209]} zoom={11} className="w-full h-full z-10">
            <TileLayer
              attribution="&copy; OpenStreetMap contributors"
              url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
            />
            {(data?.capacityByHospital || []).map((h) => {
              const [lng, lat] = h.location?.coordinates || [];
              if (!lat || !lng) return null;
              const color =
                h.pctAvailable > 40 ? '#15803D' : h.pctAvailable >= 15 ? '#B45309' : '#DC2626';
              return (
                <CircleMarker
                  key={h._id}
                  center={[lat, lng]}
                  radius={10}
                  pathOptions={{ color, fillColor: color, fillOpacity: 0.7 }}
                >
                  <Popup>
                    <div className="text-xs space-y-0.5">
                      <div className="font-bold">{h.name}</div>
                      <div>
                        Available: <strong>{h.available}</strong> / {h.total} ({h.pctAvailable}%)
                      </div>
                    </div>
                  </Popup>
                </CircleMarker>
              );
            })}
          </MapContainer>
        </div>
      </div>
    </div>
  );
}
