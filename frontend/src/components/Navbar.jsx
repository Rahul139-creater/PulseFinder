import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
  Activity,
  MapPin,
  Navigation,
  PhoneCall,
  Globe,
  Menu,
  X,
  Zap,
  AlertTriangle,
  LogIn,
  UserPlus,
  User,
  LogOut,
  Building2,
} from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';
import { cn } from '@/lib/utils';
import { useLocationContext } from '../context/LocationContext';
import { useAuth, getHomeRouteForRole } from '../context/AuthContext';

const linkVariants = {
  hidden: { opacity: 0, y: -10 },
  visible: { opacity: 1, y: 0, transition: { type: 'spring', stiffness: 100 } },
};

const mobileMenuVariants = {
  hidden: { opacity: 0, height: 0 },
  visible: {
    opacity: 1,
    height: 'auto',
    transition: { type: 'spring', stiffness: 200, damping: 25 },
  },
};

const mobileItemVariants = {
  hidden: { opacity: 0, y: -10 },
  visible: (i) => ({
    opacity: 1,
    y: 0,
    transition: { delay: i * 0.05, type: 'spring', stiffness: 150 },
  }),
};

export default function Navbar() {
  const { t, i18n } = useTranslation();
  const [menuOpen, setMenuOpen] = useState(false);
  const routeLoc = useLocation();
  const navigate = useNavigate();
  const { user, logout } = useAuth();
  const currentLang = i18n.language === 'hi' ? 'hi' : 'en';

  async function handleLogout() {
    await logout();
    setMenuOpen(false);
    navigate('/');
  }

  const {
    location, pendingGps, locating, locError, detectGPS, applyPendingGPS,
    setPincodeLocation, resetToDelhi,
  } = useLocationContext();
  const [editingLoc, setEditingLoc] = useState(false);
  const [pinInput, setPinInput] = useState('');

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

  const navLinks = [
    { to: '/search', label: t('nav_find_hospitals') },
    { to: '/blood', label: t('nav_blood_search') },
    ...(user ? [{ to: '/register-hospital', label: t('nav_add_hospital'), isHospitalAdd: true }] : []),
    { to: '/sos', label: t('nav_sos'), urgent: true },
  ];

  return (
    <>
      {/* Desktop + Mobile Header */}
      <header className="sticky top-0 z-40 bg-white/80 backdrop-blur-md border-b border-slate-200 transition-all">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex h-16 items-center justify-between gap-4">
            {/* Brand */}
            <Link to="/" className="flex items-center gap-2.5 group">
              <div className="relative w-10 h-10 rounded-2xl bg-gradient-to-br from-blue-500 to-blue-700 shadow-lg shadow-blue-500/40 flex items-center justify-center shrink-0 group-hover:scale-110 transition-transform duration-300">
                <Activity className="w-6 h-6 text-white" />
                <div className="absolute -right-1 -bottom-1 w-2.5 h-2.5 rounded-full bg-emerald-400 ring-2 ring-white animate-pulse" />
              </div>
              <div className="text-left">
                <span className="text-lg font-bold tracking-tight text-slate-900 group-hover:text-blue-600 transition-colors">
                  {t('app_name')}
                </span>
                <p className="text-[10px] text-blue-600 font-medium uppercase tracking-wider">
                  {t('tagline_short')}
                </p>
              </div>
            </Link>

            {/* Desktop Nav */}
            <nav className="hidden lg:flex items-center gap-1">
              {navLinks.map((link) => (
                <Link
                  key={link.to}
                  to={link.to}
                  className={cn(
                    'px-4 py-2 rounded-xl text-sm font-medium transition-all flex items-center gap-1.5 min-h-10',
                    routeLoc.pathname === link.to
                      ? 'bg-blue-50 text-blue-600 shadow-sm shadow-blue-100'
                      : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900',
                    link.urgent && 'bg-red-50 text-red-600 hover:bg-red-100 border border-red-100',
                  )}
                >
                  {link.urgent ? (
                    <Zap className="w-4 h-4" />
                  ) : link.isHospitalAdd ? (
                    <Building2 className="w-4 h-4" />
                  ) : (
                    <Navigation className="w-4 h-4" />
                  )}
                  <span>{link.label}</span>
                </Link>
              ))}
              {user ? (
                <div className="ml-2 flex items-center gap-1.5">
                  <Link
                    to={getHomeRouteForRole(user.role)}
                    className="px-3.5 py-2 rounded-xl text-sm font-semibold bg-blue-50 text-blue-700 border border-blue-200 hover:bg-blue-100 transition-all min-h-10 flex items-center gap-2"
                  >
                    <User className="w-4 h-4" />
                    <span className="max-w-28 truncate">{user.name || t('account')}</span>
                  </Link>
                  <button
                    type="button"
                    onClick={handleLogout}
                    aria-label={t('logout')}
                    className="px-3 py-2 rounded-xl text-sm font-medium text-slate-600 hover:bg-red-50 hover:text-red-600 transition-all min-h-10 flex items-center gap-1.5"
                  >
                    <LogOut className="w-4 h-4" />
                  </button>
                </div>
              ) : (
                <div className="ml-2 flex items-center gap-1.5">
                  <Link
                    to="/login"
                    className="px-4 py-2 rounded-xl text-sm font-medium text-slate-700 border border-slate-200 bg-white hover:bg-slate-50 transition-all min-h-10 flex items-center gap-1.5"
                  >
                    <LogIn className="w-4 h-4 text-blue-600" />
                    <span>{t('login') || 'Sign In'}</span>
                  </Link>
                  <Link
                    to="/register"
                    className="px-4 py-2 rounded-xl text-sm font-medium bg-slate-900 text-white shadow-lg shadow-slate-900/20 hover:bg-slate-800 transition-all min-h-10 flex items-center gap-1.5"
                  >
                    <UserPlus className="w-4 h-4" />
                    <span>{t('register') || 'Register'}</span>
                  </Link>
                </div>
              )}
            </nav>

            {/* Actions */}
            <div className="flex items-center gap-2 ml-2">
              <button
                type="button"
                onClick={toggleLanguage}
                aria-label={t('change_language')}
                className="ml-2 min-h-10 px-3 rounded-xl border border-slate-200 bg-white text-sm font-semibold text-slate-700 shadow-sm hover:bg-slate-50 flex items-center justify-center gap-1.5 transition-all"
              >
                <Globe className="w-4 h-4 text-blue-600" />
                <span className="hidden sm:inline">{currentLang === 'en' ? 'हिंदी' : 'English'}</span>
              </button>

              <a
                href="tel:108"
                className="hidden lg:flex min-h-10 px-5 rounded-xl bg-red-500 text-white font-bold shadow-lg shadow-red-500/30 hover:bg-red-600 transition-all flex items-center gap-2"
              >
                <PhoneCall className="w-4 h-4" />
                <span>{t('call_108')}</span>
              </a>

              <button
                type="button"
                onClick={() => setMenuOpen((o) => !o)}
                aria-label="Toggle menu"
                className="lg:hidden min-h-10 min-w-10 rounded-xl border border-slate-200 flex items-center justify-center text-slate-600 hover:bg-slate-50 transition-all"
              >
                {menuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
              </button>
            </div>
          </div>

          {/* Location Bar */}
          <div className="mt-3 bg-blue-50/60 border border-blue-100 rounded-xl p-3 shadow-sm shadow-blue-50/50">
            <div className="flex flex-wrap items-center justify-between gap-3 text-sm">
              <div className="flex items-center gap-2 text-slate-800">
                <MapPin className="w-4 h-4 text-blue-600 shrink-0" />
                <span>
                  {t('location')}:{' '}
                  <strong className="text-blue-700">
                    {pendingGps ? `${pendingGps.label} (${t('ready')})` : location.label}
                  </strong>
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
                  className={cn(
                    'min-h-9 px-3 rounded-lg text-xs font-semibold flex items-center gap-1 transition-all',
                    locating
                      ? 'bg-slate-200 text-slate-500 cursor-not-allowed'
                      : 'bg-white border border-blue-200 text-blue-700 hover:bg-blue-50',
                  )}
                >
                  <Navigation className="w-3 h-3" />
                  <span>{locating ? t('locating') : t('use_gps')}</span>
                </button>
                {pendingGps ? (
                  <button
                    type="button"
                    onClick={applyPendingGPS}
                    className="min-h-9 px-4 rounded-lg bg-blue-600 text-white font-bold text-xs hover:bg-blue-700 transition-all"
                  >
                    {t('apply')}
                  </button>
                ) : (
                  <>
                    <button
                      type="button"
                      onClick={() => setEditingLoc((v) => !v)}
                      className="min-h-9 px-3 rounded-lg border border-slate-300 bg-white text-slate-700 font-semibold text-xs hover:bg-slate-50 transition-all"
                    >
                      {editingLoc ? t('close') : t('change_pincode')}
                    </button>
                    {editingLoc && (
                      <div className="ml-2 flex items-center gap-2">
                        <form onSubmit={handlePinSubmit} className="flex gap-2">
                          <input
                            type="text"
                            inputMode="numeric"
                            maxLength={6}
                            value={pinInput}
                            onChange={(e) => setPinInput(e.target.value)}
                            placeholder={t('pincode_placeholder')}
                            className="min-h-9 px-3 rounded-lg border border-slate-300 bg-white text-sm w-48 focus:ring-2 focus:ring-blue-500 outline-none"
                          />
                          <button
                            type="submit"
                            className="min-h-9 px-3 rounded-lg bg-blue-600 text-white font-bold text-xs hover:bg-blue-700 transition-all"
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
                          className="min-h-9 px-3 rounded-lg border border-slate-300 bg-white text-slate-700 text-xs font-medium hover:bg-slate-50 transition-all"
                        >
                          {t('reset_delhi')}
                        </button>
                      </div>
                    )}
                  </>
                )}
              </div>
            </div>
            {locError && (
              <div className="mt-2 flex items-center gap-2 text-xs text-amber-800">
                <AlertTriangle className="w-3 h-3" />
                <span className="font-medium">{locError}</span>
                {!editingLoc && (
                  <button
                    type="button"
                    onClick={() => setEditingLoc(true)}
                    className="underline font-bold text-blue-600"
                  >
                    {t('change_pincode')}
                  </button>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Mobile Nav Drawer */}
        <AnimatePresence>
          {menuOpen && (
            <motion.div
              initial="hidden"
              animate="visible"
              exit="hidden"
              variants={mobileMenuVariants}
              className="lg:hidden border-t border-slate-200 bg-white px-4 py-3 flex flex-col gap-1"
            >
              {navLinks.map((link) => (
                <Link
                  key={link.to}
                  to={link.to}
                  onClick={() => setMenuOpen(false)}
                  className={cn(
                    'min-h-11 px-3 rounded-xl font-semibold flex items-center gap-2 transition-all',
                    link.urgent
                      ? 'bg-red-50 text-red-600 border border-red-100'
                      : routeLoc.pathname === link.to
                        ? 'bg-blue-50 text-blue-600'
                        : 'text-slate-800 hover:bg-slate-50',
                  )}
                >
                  {link.urgent ? (
                    <Zap className="w-4 h-4" />
                  ) : link.isHospitalAdd ? (
                    <Building2 className="w-4 h-4" />
                  ) : (
                    <Navigation className="w-4 h-4" />
                  )}
                  <span>{link.label}</span>
                </Link>
              ))}
              <div className="mt-2 pt-2 border-t border-slate-100 flex flex-col gap-2">
                {user ? (
                  <>
                    <Link
                      to={getHomeRouteForRole(user.role)}
                      onClick={() => setMenuOpen(false)}
                      className="min-h-11 px-3 rounded-xl bg-blue-50 text-blue-700 border border-blue-200 font-semibold flex items-center justify-center gap-2 transition-all"
                    >
                      <User className="w-4 h-4" />
                      <span>{user.name || t('my_account')}</span>
                    </Link>
                    <button
                      type="button"
                      onClick={handleLogout}
                      className="min-h-11 px-3 rounded-xl border border-red-200 text-red-600 font-semibold flex items-center justify-center gap-2 hover:bg-red-50 transition-all"
                    >
                      <LogOut className="w-4 h-4" />
                      <span>{t('logout')}</span>
                    </button>
                  </>
                ) : (
                  <div className="grid grid-cols-2 gap-2">
                    <Link
                      to="/login"
                      onClick={() => setMenuOpen(false)}
                      className="min-h-11 px-3 rounded-xl border border-slate-200 bg-white text-slate-800 font-semibold flex items-center justify-center gap-2 transition-all"
                    >
                      <LogIn className="w-4 h-4 text-blue-600" />
                      <span>{t('login') || 'Sign In'}</span>
                    </Link>
                    <Link
                      to="/register"
                      onClick={() => setMenuOpen(false)}
                      className="min-h-11 px-3 rounded-xl bg-slate-900 text-white font-semibold flex items-center justify-center gap-2 transition-all"
                    >
                      <UserPlus className="w-4 h-4" />
                      <span>{t('register') || 'Register'}</span>
                    </Link>
                  </div>
                )}
              </div>
              <div className="mt-4 flex items-center gap-2">
                <button
                  type="button"
                  onClick={toggleLanguage}
                  className="flex-1 min-h-10 px-3 rounded-lg border border-slate-200 bg-white text-sm font-semibold text-slate-700 hover:bg-slate-50 flex items-center justify-center gap-1.5"
                >
                  <Globe className="w-4 h-4 text-blue-600" />
                  <span>{currentLang === 'en' ? 'हिंदी' : 'English'}</span>
                </button>
                <a
                  href="tel:108"
                  className="flex-1 min-h-10 px-4 rounded-lg bg-red-500 text-white font-bold flex items-center justify-center gap-2"
                >
                  <PhoneCall className="w-4 h-4" />
                  <span>{t('call_108')}</span>
                </a>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </header>
    </>
  );
}
