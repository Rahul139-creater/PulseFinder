import bcrypt from 'bcryptjs';
import {
  Google,
  generateCodeVerifier,
  generateState,
  decodeIdToken,
  OAuth2RequestError,
} from 'arctic';
import { User, MockMessage } from '../models/index.js';
import { sendEmailOrPhoneOtp } from './bedHoldService.js';
import { signToken, setAuthCookies } from '../middleware/authMiddleware.js';
import { env } from '../config/env.js';

export function sanitizeUser(user, hospital = null) {
  if (!user) return null;
  return {
    _id: user._id,
    name: user.name,
    email: user.email,
    phone: user.phone || null,
    role: user.role,
    hospital_id: user.hospital_id || null,
    hospital,
    hasPassword: Boolean(user.password_hash),
    googleLinked: Boolean(user.googleId),
    isVerified: Boolean(user.isVerified),
    emailVerified: Boolean(user.emailVerified),
    active: Boolean(user.active),
    createdAt: user.createdAt,
  };
}

export function isGoogleOAuthConfigured() {
  return Boolean(env.google.clientId && env.google.clientSecret && env.google.callbackUrl);
}

function createGoogleClient() {
  if (!isGoogleOAuthConfigured()) {
    const err = new Error('Google OAuth is not configured on the server');
    err.status = 503;
    throw err;
  }
  return new Google(env.google.clientId, env.google.clientSecret, env.google.callbackUrl);
}

export function createGoogleAuthRequest() {
  const google = createGoogleClient();
  const state = generateState();
  const codeVerifier = generateCodeVerifier();
  const url = google.createAuthorizationURL(state, codeVerifier, ['openid', 'email', 'profile']);
  url.searchParams.set('prompt', 'select_account');

  return {
    authUrl: url.toString(),
    state,
    codeVerifier,
  };
}

export async function exchangeGoogleCode({ code, codeVerifier }) {
  const google = createGoogleClient();

  let tokens;
  try {
    tokens = await google.validateAuthorizationCode(code, codeVerifier);
  } catch (err) {
    if (err instanceof OAuth2RequestError) {
      const oauthErr = new Error(err.message || 'Invalid or expired Google authorization code');
      oauthErr.status = 400;
      throw oauthErr;
    }
    throw err;
  }

  let claims = {};
  try {
    const idToken = tokens.idToken();
    if (idToken) {
      claims = decodeIdToken(idToken);
    }
  } catch {
    claims = {};
  }

  let email = claims.email || '';
  let name = claims.name || '';
  let googleId = claims.sub || '';

  if (!email || !googleId) {
    const userInfoRes = await fetch('https://openidconnect.googleapis.com/v1/userinfo', {
      headers: { Authorization: `Bearer ${tokens.accessToken()}` },
    });
    if (userInfoRes.ok) {
      const profile = await userInfoRes.json();
      email = email || profile.email || '';
      name = name || profile.name || '';
      googleId = googleId || profile.sub || '';
    }
  }

  if (!email) {
    const err = new Error('Google account email is not available');
    err.status = 400;
    throw err;
  }

  return { googleId, email, name };
}

export async function registerUser({ name, email, phone, password }) {
  const normalizedEmail = String(email || '').trim().toLowerCase();
  const password_hash = password ? await bcrypt.hash(password, 10) : null;
  const existing = await User.findOne({ email: normalizedEmail });

  if (existing) {
    // Allow re-registration if the previous PUBLIC_USER never verified their email
    if (existing.role === 'PUBLIC_USER' && !existing.emailVerified && !existing.googleId) {
      existing.name = String(name || '').trim();
      existing.phone = phone || null;
      if (password_hash) existing.password_hash = password_hash;
      await existing.save();
      return existing;
    }

    const err = new Error('Email already registered');
    err.status = 409;
    throw err;
  }

  const user = await User.create({
    name: String(name || '').trim(),
    email: normalizedEmail,
    phone: phone || null,
    password_hash,
    role: 'PUBLIC_USER',
    isVerified: false,
    emailVerified: false,
    active: true,
  });

  return user;
}

