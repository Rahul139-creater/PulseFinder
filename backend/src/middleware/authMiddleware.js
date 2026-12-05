import jwt from 'jsonwebtoken';
import crypto from 'crypto';
import rateLimit from 'express-rate-limit';
import { User } from '../models/index.js';
import { env } from '../config/env.js';

export const AUTH_COOKIE = 'pf_token';
export const CSRF_COOKIE = 'pf_csrf';

export const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 30,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many login attempts. Please try again later.' },
});

export const publicPostLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 60,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many requests. Please slow down.' },
});

export function signToken(user) {
  return jwt.sign(
    {
      sub: String(user._id),
      role: user.role,
      hospital_id: user.hospital_id ? String(user.hospital_id) : null,
    },
    env.jwtSecret,
    { expiresIn: '12h' }
  );
}

export function setAuthCookies(res, token) {
  const isProd = env.nodeEnv === 'production';
  res.cookie(AUTH_COOKIE, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: isProd,
    maxAge: 12 * 60 * 60 * 1000,
  });

  const csrfToken = crypto.randomBytes(24).toString('hex');
  res.cookie(CSRF_COOKIE, csrfToken, {
    httpOnly: false, // readable by frontend JS to send in x-csrf-token header
    sameSite: 'lax',
    secure: isProd,
    maxAge: 12 * 60 * 60 * 1000,
  });
  return csrfToken;
}

export function clearAuthCookies(res) {
  res.clearCookie(AUTH_COOKIE);
  res.clearCookie(CSRF_COOKIE);
}

export function verifyCsrf(req, res, next) {
  const method = req.method.toUpperCase();
  if (['GET', 'HEAD', 'OPTIONS'].includes(method)) return next();

  const cookieToken = req.cookies?.[CSRF_COOKIE];
  const headerToken = req.headers['x-csrf-token'];
  if (!cookieToken || !headerToken || cookieToken !== headerToken) {
    return res.status(403).json({ error: 'Invalid or missing CSRF token' });
  }
  next();
}

export async function requireAuth(req, res, next) {
  try {
    const token = req.cookies?.[AUTH_COOKIE];
    if (!token) {
      return res.status(401).json({ error: 'Authentication required' });
    }
    const payload = jwt.verify(token, env.jwtSecret);
    const user = await User.findById(payload.sub).select('-password_hash').lean();
    if (!user || !user.active) {
      return res.status(401).json({ error: 'Account inactive or not found' });
    }
    req.user = user;
    next();
  } catch {
    return res.status(401).json({ error: 'Invalid or expired session' });
  }
}

export function requireRole(...roles) {
  return (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return res.status(403).json({ error: 'Forbidden: insufficient permissions' });
    }
    next();
  };
}

export function requireHospitalAccess(req, res, next) {
  if (!req.user?.hospital_id) {
    return res.status(403).json({ error: 'Forbidden: no hospital assigned to account' });
  }
  const targetHospitalId = req.params.hospitalId || req.body?.hospital_id || req.query?.hospital_id;
  if (targetHospitalId && String(targetHospitalId) !== String(req.user.hospital_id)) {
    return res.status(403).json({ error: 'Forbidden: cannot access or modify another hospital' });
  }
  next();
}
