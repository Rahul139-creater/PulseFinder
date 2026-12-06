import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Activity, Mail, Lock, AlertTriangle, Eye, EyeOff } from 'lucide-react';
import { useAuth, getHomeRouteForRole } from '../context/AuthContext';
import GoogleButton from '../components/GoogleButton';
import AuthSplitLayout from '../components/AuthSplitLayout';
import {
  Button,
  InputField,
  Label,
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
  CardFooter,
} from '@/components/ui';

const OAUTH_ERROR_MAP = {
  google_not_configured: 'Google OAuth is not configured on the server yet.',
  google_cancelled: 'Google sign-in was cancelled.',
  google_state_mismatch: 'Security verification failed during Google sign-in. Please try again.',
  google_failed: 'Could not complete Google sign-in. Please try again.',
  account_inactive: 'Your account is currently inactive. Please contact support.',
};

export default function LoginPage() {
  const { login, startGoogleLogin } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const { t } = useTranslation();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);

  useEffect(() => {
    const oauthErr = searchParams.get('error');
    if (oauthErr) {
      setError(OAUTH_ERROR_MAP[oauthErr] || 'Authentication failed. Please try again.');
    }
  }, [searchParams]);

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const user = await login(email, password);
      const fromPath = location.state?.from?.pathname;
      const target = fromPath && fromPath !== '/login' ? fromPath : getHomeRouteForRole(user.role);
      navigate(target, { replace: true });
    } catch (err) {
      const data = err.response?.data;
      if (data?.code === 'EMAIL_NOT_VERIFIED' && data?.otpId) {
        navigate(
          `/verify-otp?otpId=${encodeURIComponent(data.otpId)}&email=${encodeURIComponent(data.email || email)}`
        );
        return;
      }
      setError(data?.error || 'Login failed');
    } finally {
      setSubmitting(false);
    }
  }

  function handleGoogleLogin() {
    setError('');
    setGoogleLoading(true);
    startGoogleLogin();
  }

  return (
    <AuthSplitLayout
      badge="Hospital & Citizen Portal"
      mottoTitle="Every Second Counts in an Emergency."
      mottoSubtitle="Sign in to track bed holds, coordinate hospital referrals, or manage live ICU, ventilator, and blood inventory."
    >
      <Card className="shadow-xl shadow-blue-900/5 border-blue-100/80 bg-white overflow-hidden rounded-2xl">
        <CardHeader className="bg-gradient-to-r from-blue-50/80 to-white px-6 py-4 border-b border-slate-100">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-blue-600 to-blue-700 text-white flex items-center justify-center shadow-md shadow-blue-500/25">
              <Activity className="w-5 h-5" />
            </div>
            <div className="text-left">
              <CardTitle className="text-xl font-bold text-slate-900">
                {t('login') || 'Sign In'}
              </CardTitle>
              <CardDescription className="text-slate-500 text-xs">
                Access your account, hospital portal, or admin control room
              </CardDescription>
            </div>
          </div>
        </CardHeader>

        <CardContent className="px-6 pt-4 pb-4 space-y-3.5">
          {error && (
            <div className="bg-red-50 border border-red-200 text-[#DC2626] rounded-xl p-2.5 text-xs flex items-start gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          <GoogleButton
            onClick={handleGoogleLogin}
            loading={googleLoading}
            disabled={submitting}
            label={t('google_login') || 'Continue with Google'}
          />

          <div className="relative">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-slate-200" />
            </div>
            <div className="relative flex justify-center text-[11px] uppercase tracking-wider">
              <span className="px-2.5 bg-white text-slate-400 font-medium">
                {t('or_continue_with') || 'or continue with email'}
              </span>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="space-y-3">
            <div className="space-y-1">
              <Label htmlFor="login-email" className="text-xs font-semibold">
                {t('email_label') || 'Email'}
              </Label>
              <div className="relative">
                <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <InputField
                  id="login-email"
                  placeholder="you@example.com"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="pl-9 h-10"
                />
              </div>
            </div>

            <div className="space-y-1">
              <Label htmlFor="login-password" className="text-xs font-semibold">
                {t('password_label') || 'Password'}
              </Label>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <InputField
                  id="login-password"
                  placeholder="••••••••"
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="pl-9 pr-9 h-10"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <Button
              type="submit"
              disabled={submitting || googleLoading}
              className="w-full h-10 bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800 text-white font-bold text-sm shadow-md shadow-blue-500/25 transition-all active:scale-[0.98]"
            >
              {submitting ? 'Signing in...' : t('login') || 'Sign In'}
            </Button>
          </form>
        </CardContent>

        <CardFooter className="bg-slate-50/80 border-t border-slate-100 px-6 py-3.5 justify-center">
          <p className="text-xs text-slate-600 text-center">
            New to PulseFinder?
            <Link
              to="/register"
              className="ml-1.5 font-semibold text-blue-600 hover:text-blue-700 transition-colors"
            >
              {t('create_account') || 'Create Account'}
            </Link>
          </p>
        </CardFooter>
      </Card>
    </AuthSplitLayout>
  );
}
