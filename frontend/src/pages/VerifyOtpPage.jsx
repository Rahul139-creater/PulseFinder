import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { Mail, AlertTriangle, CheckCircle2, Loader2, RotateCcw } from 'lucide-react';
import { useAuth, getHomeRouteForRole } from '../context/AuthContext';
import AuthSplitLayout from '../components/AuthSplitLayout';
import {
  Button,
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
  CardFooter,
} from '@/components/ui';

export default function VerifyOtpPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const { verifyOtp, resendOtp } = useAuth();

  const [otp, setOtp] = useState('');
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [resending, setResending] = useState(false);
  const [countdown, setCountdown] = useState(60);
  const [otpInputs, setOtpInputs] = useState(Array(6).fill(''));

  const otpId = searchParams.get('otpId');
  const email = searchParams.get('email') || '';
  const emailSent = searchParams.get('sent') !== '0';

  useEffect(() => {
    if (!otpId) {
      navigate('/register', { replace: true });
      return;
    }
    setCountdown(60);
  }, [otpId, navigate]);

  useEffect(() => {
    if (countdown <= 0) return undefined;
    const timer = setTimeout(() => setCountdown((c) => c - 1), 1000);
    return () => clearTimeout(timer);
  }, [countdown]);

  const handleOtpChange = (index, value) => {
    if (!/^\d?$/.test(value)) return;
    const newInputs = [...otpInputs];
    newInputs[index] = value;
    setOtpInputs(newInputs);
    setOtp(newInputs.join(''));
    if (value && index < 5) {
      document.getElementById(`otp-${index + 1}`)?.focus();
    }
  };

  const handleKeyDown = (index, e) => {
    if (e.key === 'Backspace' && !otpInputs[index] && index > 0) {
      document.getElementById(`otp-${index - 1}`)?.focus();
    }
  };

  const handlePaste = (e) => {
    const pasted = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, 6);
    if (pasted.length > 0) {
      const padded = pasted.split('').concat(Array(6).fill('')).slice(0, 6);
      setOtpInputs(padded);
      setOtp(pasted);
      const focusIdx = Math.min(pasted.length, 5);
      document.getElementById(`otp-${focusIdx}`)?.focus();
    }
    e.preventDefault();
  };

  async function handleSubmit(e) {
    e.preventDefault();
    if (otp.length !== 6) return;
    setError('');
    setInfo('');
    setSubmitting(true);
    try {
      const res = await verifyOtp({ otpId, otp });
      if (res.ok) {
        const dest = res.user ? getHomeRouteForRole(res.user.role) : '/account';
        navigate(dest, { replace: true });
      } else {
        setError(t('otp_invalid') || 'Invalid or expired OTP');
      }
    } catch (err) {
      setError(err.response?.data?.error || t('otp_invalid') || 'Invalid or expired OTP');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleResend() {
    if (countdown > 0 || !email) return;
    setError('');
    setInfo('');
    setResending(true);
    try {
      const res = await resendOtp(email);
      if (res.otpId) {
        setSearchParams(
          {
            otpId: res.otpId,
            email,
            sent: res.emailSent ? '1' : '0',
          },
          { replace: true }
        );
      }
      setOtpInputs(Array(6).fill(''));
      setOtp('');
      setCountdown(60);
      setInfo(res.message || 'A new OTP has been sent.');
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to resend OTP');
    } finally {
      setResending(false);
    }
  }

  return (
    <AuthSplitLayout
      badge="Email Verification"
      mottoTitle="One Quick Step to Verify Your Account."
      mottoSubtitle="Verification protects hospital bed hold requests and keeps emergency coordination reliable."
    >
      <Card className="shadow-xl shadow-blue-900/5 border-blue-100/80 bg-white/90 backdrop-blur-xl overflow-hidden rounded-3xl">
        <CardHeader className="bg-gradient-to-r from-blue-50/80 to-white px-7 pt-7 pb-5 border-b border-slate-100">
          <div className="flex items-center gap-3.5">
            <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-blue-600 to-blue-700 text-white flex items-center justify-center shadow-lg shadow-blue-500/30">
              <Mail className="w-6 h-6" />
            </div>
            <div className="text-left">
              <CardTitle className="text-2xl font-bold text-slate-900">
                {t('verify_otp') || 'Verify OTP'}
              </CardTitle>
              <CardDescription className="text-slate-500 text-xs mt-0.5">
                {t('enter_otp') || 'Enter the 6-digit code sent to your email'}
              </CardDescription>
            </div>
          </div>
        </CardHeader>

        <CardContent className="px-7 pt-6 pb-8 space-y-5">
          {error && (
            <div className="bg-red-50 border border-red-200 text-[#DC2626] rounded-xl p-3 text-sm flex items-start gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {info && (
            <div className="bg-emerald-50 border border-emerald-200 text-emerald-700 rounded-xl p-3 text-sm flex items-start gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{info}</span>
            </div>
          )}

          <div className="text-sm text-slate-600 text-center space-y-1">
            <p>
              {t('otp_sent') || 'OTP sent to'}{' '}
              <span className="font-semibold text-slate-900">{email}</span>
            </p>
            {!emailSent && (
              <p className="text-xs text-slate-500">
                SMTP is in dev mode — view your OTP in{' '}
                <Link to="/dev-inbox" className="text-blue-600 font-semibold underline">
                  Dev Inbox
                </Link>
                .
              </p>
            )}
          </div>

          <form onSubmit={handleSubmit} className="space-y-5">
            <div className="flex gap-2 justify-center" role="group" aria-label="OTP inputs">
              {Array.from({ length: 6 }).map((_, i) => (
                <input
                  key={i}
                  id={`otp-${i}`}
                  type="text"
                  maxLength={1}
                  inputMode="numeric"
                  pattern="[0-9]*"
                  value={otpInputs[i]}
                  onChange={(e) => handleOtpChange(i, e.target.value)}
                  onKeyDown={(e) => handleKeyDown(i, e)}
                  onPaste={handlePaste}
                  autoComplete="one-time-code"
                  autoFocus={i === 0}
                  className="w-11 h-13 text-center text-2xl font-bold rounded-xl border-2 border-slate-200 bg-white focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20 transition-all"
                />
              ))}
            </div>

            <Button
              type="submit"
              disabled={submitting || otp.length !== 6}
              className="w-full min-h-12 bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800 text-white font-bold text-base shadow-lg shadow-blue-500/25 transition-all active:scale-[0.98]"
            >
              {submitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin mr-2" />
                  {t('verifying') || 'Verifying...'}
                </>
              ) : (
                t('verify_and_continue') || 'Verify & Continue'
              )}
            </Button>
          </form>

          <div className="text-center">
            {countdown > 0 ? (
              <p className="text-sm text-slate-500">Resend code in {countdown}s</p>
            ) : (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={handleResend}
                disabled={resending || !email}
                className="text-blue-600 hover:text-blue-700"
              >
                {resending ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin mr-1.5" />
                    {t('resending') || 'Resending...'}
                  </>
                ) : (
                  <>
                    <RotateCcw className="w-4 h-4 mr-1.5" />
                    {t('resend_otp') || 'Resend OTP'}
                  </>
                )}
              </Button>
            )}
          </div>
        </CardContent>

        <CardFooter className="bg-slate-50/80 border-t border-slate-100 px-7 py-4 justify-center">
          <p className="text-sm text-slate-600 text-center">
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
