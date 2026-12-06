import bcrypt from 'bcryptjs';
import { z } from 'zod';
import { User, Hospital, MockMessage } from '../models/index.js';
import { clearAuthCookies } from '../middleware/authMiddleware.js';
import { env } from '../config/env.js';
import {
  sanitizeUser,
  isGoogleOAuthConfigured,
  createGoogleAuthRequest,
  exchangeGoogleCode,
  registerUser,
  sendRegistrationOtp,
  resendRegistrationOtp,
  verifyEmailOtp,
  activateUserByEmail,
  loginUserByEmail,
  findOrCreateGoogleUser,
  issueAuthSession,
} from '../services/authService.js';

const OAUTH_STATE_COOKIE = 'pf_oauth_state';
const OAUTH_VERIFIER_COOKIE = 'pf_oauth_verifier';

const registerSchema = z.object({
  name: z.string().trim().min(2, 'Name must be at least 2 characters').max(100),
  email: z.string().email('Valid email is required').toLowerCase().trim(),
  phone: z
    .string()
    .trim()
    .min(6)
    .max(20)
    .optional()
    .or(z.literal(''))
    .transform((v) => (v ? v : undefined)),
  password: z.string().min(6, 'Password must be at least 6 characters').max(100),
});

const verifyOtpSchema = z.object({
  otpId: z.string().min(10),
  otp: z.string().trim().length(6),
});

const resendOtpSchema = z.object({
  email: z.string().email('Valid email is required').toLowerCase().trim(),
});

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(4),
});

const updateProfileSchema = z.object({
  name: z.string().trim().min(2, 'Name must be at least 2 characters').max(100),
  phone: z
    .string()
    .trim()
    .max(20)
    .optional()
    .or(z.literal(''))
    .transform((v) => (v ? v : null)),
});

const changePasswordSchema = z.object({
  currentPassword: z.string().min(4).optional(),
  newPassword: z.string().min(6, 'New password must be at least 6 characters').max(100),
});

async function loadHospitalSummary(hospitalId) {
  if (!hospitalId) return null;
  return Hospital.findById(hospitalId).select('name slug status').lean();
}

function getOAuthCookieOptions() {
  return {
    httpOnly: true,
    sameSite: 'lax',
    secure: env.nodeEnv === 'production',
    maxAge: 10 * 60 * 1000,
    path: '/',
  };
}

function clearOAuthCookies(res) {
  res.clearCookie(OAUTH_STATE_COOKIE, { path: '/' });
  res.clearCookie(OAUTH_VERIFIER_COOKIE, { path: '/' });
}

export async function providersHandler(_req, res) {
  res.json({
    googleEnabled: isGoogleOAuthConfigured(),
  });
}

export async function registerHandler(req, res, next) {
  try {
    const parsed = registerSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        error: parsed.error.issues[0]?.message || 'Invalid registration data',
        details: parsed.error.flatten(),
      });
    }

    const { name, email, phone, password } = parsed.data;
    const user = await registerUser({ name, email, phone, password });
    const { otp, otpId, emailSent } = await sendRegistrationOtp(email);

    return res.status(201).json({
      ok: true,
      message: emailSent
        ? 'Registration successful. Verify your email with the OTP sent.'
        : 'Account created. Check Dev Inbox or server logs for your OTP.',
      emailSent,
      userId: user._id,
      otpId,
      ...(env.nodeEnv === 'test' ? { mockOtpHint: otp } : {}),
    });
  } catch (err) {
    next(err);
  }
}

export async function verifyOtpHandler(req, res, next) {
  try {
    const parsed = verifyOtpSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: 'otpId and 6-digit OTP are required' });
    }

    const { otpId, otp } = parsed.data;
    const ok = await verifyEmailOtp(otpId, otp);
    if (!ok) {
      return res.status(400).json({ error: 'Invalid or expired OTP' });
    }

    const otpDoc = await MockMessage.findById(otpId).lean();
    if (!otpDoc?.to) {
      return res.status(400).json({ error: 'OTP record not found' });
    }

    const user = await activateUserByEmail(otpDoc.to);
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    const { csrfToken } = issueAuthSession(res, user);
    const hospital = await loadHospitalSummary(user.hospital_id);

    res.json({
      ok: true,
      verified: true,
      message: 'Email verified successfully',
      csrfToken,
      user: sanitizeUser(user, hospital),
    });
  } catch (err) {
    next(err);
  }
}

export async function resendOtpHandler(req, res, next) {
  try {
    const parsed = resendOtpSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: 'Valid email is required' });
    }

    const { otp, otpId, emailSent } = await resendRegistrationOtp(parsed.data.email);
    res.json({
      ok: true,
      otpId,
      emailSent,
      message: emailSent
        ? `A new OTP has been sent to ${parsed.data.email}`
        : `A new OTP has been generated for ${parsed.data.email}`,
      ...(env.nodeEnv === 'test' ? { mockOtpHint: otp } : {}),
    });
  } catch (err) {
    next(err);
  }
}

