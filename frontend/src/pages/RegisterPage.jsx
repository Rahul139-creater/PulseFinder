import { Link, useNavigate } from 'react-router-dom';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Mail, Lock, User, Phone, AlertTriangle, Loader2, Eye, EyeOff } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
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

export default function RegisterPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { register, startGoogleLogin } = useAuth();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');

    if (password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }
    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await register({ name, email, phone, password });
      if (res.ok && res.otpId) {
        navigate(
          `/verify-otp?otpId=${encodeURIComponent(res.otpId)}&email=${encodeURIComponent(email)}&sent=${res.emailSent ? '1' : '0'}`
        );
      } else {
        setError(res.message || 'Registration failed');
      }
    } catch (err) {
      setError(err.response?.data?.error || err.message || 'Registration failed');
    } finally {
      setSubmitting(false);
    }
  }

  function handleGoogleSignup() {
    setError('');
    setGoogleLoading(true);
    startGoogleLogin();
  }

  return (
    <AuthSplitLayout
      badge="Create Citizen Account"
      mottoTitle="Fast Access When Care Cannot Wait."
      mottoSubtitle="Register in seconds to save emergency contacts, track live bed hold requests, and verify with instant OTP or Google."
    >
      <Card className="shadow-xl shadow-blue-900/5 border-blue-100/80 bg-white overflow-hidden rounded-2xl">
        <CardHeader className="bg-gradient-to-r from-blue-50/80 to-white px-6 py-4 border-b border-slate-100">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-blue-600 to-blue-700 text-white flex items-center justify-center shadow-md shadow-blue-500/25">
              <User className="w-5 h-5" />
            </div>
            <div className="text-left">
              <CardTitle className="text-xl font-bold text-slate-900">
                {t('register') || 'Create Account'}
              </CardTitle>
              <CardDescription className="text-slate-500 text-xs">
                {t('register_sub') || 'Track requests and manage emergency details'}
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
            onClick={handleGoogleSignup}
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
                {t('or_continue_with') || 'or register with email'}
              </span>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <div className="space-y-1">
                <Label htmlFor="reg-name" className="text-xs font-semibold">
                  {t('name_label') || 'Full Name'}
                </Label>
                <div className="relative">
                  <User className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <InputField
                    id="reg-name"
                    placeholder="Your name"
                    type="text"
                    required
                    minLength={2}
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="pl-9 h-10"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <Label htmlFor="reg-phone" className="text-xs font-semibold">
                  {t('phone_label') || 'Phone (optional)'}
                </Label>
                <div className="relative">
                  <Phone className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <InputField
                    id="reg-phone"
                    placeholder="+91 9XXXXXXXXX"
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="pl-9 h-10"
                  />
                </div>
              </div>
            </div>

            <div className="space-y-1">
              <Label htmlFor="reg-email" className="text-xs font-semibold">
                {t('email_label') || 'Email'}
              </Label>
              <div className="relative">
                <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <InputField
                  id="reg-email"
                  placeholder="you@example.com"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="pl-9 h-10"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <div className="space-y-1">
                <Label htmlFor="reg-password" className="text-xs font-semibold">
                  {t('password_label') || 'Password'}
                </Label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <InputField
                    id="reg-password"
                    placeholder="Min 6 chars"
                    type={showPassword ? 'text' : 'password'}
                    required
                    minLength={6}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="pl-9 pr-8 h-10"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <div className="space-y-1">
                <Label htmlFor="reg-confirm" className="text-xs font-semibold">
                  Confirm Password
                </Label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <InputField
                    id="reg-confirm"
                    placeholder="Re-enter"
                    type={showPassword ? 'text' : 'password'}
                    required
                    minLength={6}
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    className="pl-9 h-10"
                  />
                </div>
              </div>
            </div>

            <Button
              type="submit"
              disabled={submitting || googleLoading}
              className="w-full h-10 bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800 text-white font-bold text-sm shadow-md shadow-blue-500/25 transition-all active:scale-[0.98]"
            >
              {submitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin mr-2" />
                  {t('registering') || 'Creating account...'}
                </>
              ) : (
                t('create_account') || 'Create Account'
              )}
            </Button>
          </form>
        </CardContent>

        <CardFooter className="bg-slate-50/80 border-t border-slate-100 px-6 py-3 justify-center">
          <p className="text-xs text-slate-600 text-center">
            {t('already_have_account') || 'Already have an account?'}
            <Link
              to="/login"
              className="ml-1.5 font-semibold text-blue-600 hover:text-blue-700 transition-colors"
            >
              {t('login') || 'Sign In'}
            </Link>
          </p>
        </CardFooter>
      </Card>
    </AuthSplitLayout>
  );
}
