import { useEffect, useState } from 'react';
import { Search, CheckCircle2, Ban, Trash2 } from 'lucide-react';
import api from '../../services/api';

export default function SuperHospitalsPage() {
  const [hospitals, setHospitals] = useState([]);
  const [q, setQ] = useState('');
  const [statusFilter, setStatusFilter] = useState('');

  async function load() {
    const params = {};
    if (q) params.q = q;
    if (statusFilter) params.status = statusFilter;
    const { data } = await api.get('/super/hospitals', { params });
    setHospitals(data.hospitals || []);
  }

  useEffect(() => {
    load();
  }, [q, statusFilter]);

  async function changeStatus(id, status) {
    if (status === 'suspended' && !window.confirm('Suspend this hospital from public search?')) {
      return;
    }
    await api.patch(`/super/hospitals/${id}/status`, { status });
    await load();
  }

  async function deleteHospital(id, name) {
    if (!window.confirm(`Permanently delete "${name}"?`)) return;
    await api.delete(`/super/hospitals/${id}`);
    await load();
  }

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold text-slate-900">Hospitals Management</h1>

      <div className="bg-white border border-slate-200 rounded-xl p-3 flex flex-wrap gap-3">
        <div className="relative flex-1 min-w-52">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search hospital name..."
            className="w-full min-h-10 pl-9 pr-3 rounded-lg border border-slate-300 text-sm"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="min-h-10 px-3 rounded-lg border border-slate-300 text-sm font-medium"
        >
          <option value="">All Statuses</option>
          <option value="approved">Approved</option>
          <option value="pending">Pending</option>
          <option value="suspended">Suspended</option>
        </select>
      </div>

      <div className="bg-white border border-slate-200 rounded-xl overflow-x-auto">
        <table className="w-full text-sm text-left">
          <thead className="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-600">
            <tr>
              <th className="p-3">Hospital</th>
              <th className="p-3">Type</th>
              <th className="p-3">Status</th>
              <th className="p-3">Trust</th>
              <th className="p-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {hospitals.map((h) => (
              <tr key={h._id} className="hover:bg-slate-50">
                <td className="p-3">
                  <div className="font-bold text-slate-900">{h.name}</div>
                  <div className="text-xs text-slate-500">{h.address}</div>
                </td>
                <td className="p-3 capitalize">{h.type}</td>
                <td className="p-3">
                  <span
                    className={`px-2 py-0.5 rounded-full text-xs font-bold ${
                      h.status === 'approved'
                        ? 'bg-emerald-100 text-[#15803D]'
                        : h.status === 'pending'
                        ? 'bg-amber-100 text-[#B45309]'
                        : 'bg-red-100 text-[#DC2626]'
                    }`}
                  >
                    {h.status}
                  </span>
                </td>
                <td className="p-3 font-semibold">{h.trust_score}</td>
                <td className="p-3">
                  <div className="flex justify-end gap-2">
                    {h.status !== 'approved' && (
                      <button
                        type="button"
                        onClick={() => changeStatus(h._id, 'approved')}
                        className="px-2.5 py-1.5 rounded-lg bg-[#15803D] text-white text-xs font-semibold flex items-center gap-1"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>Approve</span>
                      </button>
                    )}
                    {h.status !== 'suspended' && (
                      <button
                        type="button"
                        onClick={() => changeStatus(h._id, 'suspended')}
                        className="px-2.5 py-1.5 rounded-lg bg-amber-100 text-[#B45309] text-xs font-semibold flex items-center gap-1"
                      >
                        <Ban className="w-3.5 h-3.5" />
                        <span>Suspend</span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => deleteHospital(h._id, h.name)}
                      className="px-2 py-1.5 rounded-lg text-[#DC2626] hover:bg-red-50"
                      title="Delete hospital"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
