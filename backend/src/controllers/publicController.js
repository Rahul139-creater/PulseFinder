import { z } from 'zod';
import {
  searchNearbyHospitals,
  suggestHospitals,
  getHospitalBySlug,
  getSosTopHospitals,
  searchBloodStock,
  getPublicMeta,
  lookupPincodeDetails,
} from '../services/hospitalQueryService.js';
import {
  EMERGENCY_TYPES,
  RESOURCE_TYPES,
  BLOOD_GROUPS,
  BLOOD_COMPONENTS,
  User,
  BedRequest,
  Hospital,
  Report,
  MockMessage,
} from '../models/index.js';
import {
  sendEmailOrPhoneOtp,
  verifyMockOtp,
  createBedHoldRequest,
  updateBedRequestStatus,
  maskPhone,
} from '../services/bedHoldService.js';
import {
  createGoogleAuthRequest,
  exchangeGoogleCode,
  findOrCreateGoogleUser,
  issueAuthSession,
  sanitizeUser,
} from '../services/authService.js';
import {
  registerHandler as authRegisterHandler,
  verifyOtpHandler as authVerifyOtpHandler,
} from './authController.js';
import { env } from '../config/env.js';

const nearbySchema = z.object({
  lat: z.coerce.number().min(-90).max(90).optional(),
  lng: z.coerce.number().min(-180).max(180).optional(),
  pincode: z.string().trim().max(10).optional(),
  radius: z.coerce.number().refine((v) => [2, 5, 10, 25, 50].includes(v), {
    message: 'Radius must be 2, 5, 10, 25, or 50 km',
  }).default(10),
  resourceType: z.enum(RESOURCE_TYPES).optional().or(z.literal('')),
  emergencyType: z.enum(EMERGENCY_TYPES).optional().or(z.literal('')),
  type: z.enum(['government', 'private', 'trust']).optional().or(z.literal('')),
  scheme: z.string().trim().optional(),
  openNow: z.enum(['true', 'false']).optional(),
  is24x7: z.enum(['true', 'false']).optional(),
  q: z.string().trim().max(100).optional(),
});

const sosSchema = z.object({
  lat: z.coerce.number().min(-90).max(90).optional(),
  lng: z.coerce.number().min(-180).max(180).optional(),
  pincode: z.string().trim().max(10).optional(),
  emergencyType: z.enum(EMERGENCY_TYPES).optional().or(z.literal('')),
});

const bloodSearchSchema = z.object({
  lat: z.coerce.number().min(-90).max(90).optional(),
  lng: z.coerce.number().min(-180).max(180).optional(),
  pincode: z.string().trim().max(10).optional(),
  radius: z.coerce.number().refine((v) => [2, 5, 10, 25, 50].includes(v)).default(25),
  group: z.enum(BLOOD_GROUPS).optional().or(z.literal('')),
  component: z.enum(BLOOD_COMPONENTS).optional().or(z.literal('')),
});

export async function getNearbyHospitalsHandler(req, res, next) {
  try {
    const parsed = nearbySchema.safeParse(req.query);
    if (!parsed.success) {
      return res.status(400).json({ error: 'Invalid search parameters', details: parsed.error.flatten() });
    }
    const data = await searchNearbyHospitals(parsed.data);
    res.json(data);
  } catch (err) {
    next(err);
  }
}

export async function getHospitalDetailHandler(req, res, next) {
  try {
    const hospital = await getHospitalBySlug(req.params.slug);
    if (!hospital) {
      return res.status(404).json({ error: 'Hospital not found' });
    }
    res.json({ hospital });
  } catch (err) {
    next(err);
  }
}

export async function postSosHandler(req, res, next) {
  try {
    const parsed = sosSchema.safeParse(req.body || {});
    if (!parsed.success) {
      return res.status(400).json({ error: 'Invalid SOS payload', details: parsed.error.flatten() });
    }
    const data = await getSosTopHospitals(parsed.data);
    res.json({
      ...data,
      notice: 'Please call before leaving',
    });
  } catch (err) {
    next(err);
  }
}

export async function getBloodSearchHandler(req, res, next) {
  try {
    const parsed = bloodSearchSchema.safeParse(req.query);
    if (!parsed.success) {
      return res.status(400).json({ error: 'Invalid blood search parameters', details: parsed.error.flatten() });
    }
    const data = await searchBloodStock(parsed.data);
    res.json(data);
  } catch (err) {
    next(err);
  }
}

export async function getPublicMetaHandler(_req, res, next) {
  try {
    const data = await getPublicMeta();
    res.json(data);
  } catch (err) {
    next(err);
  }
}

export async function getPincodeLookupHandler(req, res, next) {
  try {
    const details = await lookupPincodeDetails(req.params.pincode);
    if (!details) {
      return res.status(400).json({ error: 'Valid 6-digit Indian pincode required' });
    }
    res.json(details);
  } catch (err) {
    next(err);
  }
}

export async function getSuggestHospitalsHandler(req, res, next) {
  try {
    const q = String(req.query.q || '').trim();
    const suggestions = await suggestHospitals(q);
    res.json({ suggestions });
  } catch (err) {
    next(err);
  }
}

const otpSendSchema = z.object({
  email: z.string().email().optional(),
  phone: z.string().trim().min(6).max(20).optional(),
}).refine((d) => Boolean(d.email || d.phone), { message: 'Email or phone is required' });

const otpVerifySchema = z.object({
  email: z.string().email().optional(),
  phone: z.string().trim().min(6).max(20).optional(),
  otp: z.string().trim().length(6),
}).refine((d) => Boolean(d.email || d.phone), { message: 'Email or phone is required' });

