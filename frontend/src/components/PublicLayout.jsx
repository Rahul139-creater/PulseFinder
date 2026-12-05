import { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Activity, MapPin, Navigation, PhoneCall, Globe, Menu, X, AlertTriangle } from 'lucide-react';
import { useLocationContext } from '../context/LocationContext';

export default function PublicLayout({ children }) {
  const { t, i18n } = useTranslation();
  const {
    location,
    pendingGps,
    locating,
    locError,
    detectGPS,
    applyPendingGPS,
    setPincodeLocation,
    resetToDelhi,
  } = useLocationContext();
  const [editingLoc, setEditingLoc] = useState(false);
  const [pinInput, setPinInput] = useState('');
  const [menuOpen, setMenuOpen] = useState(false);
  const routeLoc = useLocation();

  const currentLang = i18n.language === 'hi' ? 'hi' : 'en';

  function toggleLanguage() {
    const next = currentLang === 'en' ? 'hi' : 'en';
    i18n.changeLanguage(next);
    localStorage.setItem('pf_lang', next);
  }

  function handlePinSubmit(e) {
    e.preventDefault();
    if (setPincodeLocation(pinInput)) {
      setEditingLoc(false);
      setPinInput('');
    }
  }

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900 pb-20 sm:pb-0">
      {/* Header */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-30">
        <div className="max-w-6xl mx-auto px-4 py-3 flex items-center justify-between gap-3">
          <Link to="/" className="flex items-center gap-2.5 min-h-12">
            <div className="w-10 h-10 rounded-xl bg-[#1D4ED8] text-white flex items-center justify-center shrink-0">
              <Activity className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-lg font-bold tracking-tight text-slate-900">{t('app_name')}</span>
              </div>
              <p className="text-xs text-slate-500 hidden sm:block">{t('tagline')}</p>
            </div>
          </Link>

          <nav className="hidden md:flex items-center gap-2">
            <Link
              to="/search"
              className={`px-3 py-2 rounded-lg text-sm font-semibold min-h-12 flex items-center ${
                routeLoc.pathname === '/search'
                  ? 'bg-blue-50 text-[#1D4ED8]'
                  : 'text-slate-700 hover:bg-slate-100'
              }`}
            >
              {t('nav_find_hospitals')}
            </Link>
            <Link
              to="/blood"
              className={`px-3 py-2 rounded-lg text-sm font-semibold min-h-12 flex items-center ${
                routeLoc.pathname === '/blood'
                  ? 'bg-blue-50 text-[#1D4ED8]'
                  : 'text-slate-700 hover:bg-slate-100'
              }`}
            >
              {t('nav_blood_search')}
            </Link>
            <Link
              to="/sos"
              className="px-4 py-2 rounded-lg text-sm font-bold bg-[#DC2626] text-white hover:bg-red-700 min-h-12 flex items-center"
            >
              {t('nav_sos')}
            </Link>
            <Link
              to="/login"
              className="px-3 py-2 rounded-lg text-xs font-semibold text-slate-600 hover:bg-slate-100 min-h-12 flex items-center"
            >
              Admin Login
            </Link>
          </nav>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={toggleLanguage}
              className="min-h-12 px-3 rounded-lg border border-slate-300 bg-white text-sm font-semibold text-slate-700 hover:bg-slate-50 flex items-center gap-1.5"
            >
              <Globe className="w-4 h-4 text-[#1D4ED8]" />
              <span>{currentLang === 'en' ? 'हिंदी' : 'English'}</span>
            </button>

            <a
              href="tel:108"
              className="hidden sm:flex min-h-12 px-4 rounded-lg bg-[#DC2626] text-white font-bold items-center gap-2 hover:bg-red-700"
            >
              <PhoneCall className="w-4 h-4" />
              <span>{t('call_108')}</span>
            </a>

            <button
              type="button"
              onClick={() => setMenuOpen((o) => !o)}
              aria-label="Toggle menu"
              className="md:hidden min-h-12 min-w-12 rounded-lg border border-slate-300 flex items-center justify-center"
            >
              {menuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Nav Drawer */}
        {menuOpen && (
          <div className="md:hidden border-t border-slate-200 bg-white px-4 py-3 flex flex-col gap-2">
            <Link
              to="/search"
              onClick={() => setMenuOpen(false)}
              className="min-h-12 px-3 rounded-lg font-semibold flex items-center text-slate-800 hover:bg-slate-100"
            >
              {t('nav_find_hospitals')}
            </Link>
            <Link
              to="/blood"
              onClick={() => setMenuOpen(false)}
              className="min-h-12 px-3 rounded-lg font-semibold flex items-center text-slate-800 hover:bg-slate-100"
            >
              {t('nav_blood_search')}
            </Link>
            <Link
              to="/sos"
              onClick={() => setMenuOpen(false)}
              className="min-h-12 px-3 rounded-lg font-bold flex items-center bg-[#DC2626] text-white"
            >
              {t('nav_sos')}
            </Link>
          </div>
        )}

        {/* Location Bar */}
        <div className="bg-blue-50/70 border-t border-blue-100">
          <div className="max-w-6xl mx-auto px-4 py-2 flex flex-wrap items-center justify-between gap-2 text-sm">
            <div className="flex items-center gap-2 text-slate-800">
              <MapPin className="w-4 h-4 text-[#1D4ED8] shrink-0" />
              <span>
                {t('location')}: <strong>{pendingGps ? `${pendingGps.label} (Ready)` : location.label}</strong>
              </span>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  setEditingLoc(false);
                  detectGPS();
                }}
                disabled={locating}
                className="min-h-10 px-3 rounded-lg bg-white border border-blue-200 text-[#1D4ED8] font-semibold text-xs sm:text-sm flex items-center gap-1 hover:bg-blue-50"
              >
                <Navigation className="w-3.5 h-3.5" />
                <span>{locating ? t('locating') : t('use_gps')}</span>
              </button>
              {pendingGps ? (
                <button
                  type="button"
                  onClick={applyPendingGPS}
                  className="min-h-10 px-4 rounded-lg bg-[#15803D] text-white font-bold text-xs sm:text-sm hover:bg-emerald-800"
                >
                  {t('apply')}
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => setEditingLoc((v) => !v)}
                  className="min-h-10 px-3 rounded-lg bg-white border border-slate-300 text-slate-700 font-semibold text-xs sm:text-sm hover:bg-slate-50"
                >
                  {editingLoc ? t('close') : t('change_pincode')}
                </button>
              )}
            </div>
          </div>

          {locError && (
            <div className="max-w-6xl mx-auto px-4 pb-2 flex flex-wrap items-center gap-2 text-xs text-[#B45309] font-medium">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span>{locError}</span>
              {!editingLoc && (
                <button
                  type="button"
                  onClick={() => setEditingLoc(true)}
                  className="underline font-bold text-[#1D4ED8]"
                >
                  {t('change_pincode')}
                </button>
              )}
            </div>
          )}

          {editingLoc && (
            <div className="max-w-6xl mx-auto px-4 pb-3 flex flex-wrap items-center gap-2">
              <form onSubmit={handlePinSubmit} className="flex items-center gap-2">
                <input
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  value={pinInput}
                  onChange={(e) => setPinInput(e.target.value)}
                  placeholder={t('pincode_placeholder')}
                  className="min-h-11 px-3 rounded-lg border border-slate-300 bg-white text-sm w-64"
                />
                <button
                  type="submit"
                  className="min-h-11 px-4 rounded-lg bg-[#1D4ED8] text-white font-semibold text-sm hover:bg-blue-800"
                >
                  {t('apply')}
                </button>
              </form>
              <button
                type="button"
                onClick={() => {
                  resetToDelhi();
                  setEditingLoc(false);
                }}
                className="min-h-11 px-3 rounded-lg border border-slate-300 bg-white text-slate-700 text-sm font-medium"
              >
                {t('reset_delhi')}
              </button>
            </div>
          )}
        </div>
      </header>

      {/* Main content */}
      <main className="flex-1 max-w-6xl w-full mx-auto px-4 py-5">{children}</main>

      {/* Disclaimer Footer */}
      <footer className="bg-white border-t border-slate-200 py-4 px-4 text-center text-xs text-slate-600">
        <p className="font-semibold text-slate-800">{t('disclaimer')}</p>
      </footer>

      {/* Mobile Sticky Call 108 */}
      <div className="sm:hidden fixed bottom-0 inset-x-0 z-40 bg-white border-t border-slate-200 p-2.5 shadow-lg">
        <a
          href="tel:108"
          className="w-full min-h-12 rounded-xl bg-[#DC2626] text-white font-bold text-base flex items-center justify-center gap-2 shadow"
        >
          <PhoneCall className="w-5 h-5" />
          <span>{t('call_108_mobile')}</span>
        </a>
      </div>
    </div>
  );
}
