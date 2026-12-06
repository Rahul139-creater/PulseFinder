import { useEffect, useState } from 'react';
import { Search, RefreshCw } from 'lucide-react';
import api from '../../services/api';

export default function SuperAuditPage() {
  const [logs, setLogs] = useState([]);
  const [q, setQ] = useState('');
  const [loading, setLoading] = useState(false);

  async function load() {
    setLoading(true);
    try {
      const params = q.trim() ? { q: q.trim() } : {};
      const res = await api.get('/super/audit-logs', { params });
      setLogs(res.data.logs || []);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, [q]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Audit Logs</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Immutable security &amp; operational activity trail across hospitals and admins
          </p>
        </div>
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

      <div className="bg-white border border-slate-200 rounded-2xl p-3 shadow-sm">
        <div className="relative max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Filter by action or entity (e.g. super.sync, hospital)..."
            className="w-full min-h-10 pl-9 pr-3 rounded-xl border border-slate-300 text-sm"
          />
        </div>
      </div>

      <div className="bg-white border border-slate-200 rounded-2xl overflow-x-auto shadow-sm">
        <table className="w-full text-sm text-left">
          <thead className="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-600">
            <tr>
              <th className="p-3.5">Time</th>
              <th className="p-3.5">Actor</th>
              <th className="p-3.5">Action</th>
              <th className="p-3.5">Entity</th>
              <th className="p-3.5">Changes</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 text-xs">
            {logs.map((l) => (
              <tr key={l._id} className="hover:bg-slate-50/70">
                <td className="p-3.5 whitespace-nowrap text-slate-500">
                  {new Date(l.created_at).toLocaleString()}
                </td>
                <td className="p-3.5 font-semibold">{l.actor_id?.email || 'System'}</td>
                <td className="p-3.5">
                  <span className="px-2 py-0.5 rounded bg-blue-50 text-[#1D4ED8] font-mono font-semibold">
                    {l.action}
                  </span>
                </td>
                <td className="p-3.5 text-slate-700">{l.entity}</td>
                <td className="p-3.5 font-mono text-slate-600 max-w-xs truncate">
                  {JSON.stringify(l.after || l.before)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