const bedRequestSchema = z.object({
  hospital_id: z.string().min(10),
  resource_type: z.enum(RESOURCE_TYPES),
  patient_name: z.string().trim().min(2).max(100).optional(),
  patient_email: z.string().email().optional(),
  patient_phone: z.string().trim().min(6).max(20),
  eta_min: z.coerce.number().int().min(1).max(180).default(15),
  note: z.string().trim().max(250).optional(),
});

const reportSchema = z.object({
  hospital_id: z.string().min(10),
  reason: z.enum(['no_beds_available', 'wrong_phone', 'closed', 'wrong_blood_stock', 'other']),
  note: z.string().trim().max(300).optional(),
});

export async function postOtpSendHandler(req, res, next) {
  try {
    const parsed = otpSendSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: 'Valid email or phone required' });
    }
    const target = parsed.data.email || parsed.data.phone;
    const { otp, emailSent } = await sendEmailOrPhoneOtp(target);
    res.json({
      ok: true,
      emailSent,
      message: emailSent ? `OTP sent to ${target}` : `OTP generated for ${target}`,
      ...(env.nodeEnv === 'test' ? { mockOtpHint: otp } : {}),
    });
  } catch (err) {
    next(err);
  }
}

export async function postOtpVerifyHandler(req, res, next) {
  try {
    const parsed = otpVerifySchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: 'Valid email/phone and 6-digit OTP required' });
    }
    const target = parsed.data.email || parsed.data.phone;
    const ok = await verifyMockOtp(target, parsed.data.otp);
    if (!ok) {
      return res.status(400).json({ error: 'Invalid or expired OTP' });
    }
    res.json({ ok: true, verified: true });
  } catch (err) {
    next(err);
  }
}

export const postRegisterHandler = authRegisterHandler;

export const postVerifyOtpHandler = authVerifyOtpHandler;

const googleLoginSchema = z.object({
  code: z.string().min(1),
  codeVerifier: z.string().min(1),
});

export async function postGoogleLoginHandler(req, res, next) {
  try {
    const parsed = googleLoginSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: 'Invalid Google login payload' });
    }

    const { googleId, email, name } = await exchangeGoogleCode({
      code: parsed.data.code,
      codeVerifier: parsed.data.codeVerifier,
    });

    const { user } = await findOrCreateGoogleUser({ googleId, email, name });
    const { csrfToken } = issueAuthSession(res, user);

    let hospital = null;
    if (user.hospital_id) {
      hospital = await Hospital.findById(user.hospital_id).select('name slug status').lean();
    }

    res.json({
      ok: true,
      message: 'Google login successful',
      csrfToken,
      user: sanitizeUser(user, hospital),
    });
  } catch (err) {
    next(err);
  }
}

export async function getGoogleAuthUrlHandler(_req, res, next) {
  try {
    const { authUrl, codeVerifier, state } = createGoogleAuthRequest();
    res.json({
      ok: true,
      authUrl,
      codeVerifier,
      state,
    });
  } catch (err) {
    next(err);
  }
}

export async function postBedRequestHandler(req, res, next) {
  try {
    const parsed = bedRequestSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: 'Invalid bed request', details: parsed.error.flatten() });
    }
    const reqDoc = await createBedHoldRequest(parsed.data);
    res.status(201).json({
      request: {
        ...reqDoc.toObject(),
        patient_phone: maskPhone(reqDoc.patient_phone),
      },
    });
  } catch (err) {
    next(err);
  }
}

export async function getBedRequestByCodeHandler(req, res, next) {
  try {
    const code = String(req.params.code || '').trim().toUpperCase();
    const reqDoc = await BedRequest.findOne({ tracking_code: code })
      .populate('hospital_id', 'name slug phone emergency_phone address location')
      .lean();
    if (!reqDoc) {
      return res.status(404).json({ error: 'Tracking code not found' });
    }
    res.json({
      request: {
        ...reqDoc,
        patient_phone: maskPhone(reqDoc.patient_phone),
      },
      notice: 'Please call before leaving',
    });
  } catch (err) {
    next(err);
  }
}

export async function cancelBedRequestByCodeHandler(req, res, next) {
  try {
    const code = String(req.params.code || '').trim().toUpperCase();
    const reqDoc = await BedRequest.findOne({ tracking_code: code }).lean();
    if (!reqDoc) {
      return res.status(404).json({ error: 'Tracking code not found' });
    }
    const updated = await updateBedRequestStatus(reqDoc._id, reqDoc.hospital_id, 'cancel');
    res.json({
      request: {
        ...updated.toObject(),
        patient_phone: maskPhone(updated.patient_phone),
      },
    });
  } catch (err) {
    next(err);
  }
}

export async function postReportHandler(req, res, next) {
  try {
    const parsed = reportSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: 'Invalid report payload', details: parsed.error.flatten() });
    }
    const hospital = await Hospital.findOne({ _id: parsed.data.hospital_id, status: 'approved' }).lean();
    if (!hospital) {
      return res.status(404).json({ error: 'Hospital not found' });
    }
    const report = await Report.create({
      hospital_id: parsed.data.hospital_id,
      reason: parsed.data.reason,
      note: parsed.data.note || '',
      status: 'open',
    });
    res.status(201).json({ report });
  } catch (err) {
    next(err);
  }
}

export async function getDevInboxHandler(_req, res, next) {
  try {
    const messages = await MockMessage.find({}).sort({ createdAt: -1 }).limit(30).lean();
    res.json({ messages });
  } catch (err) {
    next(err);
  }
}
