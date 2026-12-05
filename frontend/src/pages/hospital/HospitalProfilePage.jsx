import { useEffect, useState } from 'react';
import api from '../../services/api';

export default function HospitalProfilePage() {
  const [form, setForm] = useState({ phone: '', emergency_phone: '', address: '', is_24x7: true });
  const [saved, setSaved] = useState(false);

  const [pwForm, setPwForm] = useState({ currentPassword: '', newPassword: '' });
  const [pwMsg, setPwMsg] = useState('');
  const [pwErr, setPwErr] = useState('');

  useEffect(() => {
    api.get('/hospital/profile').then(({ data }) => {
      if (data.hospital) {
        setForm({
          phone: data.hospital.phone || '',
          emergency_phone: data.hospital.emergency_phone || '',
          address: data.hospital.address || '',
          is_24x7: Boolean(data.hospital.is_24x7),
        });
      }
    });
  }, []);

  async function handleSave(e) {
    e.preventDefault();
    setSaved(false);
    await api.patch('/hospital/profile', form);
    setSaved(true);
  }

  async function handlePasswordChange(e) {
    e.preventDefault();
    setPwMsg('');
    setPwErr('');
    try {
      await api.post('/auth/change-password', pwForm);
      setPwMsg('Password changed successfully!');
      setPwForm({ currentPassword: '', newPassword: '' });
    } catch (err) {
      setPwErr(err.response?.data?.error || 'Failed to change password');
    }
  }

  return (
    <div className="space-y-6 max-w-xl">
      <h1 className="text-2xl font-bold text-slate-900">Hospital Profile &amp; Security</h1>

      <form onSubmit={handleSave} className="bg-white border border-slate-200 rounded-xl p-5 space-y-3.5">
        <h2 className="font-bold text-slate-900">Hospital Details</h2>
        {saved && (
          <div className="bg-emerald-50 border border-emerald-200 text-[#15803D] p-3 rounded-lg text-sm font-semibold">
            Profile updated!
          </div>
        )}
        <div>
          <label className="block text-xs font-semibold text-slate-600 mb-1">General Phone</label>
          <input
            type="text"
            required
            value={form.phone}
            onChange={(e) => setForm({ ...form, phone: e.target.value })}
            className="w-full min-h-11 px-3 rounded-lg border border-slate-300 text-sm"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-slate-600 mb-1">Emergency Phone</label>
          <input
            type="text"
            required
            value={form.emergency_phone}
            onChange={(e) => setForm({ ...form, emergency_phone: e.target.value })}
            className="w-full min-h-11 px-3 rounded-lg border border-slate-300 text-sm"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-slate-600 mb-1">Address</label>
          <input
            type="text"
            required
            value={form.address}
            onChange={(e) => setForm({ ...form, address: e.target.value })}
            className="w-full min-h-11 px-3 rounded-lg border border-slate-300 text-sm"
          />
        </div>
        <label className="flex items-center gap-2 text-sm font-semibold">
          <input
            type="checkbox"
            checked={form.is_24x7}
            onChange={(e) => setForm({ ...form, is_24x7: e.target.checked })}
            className="w-4 h-4 accent-[#1D4ED8]"
          />
          <span>Open 24x7</span>
        </label>
        <button
          type="submit"
          className="min-h-12 px-5 rounded-xl bg-[#1D4ED8] text-white font-bold text-sm"
        >
          Save Profile
        </button>
      </form>

      <form onSubmit={handlePasswordChange} className="bg-white border border-slate-200 rounded-xl p-5 space-y-3.5">
        <h2 className="font-bold text-slate-900">Change My Password</h2>
        {pwMsg && (
          <div className="bg-emerald-50 border border-emerald-200 text-[#15803D] p-3 rounded-lg text-sm font-semibold">
            {pwMsg}
          </div>
        )}
        {pwErr && (
          <div className="bg-red-50 border border-red-200 text-[#DC2626] p-3 rounded-lg text-sm font-semibold">
            {pwErr}
          </div>
        )}
        <div>
          <label className="block text-xs font-semibold text-slate-600 mb-1">Current Password</label>
          <input
            type="password"
            required
            value={pwForm.currentPassword}
            onChange={(e) => setPwForm({ ...pwForm, currentPassword: e.target.value })}
            className="w-full min-h-11 px-3 rounded-lg border border-slate-300 text-sm"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-slate-600 mb-1">New Password (min 6 chars)</label>
          <input
            type="password"
            required
            minLength={6}
            value={pwForm.newPassword}
            onChange={(e) => setPwForm({ ...pwForm, newPassword: e.target.value })}
            className="w-full min-h-11 px-3 rounded-lg border border-slate-300 text-sm"
          />
        </div>
        <button
          type="submit"
          className="min-h-12 px-5 rounded-xl bg-slate-900 text-white font-bold text-sm"
        >
          Update Password
        </button>
      </form>
    </div>
  );
}
