import { useEffect, useState } from 'react';
import {
  Search,
  CheckCircle2,
  Ban,
  Trash2,
  RefreshCw,
  Globe2,
  Plus,
  X,
  History,
  FileText,
} from 'lucide-react';
import api from '../../services/api';

const EMPTY_HOSPITAL = {
  name: '',
  type: 'private',
  city_id: '',
  address: '',
  pincode: '',
  lat: '28.6139',
  lng: '77.2090',
  phone: '',
  emergency_phone: '',
  is_24x7: true,
  status: 'approved',
};

export default function SuperHospitalsPage() {
  const [hospitals, setHospitals] = useState([]);
  const [cities, setCities] = useState([]);
  const [q, setQ] = useState('');
  const [statusFilter, setStatusFilter] = useState('');

  const [syncCity, setSyncCity] = useState('');
  const [syncState, setSyncState] = useState('India');
  const [syncing, setSyncing] = useState(false);
  const [syncStatus, setSyncStatus] = useState(null);
  const [showRuns, setShowRuns] = useState(false);
  const [syncMsg, setSyncMsg] = useState('');
  const [syncErr, setSyncErr] = useState('');

  const [showAdd, setShowAdd] = useState(false);
  const [form, setForm] = useState(EMPTY_HOSPITAL);
  const [creating, setCreating] = useState(false);
  const [createErr, setCreateErr] = useState('');
  const [docPreview, setDocPreview] = useState(null);
  const [docLoading, setDocLoading] = useState(false);

  async function openDocPreview(hospitalId) {
    setDocLoading(true);
    try {
      const { data } = await api.get(`/super/hospitals/${hospitalId}/document`);
      setDocPreview({ ...data, hospitalId });
    } catch (err) {
      alert(err.response?.data?.error || 'Could not load verification document');
    } finally {
      setDocLoading(false);
    }
  }

  async function load() {
    const params = {};
    if (q) params.q = q;
    if (statusFilter) params.status = statusFilter;
    const { data } = await api.get('/super/hospitals', { params });
    setHospitals(data.hospitals || []);
  }

  async function loadSyncStatus() {
    try {
      const { data } = await api.get('/super/sync/status');
      setSyncStatus(data);
    } catch {
      // Ignore
    }
  }

  async function loadCities() {
    try {
      const { data } = await api.get('/super/cities');
      const list = data.cities || [];
      setCities(list);
      if (list.length > 0 && !form.city_id) {
        setForm((f) => ({ ...f, city_id: list[0]._id }));
      }
    } catch {
      // Ignore
    }
  }

  useEffect(() => {
    load();
  }, [q, statusFilter]);

  useEffect(() => {
    loadSyncStatus();
    loadCities();
  }, []);

  async function handleRunSync(e) {
    e.preventDefault();
    setSyncing(true);
    setSyncMsg('');
    setSyncErr('');
    try {
      const payload = syncCity.trim()
        ? { cityName: syncCity.trim(), state: syncState.trim() || 'India', limit: 100 }
        : { limit: 100 };
      const { data } = await api.post('/super/sync/run', payload);
      const runSummary = data.runs?.[0]
        ? `${data.runs[0].city_name}: fetched ${data.runs[0].fetched_count}, added ${data.runs[0].inserted_count}, updated ${data.runs[0].updated_count}`
        : `Synced ${data.results?.length || 0} active cities`;
      setSyncMsg(runSummary);
      await Promise.all([load(), loadSyncStatus()]);
    } catch (err) {
      setSyncErr(err.response?.data?.error || 'Sync failed');
    } finally {
      setSyncing(false);
    }
  }

  async function handleCreateHospital(e) {
    e.preventDefault();
    setCreating(true);
    setCreateErr('');
    try {
      await api.post('/super/hospitals', form);
      setShowAdd(false);
      setForm((f) => ({ ...EMPTY_HOSPITAL, city_id: f.city_id }));
      await load();
    } catch (err) {
      setCreateErr(err.response?.data?.error || 'Failed to add hospital');
    } finally {
      setCreating(false);
    }
  }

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
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Hospitals Management</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Approve, suspend, manually onboard, or auto-sync hospitals across India
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowAdd(true)}
          className="min-h-10 px-4 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold flex items-center gap-1.5 shadow-sm"
        >
          <Plus className="w-4 h-4" />
          <span>Add Hospital</span>
        </button>
      </div>

      {/* Live Hospital Directory Sync (OpenStreetMap) */}
      <div className="bg-white border border-blue-200 rounded-2xl p-4 space-y-3 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-blue-50 text-[#1D4ED8] flex items-center justify-center">
              <Globe2 className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-bold text-slate-900 text-sm">
                Live Hospital Directory Auto-Sync (OpenStreetMap)
              </h2>
              <p className="text-xs text-slate-500">
                Fetch real hospitals for any city across India or sync all active cities on demand.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            {syncStatus && (
              <div className="text-xs text-slate-600 font-medium">
                Synced: <strong>{syncStatus.syncedHospitalsCount}</strong> • Active Cities:{' '}
                <strong>{syncStatus.activeCitiesCount}</strong>
              </div>
            )}
            <button
              type="button"
              onClick={() => setShowRuns((v) => !v)}
              className="px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold text-slate-600 hover:bg-slate-50 flex items-center gap-1"
            >
              <History className="w-3.5 h-3.5" />
              <span>{showRuns ? 'Hide History' : 'Sync History'}</span>
            </button>
          </div>
        </div>

        <form onSubmit={handleRunSync} className="flex flex-wrap gap-2">
          <input
            type="text"
            value={syncCity}
            onChange={(e) => setSyncCity(e.target.value)}
            placeholder="City name (leave blank to sync all active cities)"
            className="flex-1 min-w-52 min-h-10 px-3 rounded-xl border border-slate-300 text-sm"
          />
          <input
            type="text"
            value={syncState}
            onChange={(e) => setSyncState(e.target.value)}
            placeholder="State (e.g. Delhi, Maharashtra)"
            className="w-44 min-h-10 px-3 rounded-xl border border-slate-300 text-sm"
          />
          <button
            type="submit"
            disabled={syncing}
            className="min-h-10 px-4 rounded-xl bg-[#1D4ED8] hover:bg-blue-700 text-white text-sm font-semibold flex items-center gap-1.5 disabled:opacity-60"
          >
            <RefreshCw className={`w-4 h-4 ${syncing ? 'animate-spin' : ''}`} />
            <span>{syncing ? 'Syncing...' : syncCity.trim() ? 'Sync City' : 'Sync All Cities'}</span>
          </button>
        </form>

        {syncMsg && (
          <div className="text-xs font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-xl px-3 py-2">
            {syncMsg}
          </div>
        )}
        {syncErr && (
          <div className="text-xs font-semibold text-red-700 bg-red-50 border border-red-200 rounded-xl px-3 py-2">
            {syncErr}
          </div>
        )}

        {showRuns && syncStatus?.runs?.length > 0 && (
          <div className="border-t border-slate-100 pt-3 overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="text-slate-500 uppercase bg-slate-50">
                <tr>
                  <th className="p-2">Started</th>
                  <th className="p-2">City</th>
                  <th className="p-2">Trigger</th>
                  <th className="p-2">Status</th>
                  <th className="p-2">Fetched / New / Updated</th>
                  <th className="p-2">Duration</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {syncStatus.runs.map((r) => (
                  <tr key={r._id}>
                    <td className="p-2 text-slate-500">{new Date(r.started_at).toLocaleString()}</td>
                    <td className="p-2 font-semibold text-slate-800">{r.city_name}</td>
                    <td className="p-2 uppercase">{r.trigger}</td>
                    <td className="p-2">
                      <span
                        className={`px-2 py-0.5 rounded-full font-bold ${
                          r.status === 'completed'
                            ? 'bg-emerald-100 text-emerald-700'
                            : r.status === 'failed'
                              ? 'bg-red-100 text-red-700'
                              : 'bg-blue-100 text-blue-700'
                        }`}
                      >
                        {r.status}
                      </span>
                    </td>
                    <td className="p-2">
                      {r.fetched_count} / +{r.inserted_count} / {r.updated_count}
                    </td>
                    <td className="p-2 text-slate-500">{r.duration_ms}ms</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Filters */}
      <div className="bg-white border border-slate-200 rounded-2xl p-3 flex flex-wrap gap-3 shadow-sm">
        <div className="relative flex-1 min-w-52">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search hospital name..."
            className="w-full min-h-10 pl-9 pr-3 rounded-xl border border-slate-300 text-sm"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="min-h-10 px-3 rounded-xl border border-slate-300 text-sm font-medium"
        >
          <option value="">All Statuses</option>
          <option value="approved">Approved</option>
          <option value="pending">Pending</option>
          <option value="suspended">Suspended</option>
        </select>
      </div>

      {/* Table */}
      <div className="bg-white border border-slate-200 rounded-2xl overflow-x-auto shadow-sm">
        <table className="w-full text-sm text-left">
          <thead className="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-600">
            <tr>
              <th className="p-3.5">Hospital</th>
              <th className="p-3.5">City</th>
              <th className="p-3.5">Type / Source</th>
              <th className="p-3.5">Status</th>
              <th className="p-3.5">Trust</th>
              <th className="p-3.5 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {hospitals.map((h) => (
              <tr key={h._id} className="hover:bg-slate-50/70">
                <td className="p-3.5">
                  <div className="font-bold text-slate-900">{h.name}</div>
                  <div className="text-xs text-slate-500">
                    {h.address} ({h.pincode})
                  </div>
                  {h.registration_number && (
                    <div className="text-[11px] font-mono text-blue-700 mt-0.5">
                      Reg: {h.registration_number}
                      {h.submitted_by?.email ? ` • by ${h.submitted_by.email}` : ''}
                    </div>
                  )}
                </td>
                <td className="p-3.5 text-xs text-slate-600">{h.city_id?.name || '-'}</td>
                <td className="p-3.5">
                  <div className="capitalize text-xs font-semibold text-slate-800">{h.type}</div>
                  {h.external_source && (
                    <span className="inline-block mt-0.5 px-1.5 py-0.5 rounded bg-blue-50 text-blue-700 text-[10px] font-bold uppercase">
                      {h.external_source}
                    </span>
                  )}
                </td>
                <td className="p-3.5">
                  <span
                    className={`px-2.5 py-0.5 rounded-full text-xs font-bold ${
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
                <td className="p-3.5 font-semibold">{h.trust_score}</td>
                <td className="p-3.5">
                  <div className="flex justify-end gap-2">
                    {h.verification_doc?.file_name && (
                      <button
                        type="button"
                        disabled={docLoading}
                        onClick={() => openDocPreview(h._id)}
                        className="px-2.5 py-1.5 rounded-lg bg-blue-50 text-[#1D4ED8] border border-blue-200 text-xs font-semibold flex items-center gap-1 hover:bg-blue-100"
                      >
                        <FileText className="w-3.5 h-3.5" />
                        <span>View Doc</span>
                      </button>
                    )}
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

      {/* Add Hospital Modal */}
      {showAdd && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-2xl w-full max-w-lg p-6 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-slate-900">Add New Hospital</h2>
              <button
                type="button"
                onClick={() => setShowAdd(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {createErr && (
              <div className="bg-red-50 border border-red-200 text-red-700 rounded-xl p-3 text-xs font-semibold">
                {createErr}
              </div>
            )}

            <form onSubmit={handleCreateHospital} className="space-y-3">
              <input
                type="text"
                required
                placeholder="Hospital Name"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                className="w-full min-h-10 px-3 rounded-xl border border-slate-300 text-sm"
              />
              <div className="grid grid-cols-2 gap-3">
                <select
                  value={form.type}
                  onChange={(e) => setForm({ ...form, type: e.target.value })}
                  className="min-h-10 px-3 rounded-xl border border-slate-300 text-sm"
                >
                  <option value="private">Private</option>
                  <option value="government">Government</option>
                  <option value="trust">Trust</option>
                </select>
                <select
                  required
                  value={form.city_id}
                  onChange={(e) => setForm({ ...form, city_id: e.target.value })}
                  className="min-h-10 px-3 rounded-xl border border-slate-300 text-sm"
                >
                  {cities.map((c) => (
                    <option key={c._id} value={c._id}>
                      {c.name}, {c.state}
                    </option>
                  ))}
                </select>
              </div>
              <input
                type="text"
                required
                placeholder="Full Address"
                value={form.address}
                onChange={(e) => setForm({ ...form, address: e.target.value })}
                className="w-full min-h-10 px-3 rounded-xl border border-slate-300 text-sm"
              />
              <div className="grid grid-cols-3 gap-3">
                <input
                  type="text"
                  required
                  placeholder="Pincode"
                  value={form.pincode}
                  onChange={(e) => setForm({ ...form, pincode: e.target.value })}
                  className="min-h-10 px-3 rounded-xl border border-slate-300 text-sm"
                />
                <input
                  type="number"
                  step="any"
                  required
                  placeholder="Latitude"
                  value={form.lat}
                  onChange={(e) => setForm({ ...form, lat: e.target.value })}
                  className="min-h-10 px-3 rounded-xl border border-slate-300 text-sm"
                />
                <input
                  type="number"
                  step="any"
                  required
                  placeholder="Longitude"
                  value={form.lng}
                  onChange={(e) => setForm({ ...form, lng: e.target.value })}
                  className="min-h-10 px-3 rounded-xl border border-slate-300 text-sm"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <input
                  type="text"
                  required
                  placeholder="General Phone"
                  value={form.phone}
                  onChange={(e) => setForm({ ...form, phone: e.target.value })}
                  className="min-h-10 px-3 rounded-xl border border-slate-300 text-sm"
                />
                <input
                  type="text"
                  required
                  placeholder="Emergency Phone"
                  value={form.emergency_phone}
                  onChange={(e) => setForm({ ...form, emergency_phone: e.target.value })}
                  className="min-h-10 px-3 rounded-xl border border-slate-300 text-sm"
                />
              </div>
              <div className="flex items-center justify-between pt-1">
                <label className="flex items-center gap-2 text-sm font-semibold">
                  <input
                    type="checkbox"
                    checked={form.is_24x7}
                    onChange={(e) => setForm({ ...form, is_24x7: e.target.checked })}
                    className="w-4 h-4 accent-[#1D4ED8]"
                  />
                  <span>Open 24x7</span>
                </label>
                <select
                  value={form.status}
                  onChange={(e) => setForm({ ...form, status: e.target.value })}
                  className="min-h-9 px-3 rounded-lg border border-slate-300 text-xs font-semibold"
                >
                  <option value="approved">Approved</option>
                  <option value="pending">Pending</option>
                </select>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAdd(false)}
                  className="min-h-10 px-4 rounded-xl border border-slate-300 text-sm font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={creating}
                  className="min-h-10 px-5 rounded-xl bg-[#1D4ED8] text-white text-sm font-bold disabled:opacity-60"
                >
                  {creating ? 'Creating...' : 'Create Hospital'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Verification Document Preview Modal */}
      {docPreview && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-2xl w-full max-w-2xl p-6 space-y-4 shadow-2xl">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="text-lg font-bold text-slate-900">
                  Verification Document — {docPreview.hospital_name}
                </h2>
                <p className="text-xs text-slate-600 mt-0.5">
                  Reg No: <strong className="font-mono">{docPreview.registration_number}</strong>
                  {docPreview.submitted_by?.email
                    ? ` • Submitted by ${docPreview.submitted_by.name} (${docPreview.submitted_by.email})`
                    : ''}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setDocPreview(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {docPreview.verification_doc?.verified_checks?.length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {docPreview.verification_doc.verified_checks.map((chk) => (
                  <span
                    key={chk}
                    className="px-2.5 py-0.5 rounded-full bg-emerald-50 text-[#15803D] border border-emerald-200 text-xs font-semibold"
                  >
                    ✓ {chk}
                  </span>
                ))}
              </div>
            )}

            <div className="border border-slate-200 rounded-xl overflow-hidden bg-slate-100 h-96 flex items-center justify-center">
              {docPreview.verification_doc?.mime_type === 'application/pdf' ? (
                <iframe
                  src={docPreview.verification_doc.data_url}
                  title="Hospital Verification PDF"
                  className="w-full h-full"
                />
              ) : (
                <img
                  src={docPreview.verification_doc?.data_url}
                  alt="Hospital Verification Certificate"
                  className="max-h-full max-w-full object-contain"
                />
              )}
            </div>

            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setDocPreview(null)}
                className="min-h-10 px-4 rounded-xl border border-slate-300 text-sm font-semibold"
              >
                Close
              </button>
              <button
                type="button"
                onClick={async () => {
                  await changeStatus(docPreview.hospitalId, 'approved');
                  setDocPreview(null);
                }}
                className="min-h-10 px-5 rounded-xl bg-[#15803D] text-white text-sm font-bold"
              >
                Approve Hospital
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
