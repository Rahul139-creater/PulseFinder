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
    { to: '/super/users', label: 'Users & Cities', icon: Users },
    { to: '/super/audit', label: 'Audit Logs', icon: FileText },
    { to: '/super/settings', label: 'Settings & News', icon: Settings },
  ];

  async function handleLogout() {
    await logout();
    navigate('/login');
  }

  return (
    <div className="min-h-screen bg-slate-100 flex flex-col md:flex-row">
      {/* Dark Control Room Sidebar */}
      <aside className="md:w-64 bg-slate-900 text-slate-100 flex flex-col justify-between p-4 shrink-0">
        <div className="space-y-6">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-lg bg-[#1D4ED8] flex items-center justify-center">
              <Shield className="w-5 h-5 text-white" />
            </div>
            <div>
              <div className="font-bold text-sm text-white">Super Admin</div>
              <div className="text-[11px] text-slate-400">{user?.email}</div>
            </div>
          </div>

          <nav className="flex md:flex-col gap-1 overflow-x-auto">
            {navItems.map(({ to, label, icon: Icon }) => {
              const active = loc.pathname === to;
              return (
                <Link
                  key={to}
                  to={to}
                  className={`min-h-11 px-3 rounded-xl flex items-center gap-2.5 text-sm font-semibold whitespace-nowrap transition ${
                    active
                      ? 'bg-[#1D4ED8] text-white'
                      : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span>{label}</span>
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="hidden md:block space-y-2 border-t border-slate-800 pt-4">
          <Link
            to="/"
            className="min-h-10 px-3 rounded-lg text-xs font-semibold text-slate-300 hover:bg-slate-800 flex items-center gap-2"
          >
            <ExternalLink className="w-4 h-4" />
            <span>Public Site</span>
          </Link>
          <button
            type="button"
            onClick={handleLogout}
            className="w-full min-h-10 px-3 rounded-lg text-xs font-semibold text-red-400 hover:bg-slate-800 flex items-center gap-2"
          >
            <LogOut className="w-4 h-4" />
            <span>Logout</span>
          </button>
        </div>
      </aside>

      <main className="flex-1 p-4 md:p-6 overflow-x-auto">{children}</main>
    </div>
  );
}
