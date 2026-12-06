import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Building2,
  Clock,
  AlertTriangle,
  Activity,
  CheckCircle2,
  Bell,
  RefreshCw,
  BarChart3,
  TrendingUp,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from 'recharts';
import api from '../../services/api';

export default function SuperOverviewPage() {
  const [health, setHealth] = useState(null);
  const [pending, setPending] = useState([]);
  const [loading, setLoading] = useState(true);
  const [remindingId, setRemindingId] = useState('');
  const [notice, setNotice] = useState('');

  async function load() {
    setLoading(true);
    try {
      const [hRes, listRes] = await Promise.all([
        api.get('/super/health'),
        api.get('/super/hospitals?status=pending'),
      ]);
      setHealth(hRes.data);
      setPending(listRes.data.hospitals || []);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, []);

  async function approveHospital(id) {
    await api.patch(`/super/hospitals/${id}/status`, { status: 'approved' });
    setNotice('Hospital approved and published to public search.');
    await load();
  }

  async function sendReminder(id) {
    setRemindingId(id);
    setNotice('');
    try {
      const { data } = await api.post(`/super/hospitals/${id}/remind`);
      setNotice(data.message || 'Reminder sent.');
    } finally {
      setRemindingId('');
    }
  }

  const k = health?.kpis || {};
  const resourceSummary = health?.analytics?.resourceSummary || [];
  const requestsByDay = health?.analytics?.requestsByDay || [];
  const byType = health?.analytics?.hospitalsByType || {};
  const staleList = health?.staleHospitalsList || [];
  const latestSync = health?.latestSyncRun;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Owner Control Room</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Real-time platform health, bed capacity, directory sync, and approvals
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {latestSync && (
            <span className="px-3 py-1.5 rounded-full text-xs font-semibold bg-blue-50 text-blue-700 border border-blue-200">
              Last Sync: {latestSync.city_name} ({latestSync.status})
            </span>
          )}
          <span
            className={`px-3 py-1.5 rounded-full text-xs font-bold border ${
              health?.db === 'connected'
                ? 'bg-emerald-50 text-[#15803D] border-emerald-200'
                : 'bg-red-50 text-[#DC2626] border-red-200'
            }`}
          >
            DB: {health?.db || '...'}
          </span>
          <button
            type="button"
            onClick={load}
            disabled={loading}
            className="min-h-9 px-3 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-700 hover:bg-slate-50 flex items-center gap-1.5"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </button>
        </div>
      </div>

      {notice && (
        <div className="bg-emerald-50 border border-emerald-200 text-[#15803D] rounded-xl px-4 py-2.5 text-sm font-medium flex items-center justify-between">
          <span>{notice}</span>
          <button type="button" onClick={() => setNotice('')} className="text-xs underline">
            Dismiss
          </button>
        </div>
      )}

      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-3.5">
        <div className="bg-white border border-blue-100 rounded-2xl p-4 shadow-sm">
          <div className="text-xs font-semibold text-slate-500 flex items-center gap-1.5">
            <Building2 className="w-4 h-4 text-[#1D4ED8]" />
            <span>Hospitals</span>
          </div>
          <div className="text-2xl font-extrabold text-slate-900 mt-1.5">{k.totalHospitals ?? '-'}</div>
          <div className="text-[11px] text-slate-400 mt-1">
            {k.approvedHospitals ?? 0} approved • {k.suspendedHospitals ?? 0} suspended
          </div>
        </div>

        <div className="bg-white border border-amber-100 rounded-2xl p-4 shadow-sm">
          <div className="text-xs font-semibold text-slate-500 flex items-center gap-1.5">
            <Clock className="w-4 h-4 text-[#B45309]" />
            <span>Pending Approvals</span>
          </div>
          <div className="text-2xl font-extrabold text-[#B45309] mt-1.5">{k.pendingApprovals ?? '-'}</div>
          <div className="text-[11px] text-slate-400 mt-1">Awaiting verification</div>
        </div>

        <div className="bg-white border border-red-100 rounded-2xl p-4 shadow-sm">
          <div className="text-xs font-semibold text-slate-500 flex items-center gap-1.5">
            <AlertTriangle className="w-4 h-4 text-[#DC2626]" />
            <span>Open Reports</span>
          </div>
          <div className="text-2xl font-extrabold text-[#DC2626] mt-1.5">{k.openReports ?? '-'}</div>
          <Link to="/super/reports" className="text-[11px] text-blue-600 font-semibold mt-1 inline-block hover:underline">
            Review reports →
          </Link>
        </div>

        <div className="bg-white border border-emerald-100 rounded-2xl p-4 shadow-sm">
          <div className="text-xs font-semibold text-slate-500 flex items-center gap-1.5">
            <Activity className="w-4 h-4 text-[#15803D]" />
            <span>Requests Today</span>
          </div>
          <div className="text-2xl font-extrabold text-slate-900 mt-1.5">{k.requestsToday ?? '-'}</div>
          <div className="text-[11px] text-slate-400 mt-1">Bed holds today</div>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-sm">
          <div className="text-xs font-semibold text-slate-500 flex items-center gap-1.5">
            <Bell className="w-4 h-4 text-slate-600" />
            <span>Stale Hospitals (&gt;3h)</span>
          </div>
          <div className="text-2xl font-extrabold text-slate-800 mt-1.5">{k.staleHospitals ?? '-'}</div>
          <div className="text-[11px] text-slate-400 mt-1">Need freshness check</div>
        </div>
      </div>

      {/* Analytics Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Resource Capacity Bar Chart */}
        <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <BarChart3 className="w-4 h-4 text-[#1D4ED8]" />
              <h2 className="font-bold text-slate-900 text-sm">Live Network Bed &amp; Oxygen Capacity</h2>
            </div>
            <div className="flex items-center gap-3 text-[11px] font-semibold">
              <span className="flex items-center gap-1 text-slate-600">
                <span className="w-2.5 h-2.5 rounded-sm bg-blue-200" /> Total
              </span>
              <span className="flex items-center gap-1 text-blue-700">
                <span className="w-2.5 h-2.5 rounded-sm bg-[#1D4ED8]" /> Available
              </span>
            </div>
          </div>
          <div className="h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={resourceSummary} margin={{ top: 5, right: 10, left: -15, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#64748b' }} />
                <YAxis tick={{ fontSize: 11, fill: '#64748b' }} />
                <Tooltip />
                <Bar dataKey="total" name="Total" fill="#bfdbfe" radius={[4, 4, 0, 0]} />
                <Bar dataKey="available" name="Available" fill="#1d4ed8" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Requests Trend + Type Distribution */}
        <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <TrendingUp className="w-4 h-4 text-[#1D4ED8]" />
                <h2 className="font-bold text-slate-900 text-sm">Bed Hold Requests (Last 7 Days)</h2>
              </div>
              <div className="flex items-center gap-2 text-[11px] font-semibold text-slate-500">
                <span>Govt: {byType.government || 0}</span>
                <span>•</span>
                <span>Private: {byType.private || 0}</span>
                <span>•</span>
                <span>Trust: {byType.trust || 0}</span>
              </div>
            </div>
            <div className="h-56 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={requestsByDay} margin={{ top: 5, right: 10, left: -15, bottom: 0 }}>
                  <defs>
                    <linearGradient id="reqFill" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#1d4ed8" stopOpacity={0.28} />
                      <stop offset="95%" stopColor="#1d4ed8" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                  <XAxis dataKey="date" tick={{ fontSize: 11, fill: '#64748b' }} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#64748b' }} />
                  <Tooltip />
                  <Area
                    type="monotone"
                    dataKey="requests"
                    name="Requests"
                    stroke="#1d4ed8"
                    strokeWidth={2.5}
                    fillOpacity={1}
                    fill="url(#reqFill)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      </div>

      {/* Action Center: Pending Approvals + Stale Hospitals */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Pending Approvals */}
        <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-3 shadow-sm">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-slate-900">Pending Hospital Approvals</h2>
            <Link to="/super/hospitals" className="text-xs font-semibold text-[#1D4ED8] hover:underline">
              Manage All Hospitals →
            </Link>
          </div>
          {pending.length === 0 ? (
            <p className="text-sm text-slate-500 py-4 text-center">No pending hospital approvals.</p>
          ) : (
            <div className="space-y-2.5">
              {pending.map((h) => (
                <div
                  key={h._id}
                  className="border border-slate-200 rounded-xl p-3 flex flex-wrap items-center justify-between gap-2"
                >
                  <div>
                    <div className="font-bold text-slate-900 text-sm">{h.name}</div>
                    <div className="text-xs text-slate-500">
                      {h.type} • {h.address} ({h.pincode})
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => approveHospital(h._id)}
                    className="min-h-9 px-3.5 rounded-lg bg-[#15803D] hover:bg-emerald-700 text-white text-xs font-bold flex items-center gap-1.5"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>Approve Now</span>
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Stale Hospitals */}
        <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-3 shadow-sm">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-slate-900">Stale Hospitals (&gt;3h Without Update)</h2>
            <span className="text-xs font-semibold text-slate-500">{staleList.length} flagged</span>
          </div>
          {staleList.length === 0 ? (
            <p className="text-sm text-emerald-700 py-4 text-center font-medium">
              All approved hospitals have fresh updates!
            </p>
          ) : (
            <div className="space-y-2.5 max-h-72 overflow-y-auto pr-1">
              {staleList.map((h) => (
                <div
                  key={h._id}
                  className="border border-slate-200 rounded-xl p-3 flex flex-wrap items-center justify-between gap-2"
                >
                  <div>
                    <div className="font-bold text-slate-900 text-sm">{h.name}</div>
                    <div className="text-xs text-slate-500">
                      {h.city ? `${h.city} • ` : ''}
                      Last updated:{' '}
                      {h.lastUpdated ? new Date(h.lastUpdated).toLocaleString() : 'Never'}
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={remindingId === h._id}
                    onClick={() => sendReminder(h._id)}
                    className="min-h-9 px-3 rounded-lg border border-blue-200 bg-blue-50 hover:bg-blue-100 text-blue-700 text-xs font-bold flex items-center gap-1.5 disabled:opacity-60"
                  >
                    <Bell className="w-3.5 h-3.5" />
                    <span>{remindingId === h._id ? 'Sending...' : 'Send Reminder'}</span>
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
