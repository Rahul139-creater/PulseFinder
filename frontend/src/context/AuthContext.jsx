import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  getAuthProviders,
  registerAccount,
  verifyAccountOtp,
  resendAccountOtp,
  loginAccount,
  logoutAccount,
  fetchCurrentUser,
  updateUserProfile,
  changeUserPassword,
  completeGoogleSpaLogin,
} from '../services/authApi';

const AuthContext = createContext(null);

export function getHomeRouteForRole(role) {
  if (role === 'SUPER_ADMIN') return '/super';
  if (role === 'HOSPITAL_ADMIN' || role === 'HOSPITAL_STAFF') return '/hospital';
  return '/account';
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [googleEnabled, setGoogleEnabled] = useState(true);

  const refreshUser = useCallback(async () => {
    try {
      const data = await fetchCurrentUser();
      setUser(data.user || null);
      return data.user || null;
    } catch {
      setUser(null);
      return null;
    }
  }, []);

  useEffect(() => {
    Promise.all([
      refreshUser(),
      getAuthProviders()
        .then((res) => setGoogleEnabled(Boolean(res?.googleEnabled)))
        .catch(() => setGoogleEnabled(false)),
    ]).finally(() => setLoading(false));
  }, [refreshUser]);

  async function login(email, password) {
    const data = await loginAccount({ email, password });
    setUser(data.user);
    return data.user;
  }

  async function register(payload) {
    return registerAccount(payload);
  }

  async function verifyOtp(payload) {
    const data = await verifyAccountOtp(payload);
    if (data.user) setUser(data.user);
    return data;
  }

  async function resendOtp(email) {
    return resendAccountOtp(email);
  }

  function startGoogleLogin() {
    window.location.href = '/api/auth/google';
  }

  const googleLogin = useCallback(async () => {
    const code = new URLSearchParams(window.location.search).get('code');
    const codeVerifier = sessionStorage.getItem('google_code_verifier');

    if (!code || !codeVerifier) {
      throw new Error('Missing Google OAuth callback parameters');
    }

    sessionStorage.removeItem('google_code_verifier');
    const data = await completeGoogleSpaLogin({ code, codeVerifier });
    setUser(data.user);
    return data.user;
  }, []);

  async function updateProfile(payload) {
    const data = await updateUserProfile(payload);
    if (data.user) setUser(data.user);
    return data;
  }

  async function changePassword(payload) {
    const data = await changeUserPassword(payload);
    if (data.user) setUser(data.user);
    return data;
  }

  async function logout() {
    await logoutAccount().catch(() => {});
    setUser(null);
  }

  return (
    <AuthContext.Provider
      value={{
        user,
        setUser,
        loading,
        googleEnabled,
        refreshUser,
        login,
        register,
        verifyOtp,
        resendOtp,
        startGoogleLogin,
        googleLogin,
        updateProfile,
        changePassword,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
