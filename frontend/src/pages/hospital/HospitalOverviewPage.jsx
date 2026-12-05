import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2, AlertTriangle, ArrowRight } from 'lucide-react';
import api from '../../services/api';
import { FreshnessBadge } from '../../components/StatusBadges';

export default function HospitalOverviewPage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [confirming, setConfirming] = useState(false);
  const [msg, setMsg] = useState('');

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
  }, []);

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