export async function loginHandler(req, res, next) {
  try {
    const parsed = loginSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: 'Valid email and password are required' });
    }
    const { email, password } = parsed.data;

    let user;
    try {
      user = await loginUserByEmail(email, password);
    } catch (err) {
      if (err.code === 'EMAIL_NOT_VERIFIED') {
        return res.status(403).json({
          error: err.message,
          code: err.code,
          otpId: err.otpId,
          email: err.email,
        });
      }
      return res.status(err.status || 401).json({ error: err.message });
    }

    const { csrfToken } = issueAuthSession(res, user);
    const hospital = await loadHospitalSummary(user.hospital_id);

    res.json({
      ok: true,
      user: sanitizeUser(user, hospital),
      csrfToken,
    });
  } catch (err) {
    next(err);
  }
}

export async function logoutHandler(_req, res) {
  clearAuthCookies(res);
  res.json({ ok: true });
}

export async function meHandler(req, res, next) {
  try {
    const user = await User.findById(req.user._id).lean();
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }
    const hospital = await loadHospitalSummary(user.hospital_id);
    res.json({
      user: sanitizeUser(user, hospital),
    });
  } catch (err) {
    next(err);
  }
}

export async function updateProfileHandler(req, res, next) {
  try {
    const parsed = updateProfileSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        error: parsed.error.issues[0]?.message || 'Invalid profile update data',
      });
    }

    const user = await User.findById(req.user._id);
    if (!user) return res.status(404).json({ error: 'User not found' });

    user.name = parsed.data.name;
    if (parsed.data.phone !== undefined) {
      user.phone = parsed.data.phone;
    }
    await user.save();

    const hospital = await loadHospitalSummary(user.hospital_id);
    res.json({
      ok: true,
      message: 'Profile updated successfully',
      user: sanitizeUser(user, hospital),
    });
  } catch (err) {
    next(err);
  }
}

export async function changePasswordHandler(req, res, next) {
  try {
    const parsed = changePasswordSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: 'New password must be at least 6 characters' });
    }

    const user = await User.findById(req.user._id);
    if (!user) return res.status(404).json({ error: 'User not found' });

    if (user.password_hash) {
      if (!parsed.data.currentPassword) {
        return res.status(400).json({ error: 'Current password is required' });
      }
      const match = await bcrypt.compare(parsed.data.currentPassword, user.password_hash);
      if (!match) {
        return res.status(400).json({ error: 'Current password is incorrect' });
      }
    }

    user.password_hash = await bcrypt.hash(parsed.data.newPassword, 10);
    await user.save();
    const hospital = await loadHospitalSummary(user.hospital_id);

    res.json({
      ok: true,
      message: 'Password updated successfully',
      user: sanitizeUser(user, hospital),
    });
  } catch (err) {
    next(err);
  }
}

export async function googleStartHandler(_req, res, next) {
  try {
    if (!isGoogleOAuthConfigured()) {
      return res.redirect(`${env.clientUrl}/login?error=google_not_configured`);
    }

    const { authUrl, state, codeVerifier } = createGoogleAuthRequest();
    const opts = getOAuthCookieOptions();
    res.cookie(OAUTH_STATE_COOKIE, state, opts);
    res.cookie(OAUTH_VERIFIER_COOKIE, codeVerifier, opts);
    return res.redirect(authUrl);
  } catch (err) {
    next(err);
  }
}

export async function googleCallbackHandler(req, res) {
  const { code, state, error: oauthError } = req.query;
  const storedState = req.cookies?.[OAUTH_STATE_COOKIE];
  const codeVerifier = req.cookies?.[OAUTH_VERIFIER_COOKIE];

  clearOAuthCookies(res);

  if (oauthError) {
    return res.redirect(`${env.clientUrl}/login?error=google_cancelled`);
  }

  if (!code || !state || !storedState || !codeVerifier || state !== storedState) {
    return res.redirect(`${env.clientUrl}/login?error=google_state_mismatch`);
  }

  try {
    const { googleId, email, name } = await exchangeGoogleCode({
      code: String(code),
      codeVerifier: String(codeVerifier),
    });

    const { user } = await findOrCreateGoogleUser({ googleId, email, name });
    issueAuthSession(res, user);

    return res.redirect(`${env.clientUrl}/auth/callback?provider=google`);
  } catch (err) {
    console.error('[Google OAuth Callback Error]', err);
    const reason = err.status === 403 ? 'account_inactive' : 'google_failed';
    return res.redirect(`${env.clientUrl}/login?error=${reason}`);
  }
}
