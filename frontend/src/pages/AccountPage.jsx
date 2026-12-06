import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  User,
  Mail,
  Phone,
  ShieldCheck,
  Lock,
  LogOut,
  CheckCircle2,
  AlertTriangle,
  Search,
  Droplet,
  Zap,
  Building2,
  ArrowRight,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import {
  Button,
  InputField,
  Label,
  Badge,
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
} from '@/components/ui';

export default function AccountPage() {
  const { user, updateProfile, changePassword, logout } = useAuth();
  const navigate = useNavigate();

  const [name, setName] = useState(user?.name || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [profileMsg, setProfileMsg] = useState('');
  const [profileErr, setProfileErr] = useState('');
  const [savingProfile, setSavingProfile] = useState(false);

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');
  const [passMsg, setPassMsg] = useState('');
  const [passErr, setPassErr] = useState('');
  const [savingPass, setSavingPass] = useState(false);

  const [trackingCode, setTrackingCode] = useState('');

  async function handleProfileSubmit(e) {
    e.preventDefault();
    setProfileMsg('');
    setProfileErr('');
    setSavingProfile(true);
    try {
      await updateProfile({ name, phone });
      setProfileMsg('Profile updated successfully.');
    } catch (err) {
      setProfileErr(err.response?.data?.error || 'Could not update profile');
    } finally {
      setSavingProfile(false);
    }
  }

  async function handlePasswordSubmit(e) {
    e.preventDefault();
    setPassMsg('');
    setPassErr('');
    if (newPassword.length < 6) {
      setPassErr('New password must be at least 6 characters.');
      return;
    }
    if (newPassword !== confirmNewPassword) {
      setPassErr('Passwords do not match.');
      return;
    }
    setSavingPass(true);
    try {
      await changePassword({
        ...(user?.hasPassword ? { currentPassword } : {}),
        newPassword,
      });
      setCurrentPassword('');
      setNewPassword('');
      setConfirmNewPassword('');
      setPassMsg(user?.hasPassword ? 'Password updated successfully.' : 'Password set successfully.');
    } catch (err) {
      setPassErr(err.response?.data?.error || 'Could not update password');
    } finally {
      setSavingPass(false);
    }
  }

  async function handleLogout() {
    await logout();
    navigate('/login');
  }

  function handleTrackSubmit(e) {
    e.preventDefault();
    const cleaned = trackingCode.trim().toUpperCase();
    if (cleaned) navigate(`/request/${encodeURIComponent(cleaned)}`);
  }

  const portalPath =
    user?.role === 'SUPER_ADMIN'
      ? '/super'
      : user?.role === 'HOSPITAL_ADMIN' || user?.role === 'HOSPITAL_STAFF'
        ? '/hospital'
        : null;

  return (
    <div className="max-w-4xl mx-auto space-y-6 py-2">
      {/* Header Card */}
      <Card className="border-slate-200 shadow-sm">
        <CardContent className="p-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 rounded-2xl bg-blue-600 text-white flex items-center justify-center text-xl font-bold shadow-md">
              {(user?.name || user?.email || 'U').charAt(0).toUpperCase()}
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-xl font-bold text-slate-900">{user?.name}</h1>
                <Badge variant="secondary" className="bg-blue-50 text-blue-700 border-blue-200">
                  {user?.role}
                </Badge>
                {user?.emailVerified && (
                  <Badge variant="secondary" className="bg-emerald-50 text-emerald-700 border-emerald-200">
                    Verified
                  </Badge>
                )}
                {user?.googleLinked && (
                  <Badge variant="secondary" className="bg-slate-100 text-slate-700 border-slate-200">
                    Google Linked
                  </Badge>
                )}
              </div>
              <p className="text-sm text-slate-500 mt-1 flex items-center gap-1.5">
                <Mail className="w-3.5 h-3.5" />
                <span>{user?.email}</span>
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {portalPath && (
              <Link to={portalPath}>
                <Button className="bg-blue-600 hover:bg-blue-700 text-white gap-1.5">
                  <Building2 className="w-4 h-4" />
                  <span>Open Portal</span>
                </Button>
              </Link>
            )}
            <Button
              type="button"
              variant="outline"
              onClick={handleLogout}
              className="text-red-600 border-red-200 hover:bg-red-50 gap-1.5"
            >
              <LogOut className="w-4 h-4" />
              <span>Logout</span>
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Quick Actions */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Card className="border-slate-200">
          <CardHeader className="pb-3">
            <CardTitle className="text-base">Quick Emergency Tools</CardTitle>
            <CardDescription>Jump directly to live hospital &amp; blood availability</CardDescription>
          </CardHeader>
          <CardContent className="flex flex-wrap gap-2">
            <Link to="/search">
              <Button variant="outline" size="sm" className="gap-1.5">
                <Search className="w-3.5 h-3.5 text-blue-600" />
                Find Hospitals
              </Button>
            </Link>
            <Link to="/blood">
              <Button variant="outline" size="sm" className="gap-1.5">
                <Droplet className="w-3.5 h-3.5 text-red-600" />
                Blood Search
              </Button>
            </Link>
            <Link to="/sos">
              <Button variant="outline" size="sm" className="gap-1.5 border-red-200 text-red-600 hover:bg-red-50">
                <Zap className="w-3.5 h-3.5" />
                One-Tap SOS
              </Button>
            </Link>
          </CardContent>
        </Card>

        <Card className="border-slate-200">
          <CardHeader className="pb-3">
            <CardTitle className="text-base">Track a Bed Hold Request</CardTitle>
            <CardDescription>Enter your tracking code (e.g. PF-XXXX)</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleTrackSubmit} className="flex gap-2">
              <InputField
                value={trackingCode}
                onChange={(e) => setTrackingCode(e.target.value)}
                placeholder="Enter tracking code"
                className="h-10"
              />
              <Button type="submit" className="bg-slate-900 hover:bg-slate-800 text-white gap-1">
                <span>Track</span>
                <ArrowRight className="w-4 h-4" />
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>

      {/* Profile & Password Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Profile Form */}
        <Card className="border-slate-200">
          <CardHeader>
            <CardTitle className="text-lg flex items-center gap-2">
              <User className="w-5 h-5 text-blue-600" />
              <span>Profile Details</span>
            </CardTitle>
            <CardDescription>Update your contact name and phone number</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleProfileSubmit} className="space-y-4">
              {profileMsg && (
                <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 text-sm flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>{profileMsg}</span>
                </div>
              )}
              {profileErr && (
                <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-600 text-sm flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 shrink-0" />
                  <span>{profileErr}</span>
                </div>
              )}

              <div className="space-y-1.5">
                <Label htmlFor="acc-name">Full Name</Label>
                <InputField
                  id="acc-name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                  minLength={2}
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="acc-phone">Phone Number</Label>
                <div className="relative">
                  <Phone className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <InputField
                    id="acc-phone"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+91 9XXXXXXXXX"
                    className="pl-10"
                  />
                </div>
              </div>

              <Button
                type="submit"
                disabled={savingProfile}
                className="w-full min-h-11 bg-blue-600 hover:bg-blue-700 text-white font-semibold"
              >
                {savingProfile ? 'Saving...' : 'Save Profile'}
              </Button>
            </form>
          </CardContent>
        </Card>

        {/* Password Form */}
        <Card className="border-slate-200">
          <CardHeader>
            <CardTitle className="text-lg flex items-center gap-2">
              <ShieldCheck className="w-5 h-5 text-blue-600" />
              <span>{user?.hasPassword ? 'Change Password' : 'Set Account Password'}</span>
            </CardTitle>
            <CardDescription>
              {user?.hasPassword
                ? 'Keep your account secure with a strong password'
                : 'You signed in with Google. Optionally set a password to also sign in via email.'}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handlePasswordSubmit} className="space-y-4">
              {passMsg && (
                <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 text-sm flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>{passMsg}</span>
                </div>
              )}
              {passErr && (
                <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-600 text-sm flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 shrink-0" />
                  <span>{passErr}</span>
                </div>
              )}

              {user?.hasPassword && (
                <div className="space-y-1.5">
                  <Label htmlFor="curr-pass">Current Password</Label>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <InputField
                      id="curr-pass"
                      type="password"
                      value={currentPassword}
                      onChange={(e) => setCurrentPassword(e.target.value)}
                      required
                      className="pl-10"
                    />
                  </div>
                </div>
              )}

              <div className="space-y-1.5">
                <Label htmlFor="new-pass">New Password</Label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <InputField
                    id="new-pass"
                    type="password"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    required
                    minLength={6}
                    placeholder="Minimum 6 characters"
                    className="pl-10"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="confirm-new-pass">Confirm New Password</Label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <InputField
                    id="confirm-new-pass"
                    type="password"
                    value={confirmNewPassword}
                    onChange={(e) => setConfirmNewPassword(e.target.value)}
                    required
                    minLength={6}
                    className="pl-10"
                  />
                </div>
              </div>

              <Button
                type="submit"
                disabled={savingPass}
                variant="outline"
                className="w-full min-h-11 border-slate-300 font-semibold"
              >
                {savingPass
                  ? 'Updating...'
                  : user?.hasPassword
                    ? 'Update Password'
                    : 'Set Password'}
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
