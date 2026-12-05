import { useEffect, useState } from 'react';
import { UserPlus } from 'lucide-react';
import api from '../../services/api';

export default function SuperUsersPage() {
  const [users, setUsers] = useState([]);
  const [hospitals, setHospitals] = useState([]);
  const [cities, setCities] = useState([]);
  const [form, setForm] = useState({
    name: '',
    email: '',
    phone: '',
    password: '',
    role: 'HOSPITAL_ADMIN',
    hospital_id: '',
  });
  const [error, setError] = useState('');

  async function load() {
    const [uRes, hRes, cRes] = await Promise.all([
      api.get('/super/users'),
      api.get('/super/hospitals'),
      api.get('/super/cities'),
    ]);
    setUsers(uRes.data.users || []);
    setHospitals(hRes.data.hospitals || []);
    setCities(cRes.data.cities || []);
    if (!form.hospital_id && hRes.data.hospitals?.length) {
      setForm((f) => ({ ...f, hospital_id: hRes.data.hospitals[0]._id }));
    }
  }

  useEffect(() => {
    load();
  }, []);

  async function handleCreateUser(e) {
    e.preventDefault();
    setError('');
    try {
      await api.post('/super/users', form);
      setForm((f) => ({ ...f, name: '', email: '', phone: '', password: '' }));
      await load();
    } catch (err) {
      setError(err.response?.data?.error || 'Could not create user');
    }
  }

  async function toggleUser(id) {
    await api.patch(`/super/users/${id}/toggle`);
    await load();
  }

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-slate-900">Users &amp; Cities</h1>

      {/* Create Hospital Admin / Staff */}
      <form onSubmit={handleCreateUser} className="bg-white border border-slate-200 rounded-xl p-4 space-y-3">
        <h2 className="font-bold text-slate-900">Create Hospital Admin Login</h2>
        {error && <p className="text-xs text-[#DC2626] font-semibold">{error}</p>}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <input
            type="text"
            required
            placeholder="Name"
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            className="min-h-10 px-3 rounded-lg border border-slate-300 text-sm"
          />
          <input
            type="email"
            required
            placeholder="Email"
            value={form.email}
            onChange={(e) => setForm({ ...form, email: e.target.value })}
            className="min-h-10 px-3 rounded-lg border border-slate-300 text-sm"
          />
          <input
            type="text"
            required
            placeholder="Phone"
            value={form.phone}
            onChange={(e) => setForm({ ...form, phone: e.target.value })}
            className="min-h-10 px-3 rounded-lg border border-slate-300 text-sm"
          />
          <input
            type="password"
            required
            minLength={6}
            placeholder="Password"
            value={form.password}
            onChange={(e) => setForm({ ...form, password: e.target.value })}
            className="min-h-10 px-3 rounded-lg border border-slate-300 text-sm"
          />
          <select
            value={form.role}
            onChange={(e) => setForm({ ...form, role: e.target.value })}
            className="min-h-10 px-3 rounded-lg border border-slate-300 text-sm"
          >
            <option value="HOSPITAL_ADMIN">HOSPITAL_ADMIN</option>
            <option value="HOSPITAL_STAFF">HOSPITAL_STAFF</option>
          </select>
          <select
            value={form.hospital_id}
            onChange={(e) => setForm({ ...form, hospital_id: e.target.value })}
            className="min-h-10 px-3 rounded-lg border border-slate-300 text-sm"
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
          className="min-h-10 px-4 rounded-lg bg-[#1D4ED8] text-white font-semibold text-sm flex items-center gap-1.5"
        >
          <UserPlus className="w-4 h-4" />
          <span>Create User</span>
        </button>
      </form>

      {/* Cities */}
      <div className="bg-white border border-slate-200 rounded-xl p-4">
        <h2 className="font-bold text-slate-900 mb-2">Active Cities</h2>
        <div className="flex flex-wrap gap-2">
          {cities.map((c) => (
            <span key={c._id} className="px-3 py-1 rounded-full bg-blue-50 text-[#1D4ED8] text-xs font-bold">
              {c.name}, {c.state}
            </span>
          ))}
        </div>
      </div>

      {/* Users Table */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-x-auto">
        <table className="w-full text-sm text-left">
          <thead className="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-600">
            <tr>
              <th className="p-3">User</th>
              <th className="p-3">Role</th>
              <th className="p-3">Hospital</th>
              <th className="p-3 text-right">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {users.map((u) => (
              <tr key={u._id}>
                <td className="p-3">
                  <div className="font-semibold text-slate-900">{u.name}</div>
                  <div className="text-xs text-slate-500">{u.email}</div>
                </td>
                <td className="p-3 text-xs font-bold">{u.role}</td>
                <td className="p-3 text-xs text-slate-600">{u.hospital_id?.name || 'Platform'}</td>
                <td className="p-3 text-right">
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
  );
}
