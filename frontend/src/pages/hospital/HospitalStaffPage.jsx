import { useEffect, useState } from 'react';
import { UserPlus, Trash2 } from 'lucide-react';
import api from '../../services/api';

export default function HospitalStaffPage() {
  const [staff, setStaff] = useState([]);
  const [form, setForm] = useState({ name: '', email: '', phone: '', password: '' });
  const [error, setError] = useState('');

  async function load() {
    const { data } = await api.get('/hospital/staff');
    setStaff(data.staff || []);
  }

  useEffect(() => {
    load();
  }, []);

  async function handleAdd(e) {
    e.preventDefault();
    setError('');
    try {
      await api.post('/hospital/staff', form);
      setForm({ name: '', email: '', phone: '', password: '' });
      await load();
    } catch (err) {
      setError(err.response?.data?.error || 'Could not add staff');
    }
  }

  async function handleToggle(id) {
    await api.patch(`/hospital/staff/${id}`);
    await load();
  }

  async function handleDelete(id) {
    await api.delete(`/hospital/staff/${id}`);
    setStaff((prev) => prev.filter((s) => s._id !== id));
  }

  return (
    <div className="space-y-5">
      <h1 className="text-2xl font-bold text-slate-900">Hospital Staff Logins</h1>

      <form onSubmit={handleAdd} className="bg-white border border-slate-200 rounded-xl p-4 space-y-3">
        {error && <p className="text-xs text-[#DC2626] font-semibold">{error}</p>}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <input
            type="text"
            required
            placeholder="Staff Name"
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            className="min-h-11 px-3 rounded-lg border border-slate-300 text-sm"
          />
          <input
            type="email"
            required
            placeholder="Email"
            value={form.email}
            onChange={(e) => setForm({ ...form, email: e.target.value })}
            className="min-h-11 px-3 rounded-lg border border-slate-300 text-sm"
          />
          <input
            type="text"
            required
            placeholder="Phone"
            value={form.phone}
            onChange={(e) => setForm({ ...form, phone: e.target.value })}
            className="min-h-11 px-3 rounded-lg border border-slate-300 text-sm"
          />
          <input
            type="password"
            required
            minLength={6}
            placeholder="Password (min 6 chars)"
            value={form.password}
            onChange={(e) => setForm({ ...form, password: e.target.value })}
            className="min-h-11 px-3 rounded-lg border border-slate-300 text-sm"
          />
        </div>
        <button
          type="submit"
          className="min-h-11 px-4 rounded-xl bg-[#1D4ED8] text-white font-semibold text-sm flex items-center gap-1.5"
        >
          <UserPlus className="w-4 h-4" />
          <span>Add Staff Login</span>
        </button>
      </form>

      <div className="space-y-2.5">
        {staff.map((s) => (
          <div
            key={s._id}
            className="bg-white border border-slate-200 rounded-xl p-4 flex items-center justify-between gap-3"
          >
            <div>
              <div className="font-bold text-slate-900">{s.name}</div>
              <div className="text-xs text-slate-600">
                {s.email} • {s.phone}
              </div>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => handleToggle(s._id)}
                className={`min-h-9 px-3 rounded-lg text-xs font-semibold ${
                  s.active ? 'bg-emerald-50 text-[#15803D]' : 'bg-slate-100 text-slate-600'
                }`}
              >
                {s.active ? 'Active' : 'Disabled'}
              </button>
              <button
                type="button"
                onClick={() => handleDelete(s._id)}
                className="min-h-9 px-2.5 rounded-lg text-[#DC2626] hover:bg-red-50"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
