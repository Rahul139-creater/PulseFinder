import { useEffect, useState } from 'react';
import { Clock, CheckCircle2, XCircle, Volume2 } from 'lucide-react';
import api from '../../services/api';
import { useSocket } from '../../context/SocketContext';
import { useAuth } from '../../context/AuthContext';

function playAlertBeep() {
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(880, ctx.currentTime);
    osc.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.25);
  } catch {
    // ignore autoplay restriction
  }
}

function getTimeLeft(dateStr) {
  if (!dateStr) return '';
  const diff = Math.max(0, Math.floor((new Date(dateStr).getTime() - Date.now()) / 1000));
  return `${Math.floor(diff / 60)}m ${diff % 60}s`;
}

export default function HospitalRequestsPage() {
  const { user } = useAuth();
  const socket = useSocket();
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [, setTick] = useState(0);

  async function load() {
    setLoading(true);
    try {
      const { data } = await api.get('/hospital/requests');
      setRequests(data.requests || []);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
    const t = setInterval(() => setTick((x) => x + 1), 1000);
    return () => clearInterval(t);
  }, []);

  useEffect(() => {
    if (!socket) return;
    function onNew(payload) {
      if (String(payload.hospitalId) === String(user?.hospital_id)) {
        playAlertBeep();
        load();
      }
    }
    function onUpdated(payload) {
      if (String(payload.hospitalId) === String(user?.hospital_id)) {
        load();
      }
    }
    socket.on('request:new', onNew);
    socket.on('request:updated', onUpdated);
    return () => {
      socket.off('request:new', onNew);
      socket.off('request:updated', onUpdated);
    };
  }, [socket, user?.hospital_id]);

  async function handleAction(id, action) {
    setError('');
    try {
      await api.patch(`/hospital/requests/${id}`, { action });
      await load();
    } catch (err) {
      setError(err.response?.data?.error || 'Action failed');
    }
  }

  if (loading) return <div className="h-48 bg-white rounded-xl animate-pulse" />;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Bed Hold &amp; Pre-Arrival Alerts</h1>
          <p className="text-xs text-slate-600">
            Accepting reserves 1 unit atomically for 30 min. Pending requests expire in 5 min.
          </p>
        </div>
        <button
          type="button"
          onClick={playAlertBeep}
          className="min-h-10 px-3 rounded-lg border border-slate-300 bg-white text-xs font-semibold flex items-center gap-1.5"
        >
          <Volume2 className="w-4 h-4 text-[#1D4ED8]" />
          <span>Test Alert Sound</span>
        </button>
      </div>

      {error && (
        <div className="bg-red-50 border border-red-200 text-[#DC2626] rounded-xl p-3 text-sm font-semibold">
          {error}
        </div>
      )}

      {requests.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-8 text-center text-sm text-slate-500">
          No bed requests yet.
        </div>
      ) : (
        <div className="space-y-3">
          {requests.map((r) => (
            <div
              key={r._id}
              className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3"
            >
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-xs font-bold text-[#1D4ED8]">
                    {r.tracking_code}
                  </span>
                  <span className="px-2 py-0.5 rounded bg-slate-100 text-xs font-bold uppercase">
                    {r.resource_type}
                  </span>
                  <span
                    className={`px-2 py-0.5 rounded-full text-xs font-bold ${
                      r.status === 'pending'
                        ? 'bg-amber-100 text-[#B45309]'
                        : r.status === 'accepted' || r.status === 'arrived'
                        ? 'bg-emerald-100 text-[#15803D]'
                        : 'bg-slate-200 text-slate-600'
                    }`}
                  >
                    {r.status}
                  </span>
                  {r.status === 'pending' && r.respond_by && (
                    <span className="text-xs font-mono text-[#B45309] flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5" />
                      {getTimeLeft(r.respond_by)}
                    </span>
                  )}
                  {r.status === 'accepted' && r.expires_at && (
                    <span className="text-xs font-mono text-[#15803D] flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5" />
                      Hold: {getTimeLeft(r.expires_at)}
                    </span>
                  )}
                </div>
                <div className="text-sm text-slate-800">
                  {r.patient_name && (
                    <span>
                      Patient: <strong>{r.patient_name}</strong> ({r.patient_email}) •{' '}
                    </span>
                  )}
                  Phone: <strong>{r.patient_phone}</strong> • ETA:{' '}
                  <strong>{r.eta_min} min</strong>
                </div>
                {r.note && <div className="text-xs text-slate-500">Note: {r.note}</div>}
              </div>

              <div className="flex flex-wrap gap-2">
                {r.status === 'pending' && (
                  <>
                    <button
                      type="button"
                      onClick={() => handleAction(r._id, 'accept')}
                      className="min-h-10 px-4 rounded-lg bg-[#15803D] text-white text-xs font-bold flex items-center gap-1"
                    >
                      <CheckCircle2 className="w-4 h-4" />
                      <span>Accept Hold</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleAction(r._id, 'reject')}
                      className="min-h-10 px-3 rounded-lg bg-red-50 text-[#DC2626] text-xs font-bold flex items-center gap-1"
                    >
                      <XCircle className="w-4 h-4" />
                      <span>Reject</span>
                    </button>
                  </>
                )}
                {r.status === 'accepted' && (
                  <>
                    <button
                      type="button"
                      onClick={() => handleAction(r._id, 'arrive')}
                      className="min-h-10 px-4 rounded-lg bg-[#1D4ED8] text-white text-xs font-bold"
                    >
                      Mark Arrived
                    </button>
                    <button
                      type="button"
                      onClick={() => handleAction(r._id, 'cancel')}
                      className="min-h-10 px-3 rounded-lg border border-slate-300 text-xs font-semibold"
                    >
                      Release Hold
                    </button>
                  </>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
