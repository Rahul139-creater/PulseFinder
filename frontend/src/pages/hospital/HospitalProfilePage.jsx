import { useEffect, useState } from 'react';
import api from '../../services/api';

export default function HospitalProfilePage() {
  const [form, setForm] = useState({ slug: '', phone: '', emergency_phone: '', address: '', is_24x7: true });
  const [saved, setSaved] = useState(false);

  const [pwForm, setPwForm] = useState({ currentPassword: '', newPassword: '' });
  const [pwMsg, setPwMsg] = useState('');
  const [pwErr, setPwErr] = useState('');

  const [integration, setIntegration] = useState(null);
  const [newApiKey, setNewApiKey] = useState('');
  const [keyLoading, setKeyLoading] = useState(false);

  useEffect(() => {
    api.get('/hospital/profile').then(({ data }) => {
      if (data.hospital) {
        setForm({
          slug: data.hospital.slug || '',
          phone: data.hospital.phone || '',
          emergency_phone: data.hospital.emergency_phone || '',
          address: data.hospital.address || '',
          is_24x7: Boolean(data.hospital.is_24x7),
        });
      }
    });
    api.get('/hospital/integration').then(({ data }) => {
      setIntegration(data.integration || null);
    }).catch(() => {});
  }, []);

  async function handleGenerateKey() {
    setKeyLoading(true);
    setNewApiKey('');
    try {
      const { data } = await api.post('/hospital/integration/key');
      setIntegration(data.integration);
      setNewApiKey(data.apiKey);
    } finally {
      setKeyLoading(false);
    }
  }

  async function handleToggleIntegration() {
    if (!integration) return;
    const { data } = await api.patch('/hospital/integration/toggle', {
      enabled: !integration.enabled,
    });
    setIntegration(data.integration);
  }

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

      {/* Real-Time HMS Webhook Sync Card */}
      <div className="bg-white border border-blue-200 rounded-xl p-5 space-y-3.5">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h2 className="font-bold text-slate-900">HMS Real-Time Sync Webhook</h2>
            <p className="text-xs text-slate-500">
              Push live bed &amp; blood counts directly from your Hospital Management System.
            </p>
          </div>
          {integration && (
            <button
              type="button"
              onClick={handleToggleIntegration}
              className={`px-3 py-1 rounded-full text-xs font-bold ${
                integration.enabled
                  ? 'bg-emerald-100 text-emerald-700'
                  : 'bg-slate-200 text-slate-700'
              }`}
            >
              {integration.enabled ? 'Enabled' : 'Disabled'}
            </button>
          )}
        </div>

        {integration && (
          <div className="text-xs text-slate-600 bg-slate-50 border border-slate-200 rounded-lg p-3 space-y-1">
            <div>
              Key Prefix: <code className="font-mono font-bold">{integration.key_prefix}...</code>
            </div>
            <div>
              Total Pushes: <strong>{integration.push_count || 0}</strong>{' '}
              {integration.last_push_at &&
                `• Last Push: ${new Date(integration.last_push_at).toLocaleString()}`}
            </div>
          </div>
        )}

        {newApiKey && (
          <div className="bg-amber-50 border border-amber-200 rounded-lg p-3 space-y-1">
            <div className="text-xs font-bold text-amber-800">
              Copy this API key now (shown only once):
            </div>
            <code className="block text-xs font-mono break-all text-slate-900 bg-white p-2 rounded border border-amber-200">
              {newApiKey}
            </code>
          </div>
        )}

        <button
          type="button"
          onClick={handleGenerateKey}
          disabled={keyLoading}
          className="min-h-11 px-4 rounded-xl bg-[#1D4ED8] text-white font-bold text-sm disabled:opacity-60"
        >
          {keyLoading
            ? 'Generating...'
            : integration
              ? 'Rotate HMS API Key'
              : 'Generate HMS API Key'}
        </button>

        <pre className="text-[11px] bg-slate-900 text-slate-100 rounded-lg p-3 overflow-x-auto">
{`POST /api/integrations/hospital-sync
x-api-key: <your_pf_hms_key>
{
  "resources": { "icu": { "total": 20, "available": 8 } },
  "bloodStock": [{ "group": "O+", "component": "whole_blood", "units": 14 }]
}`}
        </pre>
      </div>
    </div>
  );
}
