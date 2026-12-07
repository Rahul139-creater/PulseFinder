import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { AlertOctagon, MapPin, Navigation, Megaphone, X, ChevronLeft, ChevronRight } from 'lucide-react';
import Navbar from './Navbar';
import Footer from './Footer';
import api from '../services/api';
import { useSocket } from '../context/SocketContext';
import { useLocationContext } from '../context/LocationContext';

function haversineKm(lat1, lon1, lat2, lon2) {
  const toRad = (v) => (v * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function isDisasterInUserArea(location, disaster) {
  if (!disaster?.enabled) return false;
  if (!disaster.pincode) return true;
  if (location?.pincode) {
    return (
      location.pincode === disaster.pincode ||
      location.pincode.slice(0, 3) === disaster.pincode.slice(0, 3)
    );
  }
  if (
    Number.isFinite(location?.lat) &&
    Number.isFinite(location?.lng) &&
    Number.isFinite(disaster.lat) &&
    Number.isFinite(disaster.lng)
  ) {
    return haversineKm(location.lat, location.lng, disaster.lat, disaster.lng) <= 25;
  }
  return false;
}

export default function PublicLayout({ children }) {
  const { t, i18n } = useTranslation();
  const socket = useSocket();
  const {
    location,
    needsLocationPrompt,
    locating,
    locError,
    detectGPS,
    setPincodeLocation,
    dismissLocationPrompt,
  } = useLocationContext();
  const [pinInput, setPinInput] = useState('');
  const [disaster, setDisaster] = useState({ enabled: false, pincode: '', area: '', lat: null, lng: null });
  const [announcements, setAnnouncements] = useState([]);
  const [annIndex, setAnnIndex] = useState(0);
  const [annDismissed, setAnnDismissed] = useState(false);

  useEffect(() => {
    api
      .get('/public/disaster-board')
      .then((res) =>
        setDisaster({
          enabled: Boolean(res.data?.disaster_mode),
          pincode: res.data?.pincode || '',
          area: res.data?.area || '',
          lat: res.data?.lat ?? null,
          lng: res.data?.lng ?? null,
        })
      )
      .catch(() => {});

    api
      .get('/public/meta')
      .then((res) => setAnnouncements(res.data?.announcements || []))
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (!socket) return;
    function onDisaster(payload) {
      setDisaster({
        enabled: Boolean(payload?.enabled),
        pincode: payload?.pincode || '',
        area: payload?.area || '',
        lat: payload?.lat ?? null,
        lng: payload?.lng ?? null,
      });
    }
    function onAnnouncement(payload) {
      if (Array.isArray(payload?.announcements)) {
        setAnnouncements(payload.announcements);
        setAnnIndex(0);
        setAnnDismissed(false);
      }
    }
    socket.on('disaster:mode', onDisaster);
    socket.on('announcement:updated', onAnnouncement);
    return () => {
      socket.off('disaster:mode', onDisaster);
      socket.off('announcement:updated', onAnnouncement);
    };
  }, [socket]);

  const showDisasterBanner = isDisasterInUserArea(location, disaster);

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      {/* Animated Navbar with location bar */}
      <Navbar />

      {showDisasterBanner && (
        <div className="bg-[#DC2626] text-white px-4 py-2.5 text-center text-xs sm:text-sm font-bold flex flex-wrap items-center justify-center gap-3">
          <span className="inline-flex items-center gap-1.5">
            <AlertOctagon className="w-4 h-4 shrink-0" />
            <span>
              {t('disaster_alert')}
              {disaster.pincode ? ` ${t('disaster_in')} ${disaster.area || 'Zone'} (${disaster.pincode})` : ` ${t('disaster_active')}`} — {t('disaster_board_short')}
            </span>
          </span>
          <Link
            to="/disaster"
            className="px-3 py-1 rounded-lg bg-white text-[#DC2626] font-extrabold text-xs hover:bg-red-50"
          >
            {t('open_capacity_board')}
          </Link>
        </div>
      )}

      {/* Global Public Announcements (visible to all users across all pincodes & areas) */}
      {announcements.length > 0 && !annDismissed && (
        <div className="max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 pt-3">
          <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-[#0B2259] via-[#1D4ED8] to-[#2563EB] text-white px-4 py-3 shadow-md shadow-blue-900/15 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0 flex-1">
              <div className="w-9 h-9 rounded-xl bg-white/15 border border-white/20 flex items-center justify-center shrink-0">
                <Megaphone className="w-4 h-4 text-sky-200 animate-pulse" />
              </div>
              <div className="flex flex-wrap items-center gap-2 min-w-0">
                <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-white/15 border border-white/25 text-[10px] font-extrabold uppercase tracking-wider text-sky-100 shrink-0">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-ping" />
                  <span>{t('public_notice_badge')}</span>
                </span>
                <p className="text-xs sm:text-sm font-medium text-white leading-snug">
                  {i18n.language === 'hi'
                    ? announcements[annIndex % announcements.length]?.text_hi ||
                      announcements[annIndex % announcements.length]?.text_en
                    : announcements[annIndex % announcements.length]?.text_en}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              {announcements.length > 1 && (
                <div className="flex items-center gap-1 mr-1">
                  <button
                    type="button"
                    onClick={() =>
                      setAnnIndex((i) => (i - 1 + announcements.length) % announcements.length)
                    }
                    aria-label="Previous announcement"
                    className="p-1 rounded-lg bg-white/10 hover:bg-white/20 text-white transition"
                  >
                    <ChevronLeft className="w-3.5 h-3.5" />
                  </button>
                  <span className="text-[11px] font-mono text-sky-100 px-1">
                    {(annIndex % announcements.length) + 1}/{announcements.length}
                  </span>
                  <button
                    type="button"
                    onClick={() => setAnnIndex((i) => (i + 1) % announcements.length)}
                    aria-label="Next announcement"
                    className="p-1 rounded-lg bg-white/10 hover:bg-white/20 text-white transition"
                  >
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}
              <button
                type="button"
                onClick={() => setAnnDismissed(true)}
                aria-label={t('close')}
                className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-sky-100 hover:text-white transition"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Startup Location Detection Popup */}
      {needsLocationPrompt && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl p-6 max-w-md w-full space-y-4 shadow-xl">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-xl bg-blue-50 text-[#1D4ED8] flex items-center justify-center shrink-0">
                <MapPin className="w-6 h-6" />
              </div>
              <div>
                <h2 className="text-lg font-bold text-slate-900">{t('enable_location_title')}</h2>
                <p className="text-xs text-slate-600">
                  {t('enable_location_sub')}
                </p>
              </div>
            </div>

            {locError && (
              <p className="text-xs text-[#B45309] bg-amber-50 border border-amber-200 rounded-lg p-2.5 font-medium">
                {locError}
              </p>
            )}

            <button
              type="button"
              disabled={locating}
              onClick={() => detectGPS({ autoApply: true })}
              className="w-full min-h-12 rounded-xl bg-[#1D4ED8] hover:bg-blue-800 text-white font-bold text-sm flex items-center justify-center gap-2"
            >
              <Navigation className="w-4 h-4" />
              <span>{locating ? t('detecting_gps') : t('turn_on_gps')}</span>
            </button>

            <div className="relative text-center text-xs text-slate-400">
              <span className="bg-white px-2 relative z-10">{t('or_enter_pincode')}</span>
              <div className="border-t border-slate-200 absolute inset-x-0 top-1/2" />
            </div>

            <form
              onSubmit={async (e) => {
                e.preventDefault();
                await setPincodeLocation(pinInput);
              }}
              className="flex gap-2"
            >
              <input
                type="text"
                inputMode="numeric"
                maxLength={6}
                value={pinInput}
                onChange={(e) => setPinInput(e.target.value)}
                placeholder={t('popup_pincode_placeholder')}
                className="flex-1 min-h-11 px-3 rounded-xl border border-slate-300 text-sm"
              />
              <button
                type="submit"
                className="min-h-11 px-4 rounded-xl bg-slate-900 text-white font-bold text-sm"
              >
                {t('apply')}
              </button>
            </form>

            <button
              type="button"
              onClick={dismissLocationPrompt}
              className="w-full text-center text-xs text-slate-500 hover:underline pt-1"
            >
              {t('continue_delhi_default')}
            </button>
          </div>
        </div>
      )}

      {/* Main content */}
      <main className="flex-1 max-w-full w-full px-4 sm:px-6 lg:px-8 py-4 lg:py-6">
        {children}
      </main>

      {/* Footer */}
      <Footer />
    </div>
  );
}
