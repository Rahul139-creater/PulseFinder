import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { HeartHandshake, Trash2, CheckCircle2, AlertTriangle, Droplet, BellRing, Navigation } from 'lucide-react';
import api from '../services/api';
import { useLocationContext } from '../context/LocationContext';
import { useSocket } from '../context/SocketContext';

const GROUPS = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'];

function playNotificationBeep() {
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(920, ctx.currentTime);
    osc.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.3);
  } catch {
    // ignore browser autoplay restriction
  }
}

export default function DonatePage() {
  const { t } = useTranslation();
  const { location } = useLocationContext();
  const socket = useSocket();
  const [form, setForm] = useState({
    name: '',
    phone: '',
    group: 'O+',
    pincode: location.pincode || '110001',
    consent: false,
  });
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');

  // Nearby blood requests for donors
  const [nearbyReqs, setNearbyReqs] = useState([]);
  const [liveAlert, setLiveAlert] = useState('');
  const [acceptTarget, setAcceptTarget] = useState(null);
  const [donorPhone, setDonorPhone] = useState('');
  const [donorName, setDonorName] = useState('');
  const [revealedPhone, setRevealedPhone] = useState(null);

  // Manage existing donor profile
  const [lookupPhone, setLookupPhone] = useState('');
  const [donorProfile, setDonorProfile] = useState(null);
  const [manageMsg, setManageMsg] = useState('');

  async function loadNearbyRequests() {
    try {
      const params = {};
      if (location.lat && location.lng) {
        params.lat = location.lat;
        params.lng = location.lng;
        params.radius = 25;
      }
      const { data } = await api.get('/blood-requests', { params });
      setNearbyReqs(data.requests || []);
    } catch {
      // ignore
    }
  }

  useEffect(() => {
    loadNearbyRequests();
  }, [location.lat, location.lng]);

  useEffect(() => {
    if (!socket) return;
    function onBloodNew(payload) {
      playNotificationBeep();
      setLiveAlert(
        `New urgent ${payload?.request?.group || ''} blood request nearby!`
      );
      loadNearbyRequests();
    }
    socket.on('blood:new', onBloodNew);
    return () => socket.off('blood:new', onBloodNew);
  }, [socket, location.lat, location.lng]);

  async function handleAcceptSubmit(e) {
    e.preventDefault();
    if (!acceptTarget) return;
    const res = await api.post(`/blood-requests/${acceptTarget._id}/accept`, {
      donor_phone: donorPhone,
      donor_name: donorName,
    });
    const coords = res.data.request.location?.coordinates;
    setRevealedPhone({
      group: res.data.request.group,
      phone: res.data.request.phone,
      lat: coords?.[1],
      lng: coords?.[0],
    });
    setAcceptTarget(null);
    await loadNearbyRequests();
  }

  async function handleRegister(e) {
    e.preventDefault();
    setMsg('');
    setErr('');
    try {
      await api.post('/donors', {
        name: form.name,
        phone: form.phone,
        group: form.group,
        lat: location.lat ?? undefined,
        lng: location.lng ?? undefined,
        pincode: form.pincode || undefined,
        consent: form.consent,
      });
      setMsg('Thank you! You are registered as a volunteer blood donor.');
      setForm((f) => ({ ...f, name: '', phone: '', consent: false }));
    } catch (error) {
      setErr(error.response?.data?.error || 'Could not register donor');
    }
  }

  async function handleLookup(e) {
    e.preventDefault();
    setManageMsg('');
    setDonorProfile(null);
    try {
      const { data } = await api.get('/donors/me', { params: { phone: lookupPhone } });
      setDonorProfile(data.donor);
    } catch {
      setManageMsg('No donor found with that phone number.');
    }
  }

  async function handleToggleAvailable() {
    if (!donorProfile) return;
    const { data } = await api.patch('/donors/me/availability', { phone: donorProfile.phone });
    setDonorProfile(data.donor);
  }

  async function handleDeleteDonor() {
    if (!donorProfile) return;
    if (!window.confirm('Permanently delete your donor profile?')) return;
    await api.delete('/donors/me', { params: { phone: donorProfile.phone } });
    setDonorProfile(null);
    setLookupPhone('');
    setManageMsg('Your donor profile has been deleted.');
  }

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2">
          <HeartHandshake className="w-7 h-7 text-[#DC2626]" />
          <span>{t('donor_registry_title')}</span>
        </h1>
        <p className="text-sm text-slate-600 mt-1">
          {t('donor_registry_sub')}
        </p>
      </div>

      <form onSubmit={handleRegister} className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm space-y-4">
        <h2 className="text-lg font-bold text-slate-900">{t('register_donor_heading')}</h2>
        {msg && (
          <div className="bg-emerald-50 border border-emerald-200 text-[#15803D] p-3 rounded-xl text-sm font-semibold flex items-center gap-2">
            <CheckCircle2 className="w-5 h-5 shrink-0" />
            <span>{msg}</span>
          </div>
        )}
        {err && (
          <div className="bg-red-50 border border-red-200 text-[#DC2626] p-3 rounded-xl text-sm font-semibold flex items-center gap-2">
            <AlertTriangle className="w-5 h-5 shrink-0" />
            <span>{err}</span>
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">{t('name_label')}</label>
            <input
              type="text"
              required
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              placeholder={t('your_name')}
              className="w-full min-h-11 px-3 rounded-xl border border-slate-300 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">{t('donor_phone_label')}</label>
            <input
              type="text"
              required
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
              placeholder={t('mobile_10_digit')}
              className="w-full min-h-11 px-3 rounded-xl border border-slate-300 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">{t('blood_group')}</label>
            <select
              value={form.group}
              onChange={(e) => setForm({ ...form, group: e.target.value })}
              className="w-full min-h-11 px-3 rounded-xl border border-slate-300 text-sm font-bold"
            >
              {GROUPS.map((g) => (
                <option key={g} value={g}>
                  {g}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">{t('area_pincode')}</label>
            <input
              type="text"
              maxLength={6}
              value={form.pincode}
              onChange={(e) => setForm({ ...form, pincode: e.target.value })}
              placeholder="110001"
              className="w-full min-h-11 px-3 rounded-xl border border-slate-300 text-sm"
            />
          </div>
        </div>

        <label className="flex items-start gap-2.5 text-xs text-slate-700 bg-slate-50 p-3 rounded-xl border border-slate-200 cursor-pointer">
          <input
            type="checkbox"
            checked={form.consent}
            onChange={(e) => setForm({ ...form, consent: e.target.checked })}
            className="w-4 h-4 mt-0.5 accent-[#1D4ED8]"
          />
          <span>
            {t('donor_consent_text')}
          </span>
        </label>

        <button
          type="submit"
          className="w-full min-h-12 rounded-xl bg-[#1D4ED8] hover:bg-blue-800 text-white font-bold text-sm"
        >
          {t('register_with_consent')}
        </button>
      </form>

      {/* Nearby Open Blood Requests for Donors */}
      <section className="bg-white border border-red-200 rounded-2xl p-5 shadow-sm space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
            <Droplet className="w-5 h-5 text-[#DC2626]" />
            <span>{t('nearby_urgent_blood')}</span>
          </h2>
        </div>
        {liveAlert && (
          <div className="bg-red-50 border border-red-200 rounded-xl p-3 text-sm text-[#DC2626] font-bold flex items-center gap-2 animate-pulse">
            <BellRing className="w-5 h-5 shrink-0" />
            <span>{liveAlert}</span>
          </div>
        )}
        {revealedPhone && (
          <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-3.5 text-sm text-[#15803D] font-bold flex flex-wrap items-center justify-between gap-2">
            <div>
              {t('thank_you_accept')} {revealedPhone.group}:{' '}
              <a href={`tel:${revealedPhone.phone}`} className="underline">{revealedPhone.phone}</a>
            </div>
            {revealedPhone.lat && revealedPhone.lng && (
              <a
                href={`https://www.google.com/maps/dir/?api=1&destination=${revealedPhone.lat},${revealedPhone.lng}`}
                target="_blank"
                rel="noreferrer"
                className="px-3 py-1.5 rounded-lg bg-[#15803D] text-white text-xs font-bold flex items-center gap-1"
              >
                <Navigation className="w-3.5 h-3.5" />
                <span>{t('directions_to_requester')}</span>
              </a>
            )}
          </div>
        )}
        {nearbyReqs.length === 0 ? (
          <p className="text-sm text-slate-500">{t('no_urgent_blood_nearby')}</p>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {nearbyReqs.map((r) => (
              <div key={r._id} className="border border-slate-200 rounded-xl p-3.5 space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="px-2.5 py-0.5 rounded-full bg-red-50 text-[#DC2626] font-bold text-xs">
                    {r.group} • {r.units} {t('units')}
                  </span>
                  <span className="text-xs font-semibold text-[#1D4ED8]">
                    {r.distance_km !== null ? `${r.distance_km} ${t('km_away')}` : r.status}
                  </span>
                </div>
                {r.hospital_name && <div className="text-sm font-bold text-slate-900">{r.hospital_name}</div>}
                {r.note && <div className="text-xs text-slate-600">{r.note}</div>}
                <div className="text-xs text-slate-500">{r.phone} {t('hidden_until_accept')}</div>
                {r.status === 'open' && (
                  <button
                    type="button"
                    onClick={() => setAcceptTarget(r)}
                    className="min-h-9 px-3 rounded-lg bg-[#15803D] text-white text-xs font-bold"
                  >
                    {t('i_can_donate')}
                  </button>
                )}
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Manage / Delete Donor Profile */}
      <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm space-y-3">
        <h2 className="text-base font-bold text-slate-900">{t('manage_donor_profile')}</h2>
        <form onSubmit={handleLookup} className="flex gap-2">
          <input
            type="text"
            required
            value={lookupPhone}
            onChange={(e) => setLookupPhone(e.target.value)}
            placeholder={t('enter_registered_phone')}
            className="flex-1 min-h-11 px-3 rounded-xl border border-slate-300 text-sm"
          />
          <button
            type="submit"
            className="min-h-11 px-4 rounded-xl border border-slate-300 font-semibold text-sm hover:bg-slate-50"
          >
            {t('find_btn')}
          </button>
        </form>

        {manageMsg && <p className="text-xs text-slate-600 font-medium">{manageMsg}</p>}

        {donorProfile && (
          <div className="border border-slate-200 rounded-xl p-3.5 flex flex-wrap items-center justify-between gap-3 bg-slate-50">
            <div className="text-sm">
              <div className="font-bold text-slate-900">
                {donorProfile.name} ({donorProfile.group})
              </div>
              <div className="text-xs text-slate-600">
                {t('status_label')}: {donorProfile.available ? t('available_status') : t('paused_status')}
              </div>
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={handleToggleAvailable}
                className="min-h-10 px-3 rounded-lg bg-white border border-slate-300 text-xs font-semibold"
              >
                {donorProfile.available ? t('pause_alerts') : t('resume_alerts')}
              </button>
              <button
                type="button"
                onClick={handleDeleteDonor}
                className="min-h-10 px-3 rounded-lg bg-red-50 text-[#DC2626] text-xs font-bold flex items-center gap-1"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>{t('delete_profile')}</span>
              </button>
            </div>
          </div>
        )}
      </div>

      {acceptTarget && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <form onSubmit={handleAcceptSubmit} className="bg-white rounded-2xl p-6 max-w-sm w-full space-y-3 shadow-xl">
            <h3 className="text-lg font-bold text-slate-900">
              {t('accept_blood_req')} ({acceptTarget.group})
            </h3>
            <p className="text-xs text-slate-600">
              {t('enter_phone_reveal')}
            </p>
            <input
              type="text"
              required
              value={donorName}
              onChange={(e) => setDonorName(e.target.value)}
              placeholder={t('your_name')}
              className="w-full min-h-10 px-3 rounded-lg border border-slate-300 text-sm"
            />
            <input
              type="text"
              required
              value={donorPhone}
              onChange={(e) => setDonorPhone(e.target.value)}
              placeholder={t('your_10_digit_phone')}
              className="w-full min-h-10 px-3 rounded-lg border border-slate-300 text-sm"
            />
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setAcceptTarget(null)}
                className="min-h-10 px-4 rounded-lg border border-slate-300 text-sm font-semibold"
              >
                {t('cancel')}
              </button>
              <button
                type="submit"
                className="flex-1 min-h-10 rounded-lg bg-[#15803D] text-white text-sm font-bold"
              >
                {t('confirm_reveal')}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
