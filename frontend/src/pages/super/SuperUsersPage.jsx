import { useEffect, useState } from 'react';
import { UserPlus, MapPin, Search } from 'lucide-react';
import api from '../../services/api';

export default function SuperUsersPage() {
  const [users, setUsers] = useState([]);
  const [hospitals, setHospitals] = useState([]);
  const [cities, setCities] = useState([]);
  const [q, setQ] = useState('');
  const [roleFilter, setRoleFilter] = useState('');

  const [form, setForm] = useState({
    name: '',
    email: '',
    phone: '',
    password: '',
    role: 'HOSPITAL_ADMIN',
    hospital_id: '',
  });
  const [error, setError] = useState('');

  const [cityForm, setCityForm] = useState({ name: '', state: '', lat: '28.6139', lng: '77.2090' });
  const [cityErr, setCityErr] = useState('');

  async function loadUsers() {
    const params = {};
    if (q.trim()) params.q = q.trim();
    if (roleFilter) params.role = roleFilter;
    const { data } = await api.get('/super/users', { params });
    setUsers(data.users || []);
  }

  async function loadMeta() {
    const [hRes, cRes] = await Promise.all([
      api.get('/super/hospitals'),
      api.get('/super/cities'),
    ]);
    setHospitals(hRes.data.hospitals || []);
    setCities(cRes.data.cities || []);
    if (!form.hospital_id && hRes.data.hospitals?.length) {
      setForm((f) => ({ ...f, hospital_id: hRes.data.hospitals[0]._id }));
    }
  }

  useEffect(() => {
    loadMeta();
  }, []);

  useEffect(() => {
    loadUsers();
  }, [q, roleFilter]);

  async function handleCreateUser(e) {
    e.preventDefault();
    setError('');
    try {
      await api.post('/super/users', form);
      setForm((f) => ({ ...f, name: '', email: '', phone: '', password: '' }));
      await loadUsers();
    } catch (err) {
      setError(err.response?.data?.error || 'Could not create user');
    }
  }

  async function toggleUser(id) {
    await api.patch(`/super/users/${id}/toggle`);
    await loadUsers();
  }

  async function handleCreateCity(e) {
    e.preventDefault();
    setCityErr('');
    try {
      await api.post('/super/cities', cityForm);
      setCityForm({ name: '', state: '', lat: '28.6139', lng: '77.2090' });
      await loadMeta();
    } catch (err) {
      setCityErr(err.response?.data?.error || 'Could not add city');
    }
  }

  async function toggleCity(id) {
    await api.patch(`/super/cities/${id}/toggle`);
    await loadMeta();
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Users &amp; Cities</h1>
        <p className="text-xs text-slate-500 mt-0.5">
          Manage hospital staff accounts, public users, and active cities for auto-sync
        </p>
      </div>

      {/* Create Hospital Admin / Staff */}
      <form
        onSubmit={handleCreateUser}
        className="bg-white border border-slate-200 rounded-2xl p-5 space-y-3 shadow-sm"
      >
        <h2 className="font-bold text-slate-900 text-sm">Create Hospital Admin / Staff Login</h2>
        {error && <p className="text-xs text-[#DC2626] font-semibold">{error}</p>}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <input
            type="text"
            required
            placeholder="Name"
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            className="min-h-10 px-3 rounded-xl border border-slate-300 text-sm"
          />
          <input
            type="email"
            required
            placeholder="Email"
            value={form.email}
            onChange={(e) => setForm({ ...form, email: e.target.value })}
            className="min-h-10 px-3 rounded-xl border border-slate-300 text-sm"
          />
          <input
            type="text"
            required
            placeholder="Phone"
            value={form.phone}
            onChange={(e) => setForm({ ...form, phone: e.target.value })}
            className="min-h-10 px-3 rounded-xl border border-slate-300 text-sm"
          />
          <input
            type="password"
            required
            minLength={6}
            placeholder="Password"
            value={form.password}
            onChange={(e) => setForm({ ...form, password: e.target.value })}
            className="min-h-10 px-3 rounded-xl border border-slate-300 text-sm"
          />
          <select
            value={form.role}
            onChange={(e) => setForm({ ...form, role: e.target.value })}
            className="min-h-10 px-3 rounded-xl border border-slate-300 text-sm"
          >
            <option value="HOSPITAL_ADMIN">HOSPITAL_ADMIN</option>
            <option value="HOSPITAL_STAFF">HOSPITAL_STAFF</option>
          </select>
          <select
            value={form.hospital_id}
            onChange={(e) => setForm({ ...form, hospital_id: e.target.value })}
            className="min-h-10 px-3 rounded-xl border border-slate-300 text-sm"
          >
            {hospitals.map((h) => (
              <option key={h._id} value={h._id}>
                {h.name}
              </option>
            ))}
          </select>
        </div>
        <button
          type="submit"
          className="min-h-10 px-4 rounded-xl bg-[#1D4ED8] hover:bg-blue-700 text-white font-semibold text-sm flex items-center gap-1.5"
        >
          <UserPlus className="w-4 h-4" />
          <span>Create User</span>
        </button>
      </form>

      {/* Cities Management */}
      <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4 shadow-sm">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="font-bold text-slate-900 text-sm flex items-center gap-1.5">
              <MapPin className="w-4 h-4 text-[#1D4ED8]" />
              <span>Cities Registry (Auto-Synced Daily)</span>
            </h2>
            <p className="text-xs text-slate-500">Click a city badge to toggle active/inactive sync.</p>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          {cities.map((c) => (
            <button
              key={c._id}
              type="button"
              onClick={() => toggleCity(c._id)}
              className={`px-3 py-1.5 rounded-full text-xs font-bold border transition ${
                c.active
                  ? 'bg-blue-50 text-[#1D4ED8] border-blue-200 hover:bg-blue-100'
                  : 'bg-slate-100 text-slate-500 border-slate-200 line-through'
              }`}
            >
              {c.name}, {c.state}
            </button>
          ))}
        </div>

        <form onSubmit={handleCreateCity} className="grid grid-cols-2 sm:grid-cols-5 gap-2 pt-2 border-t border-slate-100">
          {cityErr && <p className="col-span-full text-xs text-red-600 font-semibold">{cityErr}</p>}
          <input
            type="text"
            required
            placeholder="City (e.g. Jaipur)"
            value={cityForm.name}
            onChange={(e) => setCityForm({ ...cityForm, name: e.target.value })}
            className="min-h-9 px-3 rounded-xl border border-slate-300 text-xs"
          />
          <input
            type="text"
            required
            placeholder="State (e.g. Rajasthan)"
            value={cityForm.state}
            onChange={(e) => setCityForm({ ...cityForm, state: e.target.value })}
            className="min-h-9 px-3 rounded-xl border border-slate-300 text-xs"
          />
          <input
            type="number"
            step="any"
            required
            placeholder="Lat"
            value={cityForm.lat}
            onChange={(e) => setCityForm({ ...cityForm, lat: e.target.value })}
            className="min-h-9 px-3 rounded-xl border border-slate-300 text-xs"
          />
          <input
            type="number"
            step="any"
            required
            placeholder="Lng"
            value={cityForm.lng}
            onChange={(e) => setCityForm({ ...cityForm, lng: e.target.value })}
            className="min-h-9 px-3 rounded-xl border border-slate-300 text-xs"
          />
          <button
            type="submit"
            className="min-h-9 px-3 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold"
          >
            + Add City
          </button>
        </form>
      </div>

      {/* Users Search + Table */}
      <div className="space-y-3">
        <div className="bg-white border border-slate-200 rounded-2xl p-3 flex flex-wrap gap-3 shadow-sm">
          <div className="relative flex-1 min-w-52">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search user name or email..."
              className="w-full min-h-10 pl-9 pr-3 rounded-xl border border-slate-300 text-sm"
            />
          </div>
          <select
            value={roleFilter}
            onChange={(e) => setRoleFilter(e.target.value)}
            className="min-h-10 px-3 rounded-xl border border-slate-300 text-sm font-medium"
          >
            <option value="">All Roles</option>
            <option value="HOSPITAL_ADMIN">HOSPITAL_ADMIN</option>
            <option value="HOSPITAL_STAFF">HOSPITAL_STAFF</option>
            <option value="PUBLIC_USER">PUBLIC_USER</option>
            <option value="SUPER_ADMIN">SUPER_ADMIN</option>
          </select>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl overflow-x-auto shadow-sm">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-600">
              <tr>
                <th className="p-3.5">User</th>
                <th className="p-3.5">Role</th>
                <th className="p-3.5">Hospital</th>
                <th className="p-3.5 text-right">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {users.map((u) => (
                <tr key={u._id} className="hover:bg-slate-50/70">
                  <td className="p-3.5">
                    <div className="font-semibold text-slate-900 flex items-center gap-2">
                      <span>{u.name}</span>
                      {u.emailVerified && (
                        <span className="px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-700 text-[10px] font-bold">
                          Verified
                        </span>
                      )}
                    </div>
                    <div className="text-xs text-slate-500">{u.email}</div>
                  </td>
                  <td className="p-3.5 text-xs font-bold text-slate-700">{u.role}</td>
                  <td className="p-3.5 text-xs text-slate-600">{u.hospital_id?.name || 'Platform'}</td>
                  <td className="p-3.5 text-right">
                    {u.role !== 'SUPER_ADMIN' && (
                      <button
                        type="button"
                        onClick={() => toggleUser(u._id)}
                        className={`px-3 py-1 rounded-lg text-xs font-bold ${
                          u.active ? 'bg-emerald-100 text-[#15803D]' : 'bg-slate-200 text-slate-700'
                        }`}
                      >
                        {u.active ? 'Active' : 'Disabled'}
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
