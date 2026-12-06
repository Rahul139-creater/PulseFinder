import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  BedDouble,
  Droplet,
  Stethoscope,
  Users,
  Building2,
  LogOut,
  ExternalLink,
  Clock,
  ArrowLeftRight,
  BarChart3,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function HospitalLayout({ children }) {
  const { user, logout } = useAuth();
  const loc = useLocation();
  const navigate = useNavigate();

  const navItems = [
    { to: '/hospital', label: 'Overview', icon: LayoutDashboard },
    { to: '/hospital/resources', label: 'Beds & O2', icon: BedDouble },
    { to: '/hospital/requests', label: 'Requests', icon: Clock },
    { to: '/hospital/referrals', label: 'Referrals', icon: ArrowLeftRight },
    { to: '/hospital/blood', label: 'Blood', icon: Droplet },
    { to: '/hospital/analytics', label: 'Analytics', icon: BarChart3 },
    ...(user?.role === 'HOSPITAL_ADMIN'
      ? [
          { to: '/hospital/departments', label: 'Depts', icon: Stethoscope },
          { to: '/hospital/staff', label: 'Staff', icon: Users },
          { to: '/hospital/profile', label: 'Profile', icon: Building2 },
        ]
      : []),
  ];

  async function handleLogout() {
    await logout();
    navigate('/login');
  }

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col md:flex-row pb-16 md:pb-0">
      {/* Desktop Left Sidebar */}
      <aside className="hidden md:flex md:w-64 bg-white border-r border-slate-200 flex-col justify-between p-4 shrink-0">
        <div className="space-y-6">
          <div>
            <div className="text-xs font-bold uppercase tracking-wider text-[#1D4ED8]">
              Hospital Portal
            </div>
            <div className="font-bold text-slate-900 text-base mt-1 leading-snug">
              {user?.hospital?.name || 'My Hospital'}
            </div>
            <div className="text-xs text-slate-500 mt-0.5">{user?.email}</div>
          </div>

          <nav className="space-y-1">
            {navItems.map(({ to, label, icon: Icon }) => {
              const active = loc.pathname === to;
              return (
                <Link
                  key={to}
                  to={to}
                  className={`min-h-11 px-3 rounded-xl flex items-center gap-2.5 text-sm font-semibold transition ${
                    active ? 'bg-blue-50 text-[#1D4ED8]' : 'text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span>{label}</span>
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="space-y-2 border-t border-slate-200 pt-4">
          <Link
            to="/"
            className="min-h-10 px-3 rounded-lg text-xs font-semibold text-slate-600 hover:bg-slate-100 flex items-center gap-2"
          >
            <ExternalLink className="w-4 h-4" />
            <span>Public Site</span>
          </Link>
          <button
            type="button"
            onClick={handleLogout}
            className="w-full min-h-10 px-3 rounded-lg text-xs font-semibold text-[#DC2626] hover:bg-red-50 flex items-center gap-2"
          >
            <LogOut className="w-4 h-4" />
            <span>Logout</span>
          </button>
        </div>
      </aside>

      {/* Mobile Top Bar */}
      <header className="md:hidden bg-white border-b border-slate-200 px-4 py-3 flex items-center justify-between">
        <div>
          <div className="font-bold text-slate-900 text-sm">{user?.hospital?.name}</div>
          <div className="text-xs text-slate-500">{user?.role}</div>
        </div>
        <button
          type="button"
          onClick={handleLogout}
          className="min-h-10 px-3 rounded-lg border border-slate-300 text-xs font-semibold text-[#DC2626]"
        >
          Logout
        </button>
      </header>

      {/* Main Content */}
      <main className="flex-1 p-4 md:p-6 max-w-5xl w-full">{children}</main>

      {/* Mobile Bottom Tabs */}
      <nav className="md:hidden fixed bottom-0 inset-x-0 bg-white border-t border-slate-200 flex justify-around py-1.5 z-30">
        {navItems.slice(0, 5).map(({ to, label, icon: Icon }) => {
          const active = loc.pathname === to;
          return (
            <Link
              key={to}
              to={to}
              className={`flex flex-col items-center justify-center px-2 py-1 text-[11px] font-semibold ${
                active ? 'text-[#1D4ED8]' : 'text-slate-600'
              }`}
            >
              <Icon className="w-5 h-5 mb-0.5" />
              <span>{label}</span>
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
