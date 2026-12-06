import { useEffect, useState } from 'react';
import { CheckCircle2, XCircle } from 'lucide-react';
import api from '../../services/api';

const FILTERS = ['', 'open', 'verified', 'dismissed'];

export default function SuperReportsPage() {
  const [reports, setReports] = useState([]);
  const [statusFilter, setStatusFilter] = useState('');

  async function load() {
    const params = statusFilter ? { status: statusFilter } : {};
    const { data } = await api.get('/super/reports', { params });
    setReports(data.reports || []);
  }

  useEffect(() => {
    load();
  }, [statusFilter]);

  async function resolve(id, status) {
    await api.patch(`/super/reports/${id}`, { status });
    await load();
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Wrong-Information Reports</h1>
          <p className="text-xs text-slate-600 mt-0.5">
            Verifying a report reduces the hospital&apos;s trust score by 10 points.
          </p>
        </div>

        <div className="flex items-center gap-1.5 bg-white border border-slate-200 p-1 rounded-xl">
          {FILTERS.map((f) => (
            <button
              key={f || 'all'}
              type="button"
              onClick={() => setStatusFilter(f)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold capitalize transition ${
                statusFilter === f
                  ? 'bg-[#1D4ED8] text-white'
                  : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              {f || 'All'}
            </button>
          ))}
        </div>
      </div>

      {reports.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-2xl p-8 text-center text-sm text-slate-500">
          No reports found for this filter.
        </div>
      ) : (
        <div className="space-y-3">
          {reports.map((r) => (
            <div
              key={r._id}
              className="bg-white border border-slate-200 rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3 shadow-sm"
            >
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-bold text-slate-900">{r.hospital_id?.name}</span>
                  <span className="text-xs font-semibold text-[#1D4ED8]">
                    Trust: {r.hospital_id?.trust_score}/100
                  </span>
                  <span
                    className={`px-2 py-0.5 rounded-full text-xs font-bold ${
                      r.status === 'open'
                        ? 'bg-amber-100 text-[#B45309]'
                        : r.status === 'verified'
                          ? 'bg-red-100 text-[#DC2626]'
                          : 'bg-slate-200 text-slate-700'
                    }`}
                  >
                    {r.status}
                  </span>
                </div>
                <div className="text-sm text-slate-700">
                  Reason: <strong className="capitalize">{r.reason.replace(/_/g, ' ')}</strong>
                  {r.note ? ` — ${r.note}` : ''}
                </div>
              </div>

              {r.status === 'open' && (
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => resolve(r._id, 'verified')}
                    className="min-h-10 px-3 rounded-xl bg-[#DC2626] text-white text-xs font-bold flex items-center gap-1"
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    <span>Verify (-10 Trust)</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => resolve(r._id, 'dismissed')}
                    className="min-h-10 px-3 rounded-xl border border-slate-300 text-xs font-semibold flex items-center gap-1"
                  >
                    <XCircle className="w-4 h-4" />
                    <span>Dismiss</span>
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