export async function sendRegistrationOtp(email) {
  const cleanTarget = String(email || '').trim().toLowerCase();
  const { otp, otpId, emailSent } = await sendEmailOrPhoneOtp(cleanTarget);
  return { otp, otpId, emailSent };
}

export async function resendRegistrationOtp(email) {
  const normalizedEmail = String(email || '').trim().toLowerCase();
  const user = await User.findOne({ email: normalizedEmail });
  if (!user) {
    const err = new Error('No account found with this email');
    err.status = 404;
    throw err;
  }
  if (user.emailVerified) {
    const err = new Error('Email is already verified. Please sign in.');
    err.status = 400;
    throw err;
  }
  return sendRegistrationOtp(normalizedEmail);
}

export async function verifyEmailOtp(otpId, otp) {
  const msg = await MockMessage.findById(otpId);
  if (!msg || msg.channel !== 'otp' || msg.verified) {
    return false;
  }
  if (new Date(msg.expires_at) <= new Date()) {
    return false;
  }
  if (String(msg.otp_code).trim() !== String(otp || '').trim()) {
    return false;
  }
  msg.verified = true;
  await msg.save();
  return true;
}

export async function activateUserByEmail(email) {
  const user = await User.findOne({ email: String(email || '').trim().toLowerCase() });
  if (!user) return null;
  user.emailVerified = true;
  user.isVerified = true;
  await user.save();
  return user;
}

export async function loginUserByEmail(email, password) {
  const normalizedEmail = String(email || '').trim().toLowerCase();
  const user = await User.findOne({ email: normalizedEmail });

  if (!user || !user.active) {
    const err = new Error('Invalid credentials or inactive account');
    err.status = 401;
    throw err;
  }

  if (!user.password_hash) {
    const err = new Error(
      'This account is linked with Google. Please use "Continue with Google" to sign in.'
    );
    err.status = 400;
    throw err;
  }

  const match = await bcrypt.compare(password, user.password_hash);
  if (!match) {
    const err = new Error('Invalid email or password');
    err.status = 401;
    throw err;
  }

  if (user.role === 'PUBLIC_USER' && !user.emailVerified) {
    const { otpId } = await sendRegistrationOtp(user.email);
    const err = new Error('Please verify your email before signing in');
    err.status = 403;
    err.code = 'EMAIL_NOT_VERIFIED';
    err.otpId = otpId;
    err.email = user.email;
    throw err;
  }

  return user;
}

export async function findOrCreateGoogleUser({ googleId, email, name }) {
  const normalizedEmail = String(email || '').trim().toLowerCase();
  let user = await User.findOne({
    $or: [...(googleId ? [{ googleId }] : []), { email: normalizedEmail }],
  });

  if (user) {
    if (!user.active) {
      const err = new Error('Account is inactive. Please contact support.');
      err.status = 403;
      throw err;
    }
    let changed = false;
    if (googleId && !user.googleId) {
      user.googleId = googleId;
      changed = true;
    }
    if (!user.emailVerified || !user.isVerified) {
      user.emailVerified = true;
      user.isVerified = true;
      changed = true;
    }
    if (!user.name && name) {
      user.name = String(name).trim();
      changed = true;
    }
    if (changed) await user.save();
    return { user, isNew: false };
  }

  user = await User.create({
    name: String(name || normalizedEmail.split('@')[0] || 'Google User').trim(),
    email: normalizedEmail,
    phone: null,
    password_hash: null,
    role: 'PUBLIC_USER',
    googleId: googleId || null,
    isVerified: true,
    emailVerified: true,
    active: true,
  });
  return { user, isNew: true };
}

export function issueAuthSession(res, user) {
  const token = signToken(user);
  const csrfToken = setAuthCookies(res, token);
  return { token, csrfToken };
}
