import { useEffect, useState } from 'react';
import { Trash2, Plus, Settings2, CheckCircle2 } from 'lucide-react';
import api from '../../services/api';

export default function SuperSettingsPage() {
  const [announcements, setAnnouncements] = useState([]);
  const [textEn, setTextEn] = useState('');
  const [textHi, setTextHi] = useState('');

  const [config, setConfig] = useState({
    auto_sync_enabled: true,
    stale_hours_threshold: 6,
    bed_hold_pending_minutes: 5,
    bed_hold_accepted_minutes: 30,
  });
  const [savingCfg, setSavingCfg] = useState(false);
  const [cfgSaved, setCfgSaved] = useState('');

  async function load() {
    const [aRes, sRes] = await Promise.all([
      api.get('/super/announcements'),
      api.get('/super/settings'),
    ]);
    setAnnouncements(aRes.data.announcements || []);
    if (sRes.data.config) {
      setConfig(sRes.data.config);
    }
  }

  useEffect(() => {
    load();
  }, []);

  async function handleSaveConfig(e) {
    e.preventDefault();
    setSavingCfg(true);
    setCfgSaved('');
    try {
      await Promise.all([
        api.patch('/super/settings', {
          key: 'auto_sync_enabled',
          value: Boolean(config.auto_sync_enabled),
        }),
        api.patch('/super/settings', {
          key: 'stale_hours_threshold',
          value: Number(config.stale_hours_threshold),
        }),
        api.patch('/super/settings', {
          key: 'bed_hold_pending_minutes',
          value: Number(config.bed_hold_pending_minutes),
        }),
        api.patch('/super/settings', {
          key: 'bed_hold_accepted_minutes',
          value: Number(config.bed_hold_accepted_minutes),
        }),
      ]);
      setCfgSaved('Platform settings updated.');
    } finally {
      setSavingCfg(false);
    }
  }

  async function handleAdd(e) {
    e.preventDefault();
    await api.post('/super/announcements', { text_en: textEn, text_hi: textHi, active: true });
    setTextEn('');
    setTextHi('');
    await load();
  }

  async function handleDelete(id) {
    await api.delete(`/super/announcements/${id}`);
    await load();
  }

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Settings &amp; Announcements</h1>
        <p className="text-xs text-slate-500 mt-0.5">
          Configure automated hospital sync, stale alerts, bed-hold timers, and public notices
        </p>
      </div>

      {/* Platform System Config */}
      <form
        onSubmit={handleSaveConfig}
        className="bg-white border border-blue-200 rounded-2xl p-5 space-y-4 shadow-sm"
      >
        <div className="flex items-center gap-2">
          <Settings2 className="w-5 h-5 text-[#1D4ED8]" />
          <h2 className="font-bold text-slate-900">Platform Configuration</h2>
        </div>

        {cfgSaved && (
          <div className="bg-emerald-50 border border-emerald-200 text-emerald-700 rounded-xl px-3 py-2 text-xs font-semibold flex items-center gap-1.5">
            <CheckCircle2 className="w-4 h-4" />
            <span>{cfgSaved}</span>
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">
              Stale Threshold (Hours)
            </label>
            <input
              type="number"
              min={1}
              max={72}
              value={config.stale_hours_threshold}
              onChange={(e) =>
                setConfig({ ...config, stale_hours_threshold: Number(e.target.value) })
              }
              className="w-full min-h-10 px-3 rounded-xl border border-slate-300 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">
              Pending Hold Expiry (Min)
            </label>
            <input
              type="number"
              min={1}
              max={60}
              value={config.bed_hold_pending_minutes}
              onChange={(e) =>
                setConfig({ ...config, bed_hold_pending_minutes: Number(e.target.value) })
              }
              className="w-full min-h-10 px-3 rounded-xl border border-slate-300 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">
              Accepted Hold Expiry (Min)
            </label>
            <input
              type="number"
              min={5}
              max={180}
              value={config.bed_hold_accepted_minutes}
              onChange={(e) =>
                setConfig({ ...config, bed_hold_accepted_minutes: Number(e.target.value) })
              }
              className="w-full min-h-10 px-3 rounded-xl border border-slate-300 text-sm"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <label className="flex items-center gap-2 text-sm font-semibold text-slate-800">
            <input
              type="checkbox"
              checked={Boolean(config.auto_sync_enabled)}
              onChange={(e) => setConfig({ ...config, auto_sync_enabled: e.target.checked })}
              className="w-4 h-4 accent-[#1D4ED8]"
            />
            <span>Enable Daily OpenStreetMap Directory Auto-Sync</span>
          </label>
          <button
            type="submit"
            disabled={savingCfg}
            className="min-h-10 px-5 rounded-xl bg-[#1D4ED8] hover:bg-blue-700 text-white font-semibold text-sm disabled:opacity-60"
          >
            {savingCfg ? 'Saving...' : 'Save Settings'}
          </button>
        </div>
      </form>

      {/* Public Announcements */}
      <form
        onSubmit={handleAdd}
        className="bg-white border border-slate-200 rounded-2xl p-5 space-y-3 shadow-sm"
      >
        <h2 className="font-bold text-slate-900">New Public Announcement</h2>
        <input
          type="text"
          required
          value={textEn}
          onChange={(e) => setTextEn(e.target.value)}
          placeholder="Announcement in English"
          className="w-full min-h-10 px-3 rounded-xl border border-slate-300 text-sm"
        />
        <input
          type="text"
          required
          value={textHi}
          onChange={(e) => setTextHi(e.target.value)}
          placeholder="Announcement in Hindi"
          className="w-full min-h-10 px-3 rounded-xl border border-slate-300 text-sm"
        />
        <button
          type="submit"
          className="min-h-10 px-4 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-semibold text-sm flex items-center gap-1.5"
        >
          <Plus className="w-4 h-4" />
          <span>Publish Announcement</span>
        </button>
      </form>

      <div className="space-y-2.5">
        {announcements.map((a) => (
          <div
            key={a._id}
            className="bg-white border border-slate-200 rounded-2xl p-4 flex items-start justify-between gap-3 shadow-sm"
          >
            <div className="text-sm space-y-1">
              <div className="font-semibold text-slate-900">{a.text_en}</div>
              <div className="text-slate-600">{a.text_hi}</div>
            </div>
            <button
              type="button"
              onClick={() => handleDelete(a._id)}
              className="p-2 rounded-lg text-[#DC2626] hover:bg-red-50"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
