import { useEffect, useState } from 'react';
import api from '../../services/api';

export default function SuperAuditPage() {
  const [logs, setLogs] = useState([]);

  useEffect(() => {
    api.get('/super/audit-logs').then((res) => setLogs(res.data.logs || []));
  }, []);

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold text-slate-900">Audit Logs</h1>
      <div className="bg-white border border-slate-200 rounded-xl overflow-x-auto">
        <table className="w-full text-sm text-left">
          <thead className="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-600">
            <tr>
              <th className="p-3">Time</th>
              <th className="p-3">Actor</th>
              <th className="p-3">Action</th>
              <th className="p-3">Entity</th>
              <th className="p-3">Changes</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 text-xs">
            {logs.map((l) => (
              <tr key={l._id}>
                <td className="p-3 whitespace-nowrap text-slate-500">
                  {new Date(l.created_at).toLocaleString()}
                </td>
                <td className="p-3 font-semibold">{l.actor_id?.email || 'System'}</td>
                <td className="p-3 font-mono text-[#1D4ED8]">{l.action}</td>
                <td className="p-3">{l.entity}</td>
                <td className="p-3 font-mono text-slate-600 max-w-xs truncate">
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
