import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Building2, Clock, AlertTriangle, Activity, CheckCircle2 } from 'lucide-react';
import api from '../../services/api';

export default function SuperOverviewPage() {
  const [health, setHealth] = useState(null);
  const [pending, setPending] = useState([]);

  async function load() {
    const [hRes, listRes] = await Promise.all([
      api.get('/super/health'),
      api.get('/super/hospitals?status=pending'),
    ]);
    setHealth(hRes.data);
    setPending(listRes.data.hospitals || []);
  }

  useEffect(() => {
    load();
  }, []);

  async function approveHospital(id) {
    await api.patch(`/super/hospitals/${id}/status`, { status: 'approved' });
    await load();
  }

  const k = health?.kpis || {};

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-slate-900">Owner Control Room</h1>
        <span className="px-3 py-1 rounded-full text-xs font-bold bg-emerald-100 text-[#15803D]">
          DB: {health?.db || '...'}
        </span>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="text-xs font-semibold text-slate-500 flex items-center gap-1">
            <Building2 className="w-4 h-4 text-[#1D4ED8]" />
            <span>Hospitals</span>
          </div>
          <div className="text-2xl font-bold text-slate-900 mt-1">{k.totalHospitals ?? '-'}</div>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="text-xs font-semibold text-slate-500 flex items-center gap-1">
            <Clock className="w-4 h-4 text-[#B45309]" />
            <span>Pending Approvals</span>
          </div>
          <div className="text-2xl font-bold text-[#B45309] mt-1">{k.pendingApprovals ?? '-'}</div>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="text-xs font-semibold text-slate-500 flex items-center gap-1">
            <AlertTriangle className="w-4 h-4 text-[#DC2626]" />
            <span>Open Reports</span>
          </div>
          <div className="text-2xl font-bold text-[#DC2626] mt-1">{k.openReports ?? '-'}</div>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="text-xs font-semibold text-slate-500 flex items-center gap-1">
            <Activity className="w-4 h-4 text-[#15803D]" />
            <span>Requests Today</span>
          </div>
          <div className="text-2xl font-bold text-slate-900 mt-1">{k.requestsToday ?? '-'}</div>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="text-xs font-semibold text-slate-500">Stale Hospitals (&gt;3h)</div>
          <div className="text-2xl font-bold text-slate-700 mt-1">{k.staleHospitals ?? '-'}</div>
        </div>
      </div>

      {/* Pending Approvals */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold text-slate-900">Pending Hospital Approvals</h2>
          <Link to="/super/hospitals" className="text-sm font-semibold text-[#1D4ED8] hover:underline">
            Manage All Hospitals
          </Link>
        </div>
        {pending.length === 0 ? (
          <p className="text-sm text-slate-500">No pending hospitals.</p>
        ) : (
          <div className="space-y-2">
            {pending.map((h) => (
              <div
                key={h._id}
                className="border border-slate-200 rounded-xl p-3.5 flex flex-wrap items-center justify-between gap-3"
              >
                <div>
                  <div className="font-bold text-slate-900">{h.name}</div>
                  <div className="text-xs text-slate-600">
                    {h.type} • {h.address} ({h.pincode})
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => approveHospital(h._id)}
                  className="min-h-10 px-4 rounded-lg bg-[#15803D] text-white font-semibold text-xs flex items-center gap-1.5"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  <span>Approve Now</span>
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
