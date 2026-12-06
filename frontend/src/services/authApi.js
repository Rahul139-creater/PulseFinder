import api from './api';

export async function getAuthProviders() {
  const { data } = await api.get('/auth/providers');
  return data;
}

export async function registerAccount(payload) {
  const { data } = await api.post('/auth/register', payload);
  return data;
}

export async function verifyAccountOtp(payload) {
  const { data } = await api.post('/auth/verify-otp', payload);
  return data;
}

export async function resendAccountOtp(email) {
  const { data } = await api.post('/auth/resend-otp', { email });
  return data;
}

export async function loginAccount(payload) {
  const { data } = await api.post('/auth/login', payload);
  return data;
}

export async function logoutAccount() {
  const { data } = await api.post('/auth/logout');
  return data;
}

export async function fetchCurrentUser() {
  const { data } = await api.get('/auth/me');
  return data;
}

export async function updateUserProfile(payload) {
  const { data } = await api.put('/auth/profile', payload);
  return data;
}

export async function changeUserPassword(payload) {
  const { data } = await api.post('/auth/change-password', payload);
  return data;
}

export async function completeGoogleSpaLogin(payload) {
  const { data } = await api.post('/public/google-login', payload);
  return data;
}
