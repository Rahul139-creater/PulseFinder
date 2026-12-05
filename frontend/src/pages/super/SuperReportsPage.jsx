import { useEffect, useState } from 'react';
import { CheckCircle2, XCircle } from 'lucide-react';
import api from '../../services/api';

export default function SuperReportsPage() {
  const [reports, setReports] = useState([]);

  async function load() {
    const { data } = await api.get('/super/reports');
    setReports(data.reports || []);
  }

  useEffect(() => {
    load();
  }, []);

  async function resolve(id, status) {
    await api.patch(`/super/reports/${id}`, { status });
    await load();
  }

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Wrong-Information Reports</h1>
        <p className="text-xs text-slate-600">
          Verifying a report reduces the hospital&apos;s trust score by 10 points.
        </p>
      </div>

      <div className="space-y-3">
        {reports.map((r) => (
          <div
            key={r._id}
            className="bg-white border border-slate-200 rounded-xl p-4 flex flex-wrap items-center justify-between gap-3"
          >
            <div className="space-y-1">
              <div className="flex items-center gap-2">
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
                  className="min-h-10 px-3 rounded-lg bg-[#DC2626] text-white text-xs font-bold flex items-center gap-1"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  <span>Verify (-10 Trust)</span>
                </button>
                <button
                  type="button"
                  onClick={() => resolve(r._id, 'dismissed')}
                  className="min-h-10 px-3 rounded-lg border border-slate-300 text-xs font-semibold flex items-center gap-1"
                >
                  <XCircle className="w-4 h-4" />
                  <span>Dismiss</span>
                </button>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
