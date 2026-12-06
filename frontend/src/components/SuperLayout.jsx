import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  Building2,
  Users,
  FileText,
  Settings,
  LogOut,
  ExternalLink,
  Shield,
  Flag,
  Activity,
  BarChart3,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function SuperLayout({ children }) {
  const { user, logout } = useAuth();
  const loc = useLocation();
  const navigate = useNavigate();

  const navItems = [
    { to: '/super', label: 'Overview', icon: LayoutDashboard },
    { to: '/super/hospitals', label: 'Hospitals', icon: Building2 },
    { to: '/super/reports', label: 'Reports', icon: Flag },
    { to: '/super/analytics', label: 'Analytics', icon: BarChart3 },
    { to: '/super/users', label: 'Users & Cities', icon: Users },
    { to: '/super/audit', label: 'Audit Logs', icon: FileText },
    { to: '/super/settings', label: 'Settings & News', icon: Settings },
  ];

  async function handleLogout() {
    await logout();
    navigate('/login');
  }

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col md:flex-row">
      {/* Blue-Slate Control Room Sidebar */}
      <aside className="md:w-64 bg-gradient-to-b from-[#0B2259] via-[#0F172A] to-[#0F172A] text-slate-100 flex flex-col justify-between p-4 shrink-0 border-r border-slate-800">
        <div className="space-y-6">
          <div className="flex items-center justify-between gap-2 pb-4 border-b border-white/10">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-10 h-10 rounded-xl bg-blue-600 flex items-center justify-center shadow-lg shadow-blue-600/30 shrink-0">
                <Shield className="w-5 h-5 text-white" />
              </div>
              <div className="min-w-0">
                <div className="font-bold text-sm text-white flex items-center gap-1.5">
                  <span>Super Admin</span>
                  <Activity className="w-3.5 h-3.5 text-emerald-400" />
                </div>
                <div className="text-[11px] text-blue-200/80 truncate">{user?.email}</div>
              </div>
            </div>
          </div>

          <nav className="flex md:flex-col gap-1.5 overflow-x-auto">
            {navItems.map(({ to, label, icon: Icon }) => {
              const active = loc.pathname === to;
              return (
                <Link
                  key={to}
                  to={to}
                  className={`min-h-11 px-3.5 rounded-xl flex items-center gap-2.5 text-sm font-semibold whitespace-nowrap transition ${
                    active
                      ? 'bg-blue-600 text-white shadow-md shadow-blue-600/30'
                      : 'text-slate-300 hover:bg-white/10 hover:text-white'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span>{label}</span>
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="hidden md:block space-y-1.5 border-t border-white/10 pt-4">
          <Link
            to="/"
            className="min-h-10 px-3 rounded-xl text-xs font-semibold text-slate-300 hover:bg-white/10 flex items-center gap-2 transition"
          >
            <ExternalLink className="w-4 h-4" />
            <span>Public Site</span>
          </Link>
          <button
            type="button"
            onClick={handleLogout}
            className="w-full min-h-10 px-3 rounded-xl text-xs font-semibold text-red-400 hover:bg-red-500/10 flex items-center gap-2 transition"
          >
            <LogOut className="w-4 h-4" />
            <span>Logout</span>
          </button>
        </div>
      </aside>

      <main className="flex-1 p-4 md:p-6 lg:p-8 max-w-7xl w-full overflow-x-auto">{children}</main>
    </div>
  );
}
