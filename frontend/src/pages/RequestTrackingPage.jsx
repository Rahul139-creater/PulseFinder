import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Clock, CheckCircle2, XCircle, PhoneCall, ArrowLeft, AlertTriangle } from 'lucide-react';
import api from '../services/api';
import { useSocket } from '../context/SocketContext';

function formatCountdown(targetDate) {
  if (!targetDate) return null;
  const diffSec = Math.max(0, Math.floor((new Date(targetDate).getTime() - Date.now()) / 1000));
  const min = Math.floor(diffSec / 60);
  const sec = diffSec % 60;
  return `${String(min).padStart(2, '0')}:${String(sec).padStart(2, '0')}`;
}

export default function RequestTrackingPage() {
  const { t } = useTranslation();
  const { code } = useParams();
  const socket = useSocket();
  const [reqData, setReqData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [tick, setTick] = useState(0);

  async function load() {
    setLoading(true);
    setError('');
    try {
      const { data } = await api.get(`/bed-requests/${code}`);
      setReqData(data.request);
    } catch (err) {
      setError(err.response?.data?.error || 'Request not found');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, [code]);

  useEffect(() => {
    const timer = setInterval(() => setTick((t) => t + 1), 1000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    if (!socket) return;
    function onUpdated(payload) {
      if (payload.tracking_code === code?.toUpperCase()) {
        load();
      }
    }
    socket.on('request:updated', onUpdated);
    return () => socket.off('request:updated', onUpdated);
  }, [socket, code]);

  async function handleCancel() {
    if (!window.confirm('Cancel this bed hold request?')) return;
    await api.post(`/bed-requests/${code}/cancel`);
    await load();
  }

  if (loading) return <div className="h-52 bg-white rounded-xl animate-pulse" />;

  if (error || !reqData) {
    return (
      <div className="bg-amber-50 border border-amber-200 rounded-xl p-6 text-center space-y-3">
        <AlertTriangle className="w-8 h-8 text-[#B45309] mx-auto" />
        <p className="font-semibold text-slate-900">{error || 'Request not found'}</p>
        <Link to="/search" className="text-[#1D4ED8] font-semibold underline">
          {t('back_to_search_short')}
        </Link>
      </div>
    );
  }

  const countdownTarget =
    reqData.status === 'pending'
      ? reqData.respond_by
      : reqData.status === 'accepted'
      ? reqData.expires_at
      : null;
  const countdown = formatCountdown(countdownTarget);

  return (
    <div className="max-w-xl mx-auto space-y-4">
      <Link to="/search" className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#1D4ED8]">
        <ArrowLeft className="w-4 h-4" />
        <span>{t('back_to_search_short')}</span>
      </Link>

      <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <div className="text-xs text-slate-500 font-semibold">{t('tracking_code')}</div>
            <div className="text-xl font-mono font-bold text-slate-900">{reqData.tracking_code}</div>
          </div>
          <span
            className={`px-3 py-1 rounded-full text-xs font-bold uppercase ${
              reqData.status === 'accepted' || reqData.status === 'arrived'
                ? 'bg-emerald-100 text-[#15803D]'
                : reqData.status === 'pending'
                ? 'bg-amber-100 text-[#B45309]'
                : 'bg-slate-200 text-slate-700'
            }`}
          >
            {reqData.status}
          </span>
        </div>

        <div className="border-t border-b border-slate-100 py-3 space-y-1 text-sm">
          <div className="font-bold text-slate-900">{reqData.hospital_id?.name}</div>
          <div className="text-slate-600">{reqData.hospital_id?.address}</div>
          <div className="pt-1">
            {t('resource_label')}: <strong className="uppercase">{reqData.resource_type}</strong> • {t('eta_coming')}:{' '}
            <strong>{reqData.eta_min} min</strong>
          </div>
          <div className="text-xs text-slate-500">
            {reqData.patient_name ? `${reqData.patient_name} (${reqData.patient_email}) • ` : ''}
            {t('donor_phone_label')}: {reqData.patient_phone}
          </div>
        </div>

        {countdown && (
          <div className="bg-blue-50 border border-blue-200 rounded-xl p-4 flex items-center justify-between">
            <div className="flex items-center gap-2 text-sm font-semibold text-slate-800">
              <Clock className="w-5 h-5 text-[#1D4ED8]" />
              <span>
                {reqData.status === 'pending'
                  ? t('waiting_hospital_accept')
                  : t('bed_hold_expires')}
              </span>
            </div>
            <span className="text-2xl font-mono font-bold text-[#1D4ED8]">{countdown}</span>
          </div>
        )}

        {reqData.status === 'accepted' && (
          <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-3 text-sm text-[#15803D] font-semibold flex items-center gap-2">
            <CheckCircle2 className="w-5 h-5 shrink-0" />
            <span>{t('unit_reserved_msg')}</span>
          </div>
        )}

        {['rejected', 'expired', 'cancelled'].includes(reqData.status) && (
          <div className="bg-slate-100 rounded-xl p-3 text-sm text-slate-700 flex items-center gap-2">
            <XCircle className="w-5 h-5 shrink-0" />
            <span>{t('hold_status_msg', { status: reqData.status })}</span>
          </div>
        )}

        <div className="flex flex-wrap gap-2.5">
          {reqData.hospital_id?.emergency_phone && (
            <a
              href={`tel:${reqData.hospital_id.emergency_phone}`}
              className="flex-1 min-h-12 px-4 rounded-xl bg-[#1D4ED8] text-white font-bold text-sm flex items-center justify-center gap-2"
            >
              <PhoneCall className="w-4 h-4" />
              <span>{t('call_hospital')}</span>
            </a>
          )}
          {['pending', 'accepted'].includes(reqData.status) && (
            <button
              type="button"
              onClick={handleCancel}
              className="min-h-12 px-4 rounded-xl border border-red-300 text-[#DC2626] font-semibold text-sm hover:bg-red-50"
            >
              {t('cancel_hold')}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
