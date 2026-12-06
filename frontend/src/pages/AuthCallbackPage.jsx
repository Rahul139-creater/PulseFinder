import { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Loader2, AlertTriangle } from 'lucide-react';
import { useAuth, getHomeRouteForRole } from '../context/AuthContext';
import { Button, Card, CardContent } from '@/components/ui';

export default function AuthCallbackPage() {
  const { user, loading, refreshUser, googleLogin } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [error, setError] = useState('');

  useEffect(() => {
    if (!loading && user) {
      navigate(getHomeRouteForRole(user.role), { replace: true });
      return undefined;
    }

    let active = true;

    async function completeAuth() {
      const oauthErr = searchParams.get('error');
      if (oauthErr) {
        if (active) setError('Google authentication could not be completed.');
        return;
      }

      const code = searchParams.get('code');
      const hasVerifier = Boolean(sessionStorage.getItem('google_code_verifier'));

      try {
        let resolvedUser = null;
        if (code && hasVerifier) {
          resolvedUser = await googleLogin();
        } else {
          resolvedUser = await refreshUser();
        }

        if (!active) return;

        if (resolvedUser) {
          navigate(getHomeRouteForRole(resolvedUser.role), { replace: true });
        } else if (!loading) {
          setError('Your login session could not be verified. Please try signing in again.');
        }
      } catch (err) {
        if (active) {
          setError(err.response?.data?.error || err.message || 'Authentication failed.');
        }
      }
    }

    completeAuth();
    return () => {
      active = false;
    };
  }, [user, loading, searchParams, refreshUser, googleLogin, navigate]);

  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
      <Card className="w-full max-w-md shadow-lg border-slate-200">
        <CardContent className="p-8 text-center space-y-4">
          {error ? (
            <>
              <div className="w-12 h-12 rounded-2xl bg-red-50 text-red-600 flex items-center justify-center mx-auto">
                <AlertTriangle className="w-6 h-6" />
              </div>
              <h1 className="text-xl font-bold text-slate-900">Sign-In Failed</h1>
              <p className="text-sm text-slate-600">{error}</p>
              <Link to="/login" className="block pt-2">
                <Button className="w-full min-h-11 bg-blue-600 hover:bg-blue-700 text-white">
                  Back to Sign In
                </Button>
              </Link>
            </>
          ) : (
            <>
              <Loader2 className="w-10 h-10 text-blue-600 animate-spin mx-auto" />
              <h1 className="text-xl font-bold text-slate-900">Completing Sign-In...</h1>
              <p className="text-sm text-slate-500">
                Verifying your Google account and preparing your session.
              </p>
            </>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
