import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2, AlertTriangle, ArrowRight, AlertOctagon } from 'lucide-react';
import api from '../../services/api';
import { useSocket } from '../../context/SocketContext';
import { FreshnessBadge } from '../../components/StatusBadges';

export default function HospitalOverviewPage() {
  const socket = useSocket();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [confirming, setConfirming] = useState(false);
  const [msg, setMsg] = useState('');
  const [disaster, setDisaster] = useState({ enabled: false, pincode: '', area: '' });

  async function loadOverview() {
    setLoading(true);
    try {
      const res = await api.get('/hospital/overview');
      setData(res.data);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadOverview();
    api
      .get('/public/disaster-board')
      .then((res) =>
        setDisaster({
          enabled: Boolean(res.data?.disaster_mode),
          pincode: res.data?.pincode || '',
          area: res.data?.area || '',
        })
      )
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (!socket) return;
    function onDisaster(p) {
      setDisaster({
        enabled: Boolean(p?.enabled),
        pincode: p?.pincode || '',
        area: p?.area || '',
      });
    }
    socket.on('disaster:mode', onDisaster);
    return () => socket.off('disaster:mode', onDisaster);
  }, [socket]);

  async function handleConfirmAll() {
    setConfirming(true);
    setMsg('');
    try {
      await api.post('/hospital/resources/confirm-all');
      setMsg('All counts confirmed as fresh! Public screen updated live.');
      await loadOverview();
    } finally {
      setConfirming(false);
    }
  }

  if (loading) {
    return <div className="h-48 bg-white border border-slate-200 rounded-xl animate-pulse" />;
  }

  const isStale = data?.freshness?.status !== 'fresh';

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Hospital Overview</h1>
          <div className="flex items-center gap-2 mt-1">
            <FreshnessBadge freshness={data?.freshness} />
            <span className="text-xs font-semibold text-slate-600">
              Trust Score: {data?.hospital?.trust_score}/100
            </span>
          </div>
        </div>

        <button
          type="button"
          onClick={handleConfirmAll}
          disabled={confirming}
          className="min-h-12 px-5 rounded-xl bg-[#15803D] hover:bg-emerald-800 text-white font-bold text-sm flex items-center gap-2"
        >
          <CheckCircle2 className="w-5 h-5" />
          <span>{confirming ? 'Confirming...' : 'Data is Correct (Confirm All)'}</span>
        </button>
      </div>

      {(() => {
        const hPin = data?.hospital?.pincode || '';
        const inZone =
          disaster.enabled &&
          (!disaster.pincode ||
            hPin === disaster.pincode ||
            hPin.slice(0, 3) === disaster.pincode.slice(0, 3));
        return inZone;
      })() && (
        <div className="bg-red-50 border border-red-200 text-[#DC2626] rounded-xl p-4 flex flex-wrap items-center justify-between gap-3 text-sm font-bold">
          <div className="flex items-center gap-2">
            <AlertOctagon className="w-5 h-5 shrink-0" />
            <span>
              DISASTER ALERT ACTIVE {disaster.pincode ? `in ${disaster.area} (${disaster.pincode})` : ''} — Please keep your bed &amp; oxygen counts updated!
            </span>
          </div>
          <Link to="/disaster" className="px-3 py-1.5 rounded-lg bg-[#DC2626] text-white text-xs font-bold">
            View Capacity Board
          </Link>
        </div>
      )}

      {msg && (
        <div className="bg-emerald-50 border border-emerald-200 text-[#15803D] rounded-xl p-3 text-sm font-semibold">
          {msg}
        </div>
      )}

      {isStale && (
        <div className="bg-amber-50 border border-amber-200 text-[#B45309] rounded-xl p-4 flex items-center gap-2.5 text-sm font-medium">
          <AlertTriangle className="w-5 h-5 shrink-0" />
          <span>
            Your resource data has not been confirmed recently. Update counts or click &ldquo;Data is Correct&rdquo; to keep your trust score high.
          </span>
        </div>
      )}

      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
        {(data?.resources || []).map((r) => (
          <div key={r._id} className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm">
            <div className="text-xs font-bold uppercase text-slate-500">{r.type}</div>
            <div className="mt-1 flex items-baseline gap-1.5">
              <span className="text-2xl font-bold text-[#1D4ED8]">{r.available}</span>
              <span className="text-xs text-slate-500">/ {r.total} total</span>
            </div>
          </div>
        ))}
      </div>

      <div className="bg-white border border-slate-200 rounded-xl p-4 flex items-center justify-between">
        <div>
          <h2 className="font-bold text-slate-900">Quick +/- Bed &amp; Oxygen Updates</h2>
          <p className="text-xs text-slate-500">Changes broadcast live to public search screens.</p>
        </div>
        <Link
          to="/hospital/resources"
          className="min-h-11 px-4 rounded-xl bg-[#1D4ED8] text-white font-semibold text-sm flex items-center gap-1.5"
        >
          <span>Update Counts</span>
          <ArrowRight className="w-4 h-4" />
        </Link>
      </div>
    </div>
  );
}
