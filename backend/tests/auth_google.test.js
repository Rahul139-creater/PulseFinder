import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { env } from '../src/config/env.js';
import {
  sanitizeUser,
  isGoogleOAuthConfigured,
  createGoogleAuthRequest,
} from '../src/services/authService.js';
import {
  providersHandler,
  googleStartHandler,
  googleCallbackHandler,
  registerHandler,
  loginHandler,
} from '../src/controllers/authController.js';

function createMockRes() {
  const res = {
    statusCode: 200,
    body: null,
    redirectUrl: null,
    cookies: {},
    clearedCookies: [],
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(payload) {
      this.body = payload;
      return this;
    },
    cookie(name, value, opts) {
      this.cookies[name] = { value, opts };
      return this;
    },
    clearCookie(name) {
      this.clearedCookies.push(name);
      return this;
    },
    redirect(url) {
      this.redirectUrl = url;
      return this;
    },
  };
  return res;
}

describe('Auth & Arctic Google OAuth Unit Tests', () => {
  const origClientId = env.google.clientId;
  const origClientSecret = env.google.clientSecret;
  const origCallback = env.google.callbackUrl;

  beforeEach(() => {
    env.google.clientId = 'test-google-client-id';
    env.google.clientSecret = 'test-google-client-secret';
    env.google.callbackUrl = 'http://localhost:5000/api/auth/google/callback';
  });

  afterEach(() => {
    env.google.clientId = origClientId;
    env.google.clientSecret = origClientSecret;
    env.google.callbackUrl = origCallback;
    vi.restoreAllMocks();
  });

  it('sanitizeUser strips password_hash and exposes hasPassword & googleLinked flags', () => {
    const clean = sanitizeUser({
      _id: 'u1',
      name: 'Test User',
      email: 'test@example.com',
      password_hash: 'secret_hash',
      googleId: 'g123',
      role: 'PUBLIC_USER',
      isVerified: true,
      emailVerified: true,
      active: true,
    });

    expect(clean.password_hash).toBeUndefined();
    expect(clean.hasPassword).toBe(true);
    expect(clean.googleLinked).toBe(true);
    expect(clean.role).toBe('PUBLIC_USER');
  });

  it('createGoogleAuthRequest generates Arctic PKCE URL with state and code_challenge', () => {
    expect(isGoogleOAuthConfigured()).toBe(true);
    const { authUrl, state, codeVerifier } = createGoogleAuthRequest();

    const parsed = new URL(authUrl);
    expect(parsed.origin).toBe('https://accounts.google.com');
    expect(parsed.searchParams.get('client_id')).toBe('test-google-client-id');
    expect(parsed.searchParams.get('redirect_uri')).toBe('http://localhost:5000/api/auth/google/callback');
    expect(parsed.searchParams.get('state')).toBe(state);
    expect(parsed.searchParams.get('code_challenge_method')).toBe('S256');
    expect(parsed.searchParams.get('code_challenge')).toBeTruthy();
    expect(codeVerifier.length).toBeGreaterThan(20);
  });

  it('providersHandler reports googleEnabled accurately', async () => {
    const res1 = createMockRes();
    await providersHandler({}, res1);
    expect(res1.body).toEqual({ googleEnabled: true });

    env.google.clientId = '';
    const res2 = createMockRes();
    await providersHandler({}, res2);
    expect(res2.body).toEqual({ googleEnabled: false });
  });

  it('googleStartHandler sets httpOnly state & verifier cookies and redirects to Google', async () => {
    const res = createMockRes();
    await googleStartHandler({}, res, () => {});

    expect(res.cookies.pf_oauth_state?.opts?.httpOnly).toBe(true);
    expect(res.cookies.pf_oauth_verifier?.opts?.httpOnly).toBe(true);
    expect(res.redirectUrl).toContain('https://accounts.google.com/');
  });

  it('googleCallbackHandler rejects state mismatch and clears OAuth cookies', async () => {
    const res = createMockRes();
    await googleCallbackHandler(
      {
        query: { code: 'abc', state: 'wrong-state' },
        cookies: { pf_oauth_state: 'expected-state', pf_oauth_verifier: 'verifier-123' },
      },
      res
    );

    expect(res.clearedCookies).toContain('pf_oauth_state');
    expect(res.clearedCookies).toContain('pf_oauth_verifier');
    expect(res.redirectUrl).toContain('/login?error=google_state_mismatch');
  });

  it('googleCallbackHandler redirects with google_cancelled when user denies consent', async () => {
    const res = createMockRes();
    await googleCallbackHandler(
      {
        query: { error: 'access_denied' },
        cookies: {},
      },
      res
    );

    expect(res.redirectUrl).toContain('/login?error=google_cancelled');
  });

  it('registerHandler and loginHandler validate input payloads with 400', async () => {
    const regRes = createMockRes();
    await registerHandler({ body: { name: 'A', email: 'bad', password: '123' } }, regRes, () => {});
    expect(regRes.statusCode).toBe(400);

    const loginRes = createMockRes();
    await loginHandler({ body: { email: 'not-an-email', password: '' } }, loginRes, () => {});
    expect(loginRes.statusCode).toBe(400);
  });
});
