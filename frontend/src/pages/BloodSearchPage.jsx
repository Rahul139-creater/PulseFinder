import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
  Droplet,
  PhoneCall,
  Navigation,
  AlertTriangle,
  SearchX,
  Megaphone,
  HeartHandshake,
  CheckCircle2,
  Share2,
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { useLocationContext } from '../context/LocationContext';
import { useSocket } from '../context/SocketContext';
import { fetchBloodSearch } from '../services/publicApi';
import api from '../services/api';
import { FreshnessBadge } from '../components/StatusBadges';
import { Button, Badge } from '@/components/ui';

const BLOOD_GROUPS = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'];
const COMPONENTS = [
  { key: 'whole_blood', labelKey: 'whole_blood' },
  { key: 'packed_rbc', labelKey: 'packed_rbc' },
  { key: 'plasma', labelKey: 'plasma' },
  { key: 'platelets', labelKey: 'platelets' },
];

const FADE = {
  hidden: { opacity: 0, y: 10 },
  visible: { opacity: 1, y: 0 },
};

export default function BloodSearchPage() {
  const { t, i18n } = useTranslation();
  const { location } = useLocationContext();
  const socket = useSocket();
  const [group, setGroup] = useState('O+');
  const [component, setComponent] = useState('whole_blood');
  const [radius, setRadius] = useState('25');
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Blood broadcast & donor acceptance state
  const [broadcastOpen, setBroadcastOpen] = useState(false);
  const [bForm, setBForm] = useState({
    group: 'O+',
    component: 'whole_blood',
    units: 1,
    phone: '',
    hospital_name: '',
    note: '',
  });
  const [bMsg, setBMsg] = useState('');
  const [openRequests, setOpenRequests] = useState([]);
  const [myRequest, setMyRequest] = useState(null);
  const [acceptTarget, setAcceptTarget] = useState(null);
  const [donorPhone, setDonorPhone] = useState('');
  const [donorName, setDonorName] = useState('');
  const [revealedPhone, setRevealedPhone] = useState(null);

  async function loadMyRequest(reqId) {
    const id = reqId || localStorage.getItem('pf_my_blood_req_id');
    if (!id) return;
    try {
      const res = await api.get('/blood-requests/mine', { params: { id } });
      if (res.data.requests?.length) {
        setMyRequest(res.data.requests[0]);
      }
    } catch {
      // ignore
    }
  }

  async function loadRequests() {
    try {
      const params = {};
      if (location.lat && location.lng) {
        params.lat = location.lat;
        params.lng = location.lng;
        params.radius = 25;
      }
      const res = await api.get('/blood-requests', { params });
      setOpenRequests(res.data.requests || []);
    } catch {
      // ignore
    }
  }

  useEffect(() => {
    loadRequests();
    loadMyRequest();
  }, [location.lat, location.lng]);

  useEffect(() => {
    if (!socket) return;
    function onBloodNew() {
      loadRequests();
    }
    function onBloodAccepted(payload) {
      loadRequests();
      const savedId = localStorage.getItem('pf_my_blood_req_id');
      if (savedId && String(payload.requestId) === String(savedId)) {
        loadMyRequest(savedId);
      }
    }
    socket.on('blood:new', onBloodNew);
    socket.on('blood:accepted', onBloodAccepted);
    return () => {
      socket.off('blood:new', onBloodNew);
      socket.off('blood:accepted', onBloodAccepted);
    };
  }, [socket]);

  useEffect(() => {
    setLoading(true);
    setError('');
    fetchBloodSearch({
      lat: location.lat ?? undefined,
      lng: location.lng ?? undefined,
      pincode: location.pincode || undefined,
      group,
      component,
      radius,
    })
      .then(setData)
      .catch((err) => setError(err.response?.data?.error || 'Failed to search blood stock'))
      .finally(() => setLoading(false));
  }, [location.lat, location.lng, location.pincode, group, component, radius]);

  async function handleBroadcast(e) {
    e.preventDefault();
    setBMsg('');
    const res = await api.post('/blood-requests', {
      ...bForm,
      lat: location.lat ?? undefined,
      lng: location.lng ?? undefined,
      pincode: location.pincode || undefined,
    });
    localStorage.setItem('pf_my_blood_req_id', res.data.request._id);
    setMyRequest(res.data.request);
    setBMsg(
      `Broadcast sent! Notified ${res.data.notifiedDonors} matching donor(s) nearby.`
    );
    setBForm((f) => ({ ...f, phone: '', hospital_name: '', note: '' }));
    await loadRequests();
  }

  async function handleAcceptSubmit(e) {
    e.preventDefault();
    if (!acceptTarget) return;
    const res = await api.post(`/blood-requests/${acceptTarget._id}/accept`, {
      donor_phone: donorPhone,
      donor_name: donorName,
    });
    setRevealedPhone({
      id: acceptTarget._id,
      phone: res.data.request.phone,
      group: res.data.request.group,
    });
    setAcceptTarget(null);
    await loadRequests();
  }

  return (
    <div className="space-y-6">
      <motion.div initial="hidden" animate="visible" className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <Droplet className="w-6 h-6 text-[#DC2626]" />
            <h1 className="text-xl font-bold text-slate-900">{t('blood_title')}</h1>
          </div>
          <p className="text-sm text-slate-600">{t('blood_sub')}</p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setBroadcastOpen((v) => !v)}
            className="min-h-11 px-4 rounded-xl bg-[#DC2626] hover:bg-red-700 text-white text-xs sm:text-sm font-bold flex items-center gap-1.5"
          >
            <Megaphone className="w-4 h-4" />
            <span>{t('broadcast_blood_req')}</span>
          </button>
          <Link
            to="/donate"
            className="min-h-11 px-4 rounded-xl border border-[#1D4ED8] bg-blue-50 text-[#1D4ED8] text-xs sm:text-sm font-bold flex items-center gap-1.5"
          >
            <HeartHandshake className="w-4 h-4" />
            <span>{t('register_as_donor')}</span>
          </Link>
        </div>
      </motion.div>

      {/* My Broadcast Status Card (for Requester) */}
      {myRequest && (
        <div className="bg-white border-2 border-[#1D4ED8] rounded-2xl p-4 shadow-sm space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-base font-bold text-slate-900">
              {t('my_blood_broadcast')} ({myRequest.group} • {myRequest.units} {t('units')})
            </h2>
            <div className="flex items-center gap-2">
              <span
                className={`px-2.5 py-0.5 rounded-full text-xs font-bold uppercase ${
                  myRequest.status === 'matched'
                    ? 'bg-emerald-100 text-[#15803D]'
                    : 'bg-amber-100 text-[#B45309]'
                }`}
              >
                {myRequest.status === 'matched' ? t('donor_accepted') : t('waiting_for_donor')}
              </span>
              <button
                type="button"
                onClick={async () => {
                  if (!window.confirm('Cancel this blood broadcast request?')) return;
                  await api.post(`/blood-requests/${myRequest._id}/cancel`);
                  localStorage.removeItem('pf_my_blood_req_id');
                  setMyRequest(null);
                  await loadRequests();
                }}
                className="px-2.5 py-1 rounded-lg border border-red-200 text-[#DC2626] text-xs font-bold hover:bg-red-50"
              >
                {t('cancel_request')}
              </button>
            </div>
          </div>

          {myRequest.status === 'matched' ? (
            <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-3 flex flex-wrap items-center justify-between gap-3">
              <div className="text-sm text-[#15803D]">
                <div>
                  {t('accepted_by')}: <strong>{myRequest.accepted_donor_name || t('volunteer_donor')}</strong>
                </div>
                <div>
                  {t('donor_phone')}:{' '}
                  <a href={`tel:${myRequest.accepted_donor_phone}`} className="font-bold underline">
                    {myRequest.accepted_donor_phone}
                  </a>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  const [lng, lat] = myRequest.location?.coordinates || [77.209, 28.6139];
                  const mapUrl = `https://www.google.com/maps?q=${lat},${lng}`;
                  const text = `PulseFinder Blood Donation Location (${myRequest.hospital_name || 'Emergency'}): ${mapUrl}`;
                  if (navigator.share) {
                    navigator.share({ title: 'Blood Donation Location', text, url: mapUrl }).catch(() => {});
                  } else {
                    navigator.clipboard?.writeText(text);
                    alert(t('location_copied'));
                  }
                }}
                className="min-h-10 px-4 rounded-xl bg-[#1D4ED8] text-white text-xs font-bold flex items-center gap-1.5"
              >
                <Share2 className="w-4 h-4" />
                <span>{t('share_my_location')}</span>
              </button>
            </div>
          ) : (
            <p className="text-xs text-slate-600">
              {t('waiting_donor_msg')}
            </p>
          )}
        </div>
      )}

      {/* Broadcast Form */}
      {broadcastOpen && (
        <form onSubmit={handleBroadcast} className="bg-white border border-red-200 rounded-2xl p-4 shadow-sm space-y-3">
          <h2 className="text-base font-bold text-slate-900">{t('broadcast_urgent_title')}</h2>
          <p className="text-xs text-slate-600">
            {t('broadcast_privacy_note')}
          </p>
          {bMsg && (
            <div className="bg-emerald-50 border border-emerald-200 text-[#15803D] p-3 rounded-xl text-xs font-bold flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4" />
              <span>{bMsg}</span>
            </div>
          )}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            <select
              value={bForm.group}
              onChange={(e) => setBForm({ ...bForm, group: e.target.value })}
              className="min-h-10 px-3 rounded-lg border border-slate-300 text-sm font-bold"
            >
              {BLOOD_GROUPS.map((g) => (
                <option key={g} value={g}>{g}</option>
              ))}
            </select>
            <select
              value={bForm.component}
              onChange={(e) => setBForm({ ...bForm, component: e.target.value })}
              className="min-h-10 px-3 rounded-lg border border-slate-300 text-sm"
            >
              {COMPONENTS.map((c) => (
                <option key={c.key} value={c.key}>{t(c.labelKey)}</option>
              ))}
            </select>
            <input
              type="number"
              min={1}
              max={10}
              value={bForm.units}
              onChange={(e) => setBForm({ ...bForm, units: e.target.value })}
              placeholder={t('units')}
              className="min-h-10 px-3 rounded-lg border border-slate-300 text-sm"
            />
            <input
              type="text"
              required
              value={bForm.phone}
              onChange={(e) => setBForm({ ...bForm, phone: e.target.value })}
              placeholder={t('your_phone_hidden')}
              className="min-h-10 px-3 rounded-lg border border-slate-300 text-sm"
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <input
              type="text"
              value={bForm.hospital_name}
              onChange={(e) => setBForm({ ...bForm, hospital_name: e.target.value })}
              placeholder={t('hospital_name_opt')}
              className="min-h-10 px-3 rounded-lg border border-slate-300 text-sm"
            />
            <input
              type="text"
              value={bForm.note}
              onChange={(e) => setBForm({ ...bForm, note: e.target.value })}
              placeholder={t('note_for_donors')}
              className="min-h-10 px-3 rounded-lg border border-slate-300 text-sm"
            />
          </div>
          <button
            type="submit"
            className="min-h-11 px-5 rounded-xl bg-[#DC2626] text-white font-bold text-sm"
          >
            {t('send_broadcast_btn')}
          </button>
        </form>
      )}

      {/* Filters */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm space-y-3">
        <div>
          <label className="block text-xs font-semibold text-slate-600 mb-1.5">{t('blood_group')}</label>
          <div className="flex flex-wrap gap-2">
            {BLOOD_GROUPS.map((g) => (
              <button
                key={g}
                type="button"
                onClick={() => setGroup(g)}
                className={`min-h-11 min-w-12 px-3 rounded-lg font-bold text-sm border transition ${
                  group === g
                    ? 'bg-[#1D4ED8] text-white border-[#1D4ED8]'
                    : 'bg-white text-slate-800 border-slate-300 hover:bg-slate-50'
                }`}
              >
                {g}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">{t('component')}</label>
            <select
              value={component}
              onChange={(e) => setComponent(e.target.value)}
              className="w-full min-h-11 px-3 rounded-lg border border-slate-300 bg-white text-sm font-medium"
            >
              {COMPONENTS.map((c) => (
                <option key={c.key} value={c.key}>{t(c.labelKey)}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">{t('radius_label')}</label>
            <select
              value={radius}
              onChange={(e) => setRadius(e.target.value)}
              className="w-full min-h-11 px-3 rounded-lg border border-slate-300 bg-white text-sm font-medium"
            >
              <option value="5">{t('within_5')}</option>
              <option value="10">{t('within_10')}</option>
              <option value="25">{t('within_25')}</option>
              <option value="50">{t('within_50')}</option>
            </select>
          </div>
        </div>
      </div>

      {/* Hospital Blood Stock Results */}
      {loading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-32 bg-white border border-slate-200 rounded-xl animate-pulse" />
          ))}
        </div>
      ) : error ? (
        <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 text-[#B45309] flex items-center gap-2">
          <AlertTriangle className="w-5 h-5" />
          <span>{error}</span>
        </div>
      ) : data?.results?.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-8 text-center space-y-3">
          <SearchX className="w-10 h-10 text-slate-400 mx-auto" />
          <p className="font-semibold text-slate-800">
            {t('no_blood_found')} {radius} km ({group})
          </p>
          <div className="flex flex-wrap justify-center gap-3">
            {Number(radius) < 50 && (
              <Button type="button" onClick={() => setRadius('50')}>
                {t('expand_50_km')}
              </Button>
            )}
            <a
              href="tel:108"
              className="min-h-12 px-5 rounded-xl bg-[#DC2626] text-white font-bold flex items-center gap-2"
            >
              <PhoneCall className="w-5 h-5" />
              <span>{t('call_108')}</span>
            </a>
          </div>
        </div>
      ) : (
        <AnimatePresence>
          <div className="space-y-3">
            <p className="text-sm text-slate-600">
              <strong>{data.count}</strong> {t('found_blood')} (<strong>{group}</strong>)
            </p>
            {data.results.map((item) => {
              const [lng, lat] = item.location?.coordinates || [77.209, 28.6139];
              const units = item.stocks.reduce((sum, s) => sum + s.units, 0);
              const displayName =
                i18n.language === 'hi'
                  ? t(`hospitals_hi.${item.slug}`, { defaultValue: item.name })
                  : item.name;
              return (
                <motion.div
                  key={item._id}
                  variants={FADE}
                  initial="hidden"
                  animate="visible"
                  className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge variant="success">
                        {units} {t('units')} ({group})
                      </Badge>
                      <span className="text-xs font-bold text-[#1D4ED8]">{item.distance_km} km</span>
                      <FreshnessBadge freshness={item.freshness} />
                    </div>
                    <Link
                      to={`/hospital/${item.slug}`}
                      className="block text-lg font-bold text-slate-900 hover:text-[#1D4ED8]"
                    >
                      {displayName}
                    </Link>
                    <p className="text-sm text-slate-600">{item.address}</p>
                  </div>

                  <div className="flex gap-2 shrink-0">
                    <a
                      href={`tel:${item.emergency_phone || item.phone}`}
                      className="min-h-12 px-4 rounded-lg bg-[#1D4ED8] text-white font-semibold text-sm flex items-center gap-1.5"
                    >
                      <PhoneCall className="w-4 h-4" />
                      <span>{t('call')}</span>
                    </a>
                    <a
                      href={`https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}`}
                      target="_blank"
                      rel="noreferrer"
                      className="min-h-12 px-4 rounded-lg border border-slate-300 bg-white text-slate-800 font-semibold text-sm flex items-center gap-1.5"
                    >
                      <Navigation className="w-4 h-4 text-[#1D4ED8]" />
                      <span>{t('directions')}</span>
                    </a>
                  </div>
                </motion.div>
              );
            })}
          </div>
        </AnimatePresence>
      )}

      {/* Open Community Blood Broadcasts */}
      <section className="space-y-3 pt-2">
        <h2 className="text-lg font-bold text-slate-900">{t('active_blood_broadcasts')}</h2>
        {revealedPhone && (
          <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-4 text-sm text-[#15803D] font-bold">
            {t('thank_you_accept')} {revealedPhone.group}:{' '}
            <a href={`tel:${revealedPhone.phone}`} className="underline">
              {revealedPhone.phone}
            </a>
          </div>
        )}
        {openRequests.length === 0 ? (
          <p className="text-sm text-slate-500">{t('no_active_blood_reqs')}</p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {openRequests.map((req) => (
              <div key={req._id} className="bg-white border border-slate-200 rounded-xl p-4 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="px-2.5 py-0.5 rounded-full bg-red-50 text-[#DC2626] font-bold text-xs">
                    {req.group} • {req.units} {t('units')}
                  </span>
                  <span className="text-xs font-bold uppercase text-slate-500">{req.status}</span>
                </div>
                {req.hospital_name && <div className="font-semibold text-sm">{req.hospital_name}</div>}
                {req.note && <div className="text-xs text-slate-600">{req.note}</div>}
                <div className="text-xs text-slate-500">
                  {req.phone} {t('hidden_until_accept')}
                </div>
                {req.status === 'open' && (
                  <button
                    type="button"
                    onClick={() => setAcceptTarget(req)}
                    className="min-h-10 px-4 rounded-lg bg-[#15803D] text-white text-xs font-bold"
                  >
                    {t('i_can_donate')}
                  </button>
                )}
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Donor Accept Modal */}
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
