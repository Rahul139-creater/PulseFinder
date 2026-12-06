import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { AlertOctagon, PhoneCall } from 'lucide-react';
import api from '../services/api';
import { useSocket } from '../context/SocketContext';

export default function DisasterBoardPage() {
  const { t } = useTranslation();
  const socket = useSocket();
  const [board, setBoard] = useState(null);
  const [loading, setLoading] = useState(true);

  async function load() {
    try {
      const { data } = await api.get('/public/disaster-board');
      setBoard(data);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, []);

  useEffect(() => {
    if (!socket) return;
    socket.on('resource:updated', load);
    socket.on('disaster:mode', load);
    return () => {
      socket.off('resource:updated', load);
      socket.off('disaster:mode', load);
    };
  }, [socket]);

  if (loading) return <div className="h-64 bg-white rounded-xl animate-pulse" />;

  const s = board?.summary || {};

  return (
    <div className="space-y-5">
      <div className="bg-red-50 border border-red-200 rounded-2xl p-5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <AlertOctagon className="w-8 h-8 text-[#DC2626] shrink-0" />
          <div>
            <h1 className="text-xl font-bold text-[#DC2626]">
              {t('disaster_board_title')}
              {board?.pincode ? ` — ${board.area || 'Zone'} (${board.pincode})` : ''}
            </h1>
            <p className="text-xs text-slate-700">
              {t('status_label')}: <strong>{board?.disaster_mode ? t('disaster_mode_active') : t('normal_monitoring')}</strong> • {t('disaster_board_sub')}
            </p>
          </div>
        </div>
        <a
          href="tel:108"
          className="min-h-11 px-4 rounded-xl bg-[#DC2626] text-white font-bold text-sm flex items-center gap-2"
        >
          <PhoneCall className="w-4 h-4" />
          <span>{t('call_108')}</span>
        </a>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="text-xs font-semibold text-slate-500">{t('total_beds_free')}</div>
          <div className="text-2xl font-bold text-[#1D4ED8] mt-1">
            {s.availableBeds} <span className="text-xs text-slate-400">/ {s.totalBeds}</span>
          </div>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="text-xs font-semibold text-slate-500">{t('icu_free')}</div>
          <div className="text-2xl font-bold text-[#15803D] mt-1">
            {s.availableIcu} <span className="text-xs text-slate-400">/ {s.totalIcu}</span>
          </div>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="text-xs font-semibold text-slate-500">{t('ventilators_free')}</div>
          <div className="text-2xl font-bold text-[#B45309] mt-1">
            {s.availableVentilators} <span className="text-xs text-slate-400">/ {s.totalVentilators}</span>
          </div>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="text-xs font-semibold text-slate-500">{t('oxygen_beds_free')}</div>
          <div className="text-2xl font-bold text-slate-900 mt-1">
            {s.availableOxygen} <span className="text-xs text-slate-400">/ {s.totalOxygen}</span>
          </div>
        </div>
      </div>

      <div className="bg-white border border-slate-200 rounded-xl overflow-x-auto">
        <table className="w-full text-sm text-left">
          <thead className="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-600">
            <tr>
              <th className="p-3">{t('hospital_area_col')}</th>
              <th className="p-3 text-center">{t('res_general')}</th>
              <th className="p-3 text-center">{t('res_icu')}</th>
              <th className="p-3 text-center">{t('res_nicu')}</th>
              <th className="p-3 text-center">{t('res_emergency')}</th>
              <th className="p-3 text-center">{t('res_ventilator')}</th>
              <th className="p-3 text-center">{t('res_oxygen')}</th>
              <th className="p-3 text-right">{t('action_col')}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {(board?.hospitals || []).map((h) => (
              <tr key={h._id} className="hover:bg-slate-50">
                <td className="p-3">
                  <Link to={`/hospital/${h.slug}`} className="font-bold text-slate-900 hover:text-[#1D4ED8]">
                    {h.name}
                  </Link>
                  <div className="text-xs text-slate-500 capitalize">
                    {h.type} • {h.address} ({h.pincode})
                    {h.distance_km !== null ? ` • ${h.distance_km} km` : ''}
                  </div>
                </td>
                <td className="p-3 text-center font-bold">{h.resources?.general?.available ?? 0}</td>
                <td className="p-3 text-center font-bold text-[#15803D]">{h.resources?.icu?.available ?? 0}</td>
                <td className="p-3 text-center font-bold">{h.resources?.nicu?.available ?? 0}</td>
                <td className="p-3 text-center font-bold text-[#B45309]">{h.resources?.emergency?.available ?? 0}</td>
                <td className="p-3 text-center font-bold text-[#1D4ED8]">{h.resources?.ventilator?.available ?? 0}</td>
                <td className="p-3 text-center font-bold">{h.resources?.oxygen?.available ?? 0}</td>
                <td className="p-3 text-right">
                  <a
                    href={`tel:${h.emergency_phone || h.phone}`}
                    className="inline-flex px-3 py-1.5 rounded-lg bg-[#1D4ED8] text-white text-xs font-bold"
                  >
                    {t('call')}
                  </a>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
