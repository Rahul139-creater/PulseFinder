import api from './api';

export async function fetchPublicMeta() {
  const { data } = await api.get('/public/meta');
  return data;
}

export async function fetchNearbyHospitals(params) {
  const cleanParams = {};
  Object.entries(params || {}).forEach(([k, v]) => {
    if (v !== '' && v !== null && v !== undefined) {
      cleanParams[k] = v;
    }
  });
  const { data } = await api.get('/hospitals/nearby', { params: cleanParams });
  return data;
}

export async function fetchHospitalSuggestions(q) {
  if (!q || !q.trim()) return [];
  const { data } = await api.get('/hospitals/suggest', { params: { q: q.trim() } });
  return data.suggestions || [];
}

export async function fetchHospitalDetail(slug) {
  const { data } = await api.get(`/hospitals/${slug}`);
  return data.hospital;
}

export async function triggerSos(payload) {
  const { data } = await api.post('/sos', payload);
  return data;
}

export async function fetchBloodSearch(params) {
  const cleanParams = {};
  Object.entries(params || {}).forEach(([k, v]) => {
    if (v !== '' && v !== null && v !== undefined) {
      cleanParams[k] = v;
    }
  });
  const { data } = await api.get('/blood/search', { params: cleanParams });
  return data;
}

// Public User Auth APIs
export async function registerUser(payload) {
  const { data } = await api.post('/public/register', payload);
  return data;
}

export async function verifyOtp(payload) {
  const { data } = await api.post('/public/verify-otp', payload);
  return data;
}

export async function getGoogleAuthUrl() {
  const { data } = await api.get('/public/google-auth-url');
  return data;
}

export async function googleLogin(payload) {
  const { data } = await api.post('/public/google-login', payload);
  return data;
}
