import { useEffect, useState } from 'react';
import { Trash2, Plus, Settings2, CheckCircle2 } from 'lucide-react';
import api from '../../services/api';
import { PINCODE_AREAS } from '../../context/LocationContext';

export default function SuperSettingsPage() {
  const [announcements, setAnnouncements] = useState([]);
  const [textEn, setTextEn] = useState('');
  const [textHi, setTextHi] = useState('');
  const [annMsg, setAnnMsg] = useState('');
  const [annErr, setAnnErr] = useState('');
  const [publishingAnn, setPublishingAnn] = useState(false);

  const [config, setConfig] = useState({
    auto_sync_enabled: true,
    stale_hours_threshold: 6,
    bed_hold_pending_minutes: 5,
    bed_hold_accepted_minutes: 30,
    disaster_mode: false,
    disaster_pincode: '',
    disaster_area: '',
  });
  const [disasterModal, setDisasterModal] = useState(false);
  const [dPin, setDPin] = useState('110001');
  const [dArea, setDArea] = useState('Connaught Place, New Delhi');
  const [savingCfg, setSavingCfg] = useState(false);
  const [cfgSaved, setCfgSaved] = useState('');

  async function load() {
    const [aRes, sRes] = await Promise.all([
      api.get('/super/announcements'),
      api.get('/super/settings'),
    ]);
    setAnnouncements(aRes.data.announcements || []);
    const settingsList = sRes.data.settings || [];
    const disasterRow = settingsList.find((x) => x.key === 'disaster_mode');
    const rawD = disasterRow?.value;
    const dEnabled = typeof rawD === 'object' ? Boolean(rawD?.enabled) : Boolean(rawD);
    const dPincode = typeof rawD === 'object' ? rawD?.pincode || '' : '';
    const dAreaVal = typeof rawD === 'object' ? rawD?.area || '' : '';
    if (sRes.data.config) {
      setConfig({
        ...sRes.data.config,
        disaster_mode: dEnabled,
        disaster_pincode: dPincode,
        disaster_area: dAreaVal,
      });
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
        api.patch('/super/settings', {
          key: 'disaster_mode',
          value: Boolean(config.disaster_mode),
        }),
      ]);
      setCfgSaved('Platform settings updated.');
    } finally {
      setSavingCfg(false);
    }
  }

  async function handleAdd(e) {
    e.preventDefault();
    setAnnMsg('');
    setAnnErr('');
    setPublishingAnn(true);
    try {
      await api.post('/super/announcements', {
        text_en: textEn.trim(),
        text_hi: textHi.trim() || textEn.trim(),
        active: true,
      });
      setTextEn('');
      setTextHi('');
      setAnnMsg('Announcement published live to all users across India!');
      await load();
    } catch (err) {
      setAnnErr(err.response?.data?.error || 'Failed to publish announcement');
    } finally {
      setPublishingAnn(false);
    }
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
      {/* Disaster Mode Card */}
      <div className="bg-red-50 border border-red-200 rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-bold text-[#DC2626]">
            Disaster Mode {config.disaster_mode && config.disaster_pincode ? `(${config.disaster_area || ''} ${config.disaster_pincode})` : ''}
          </h2>
          <p className="text-xs text-slate-700">
            Targets a specific pincode zone and broadcasts live bed/oxygen capacity to hospitals &amp; public.
          </p>
        </div>
        {config.disaster_mode ? (
          <button
            type="button"
            onClick={async () => {
              const payload = { enabled: false, pincode: '', area: '' };
              setConfig((c) => ({ ...c, disaster_mode: false, disaster_pincode: '', disaster_area: '' }));
              await api.patch('/super/settings', { key: 'disaster_mode', value: payload });
            }}
            className="min-h-11 px-5 rounded-xl font-bold text-sm bg-[#DC2626] text-white"
          >
            Disaster Mode: ON (Turn Off)
          </button>
        ) : (
          <button
            type="button"
            onClick={() => setDisasterModal(true)}
            className="min-h-11 px-5 rounded-xl font-bold text-sm bg-white border border-red-300 text-[#DC2626]"
          >
            Turn ON Disaster Mode
          </button>
        )}
      </div>

      {disasterModal && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              const cleanPin = dPin.trim();
              if (!/^\d{6}$/.test(cleanPin)) return;
              const areaName = dArea.trim() || PINCODE_AREAS[cleanPin] || `Pincode ${cleanPin}`;
              const payload = { enabled: true, pincode: cleanPin, area: areaName };
              await api.patch('/super/settings', { key: 'disaster_mode', value: payload });
              setConfig((c) => ({
                ...c,
                disaster_mode: true,
                disaster_pincode: cleanPin,
                disaster_area: areaName,
              }));
              setDisasterModal(false);
            }}
            className="bg-white rounded-2xl p-6 max-w-sm w-full space-y-3 shadow-xl"
          >
            <h3 className="text-lg font-bold text-[#DC2626]">Activate Disaster Mode</h3>
            <p className="text-xs text-slate-600">
              Enter the 6-digit pincode where the disaster occurred. Hospitals &amp; users in that zone will see the live capacity board.
            </p>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Disaster Pincode</label>
              <input
                type="text"
                required
                maxLength={6}
                value={dPin}
                onChange={async (e) => {
                  const val = e.target.value;
                  setDPin(val);
                  if (PINCODE_AREAS[val.trim()]) {
                    setDArea(PINCODE_AREAS[val.trim()]);
                  } else if (/^\d{6}$/.test(val.trim())) {
                    try {
                      const res = await api.get(`/public/pincode/${val.trim()}`);
                      if (res.data?.area || res.data?.city) {
                        setDArea([res.data.city || res.data.area, res.data.state].filter(Boolean).join(', '));
                      }
                    } catch {
                      // ignore
                    }
                  }
                }}
                placeholder="110001"
                className="w-full min-h-10 px-3 rounded-lg border border-slate-300 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Area Name</label>
              <input
                type="text"
                value={dArea}
                onChange={(e) => setDArea(e.target.value)}
                placeholder="Area name (auto-filled if known)"
                className="w-full min-h-10 px-3 rounded-lg border border-slate-300 text-sm"
              />
            </div>
            <div className="flex gap-2 pt-2">
              <button
                type="button"
                onClick={() => setDisasterModal(false)}
                className="min-h-10 px-4 rounded-lg border border-slate-300 text-sm font-semibold"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="flex-1 min-h-10 rounded-lg bg-[#DC2626] text-white text-sm font-bold"
              >
                Activate Alert
              </button>
            </div>
          </form>
        </div>
      )}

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
        <h2 className="font-bold text-slate-900">New Public Announcement (All Users &amp; Pincodes)</h2>
        {annMsg && (
          <div className="bg-emerald-50 border border-emerald-200 text-[#15803D] rounded-xl px-3.5 py-2 text-xs font-semibold">
            {annMsg}
          </div>
        )}
        {annErr && (
          <div className="bg-red-50 border border-red-200 text-[#DC2626] rounded-xl px-3.5 py-2 text-xs font-semibold">
            {annErr}
          </div>
        )}
        <input
          type="text"
          required
          minLength={3}
          value={textEn}
          onChange={(e) => setTextEn(e.target.value)}
          placeholder="Announcement in English (required)"
          className="w-full min-h-10 px-3 rounded-xl border border-slate-300 text-sm"
        />
        <input
          type="text"
          value={textHi}
          onChange={(e) => setTextHi(e.target.value)}
          placeholder="Announcement in Hindi (optional — defaults to English if blank)"
          className="w-full min-h-10 px-3 rounded-xl border border-slate-300 text-sm"
        />
        <button
          type="submit"
          disabled={publishingAnn}
          className="min-h-10 px-4 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-semibold text-sm flex items-center gap-1.5 disabled:opacity-60"
        >
          <Plus className="w-4 h-4" />
          <span>{publishingAnn ? 'Publishing...' : 'Publish Announcement'}</span>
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
