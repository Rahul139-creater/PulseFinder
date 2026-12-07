import { z } from 'zod';
import {
  City,
  Hospital,
  HospitalRegistry,
  HospitalTiming,
  Resource,
  RESOURCE_TYPES,
} from '../models/index.js';
import { lookupPincodeDetails } from '../services/hospitalQueryService.js';
import { logAudit } from '../services/auditService.js';
import { env } from '../config/env.js';

const DAYS = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'];

const requestListingSchema = z.object({
  name: z.string().trim().min(3, 'Hospital name must be at least 3 characters').max(150),
  type: z.enum(['government', 'private', 'trust']),
  address: z.string().trim().min(5, 'Full address is required').max(250),
  pincode: z.string().trim().regex(/^\d{6}$/, 'Valid 6-digit Indian pincode is required'),
  phone: z.string().trim().min(8, 'Valid phone number is required').max(20),
  emergency_phone: z.string().trim().min(8, 'Valid emergency phone is required').max(20),
  is_24x7: z.boolean().default(true),
  registration_number: z
    .string()
    .trim()
    .min(8, 'Registration / License number must be at least 8 characters')
    .max(35),
  document_name: z.string().trim().min(3).max(150),
  document_data_url: z.string().min(100, 'Official hospital registration document is required'),
});

/**
 * Verifies the uploaded hospital document's MIME type, magic bytes, file size,
 * and registration number format before allowing a listing request to enter the queue.
 */
export function verifyHospitalDocument({ regNumber, dataUrl, fileName }) {
  const cleanReg = String(regNumber || '').trim().toUpperCase();
  const hasLetters = /[A-Z]{2,}/.test(cleanReg);
  const digitCount = (cleanReg.match(/\d/g) || []).length;
  const validChars = /^[A-Z0-9/-]{8,35}$/.test(cleanReg);

  if (!validChars || !hasLetters || digitCount < 4) {
    return {
      ok: false,
      error:
        'Invalid Registration/License Number format. Use official format like CEA/UP/2023/12345 or NIN-1234567890.',
    };
  }

  const match = String(dataUrl || '').match(
    /^data:(application\/pdf|image\/jpeg|image\/png);base64,([A-Za-z0-9+/=]+)$/
  );
  if (!match) {
    return {
      ok: false,
      error: 'Only valid PDF, JPG, or PNG hospital registration documents are accepted.',
    };
  }

  const mime = match[1];
  const buffer = Buffer.from(match[2], 'base64');

  const minBytes = 5 * 1024; // 5 KB minimum blocks empty/fake dummy files
  const maxBytes = 2 * 1024 * 1024; // 2 MB max
  if (buffer.length < minBytes) {
    return {
      ok: false,
      error:
        'Document file is too small (< 5 KB) or invalid. Please upload a clear official certificate.',
    };
  }
  if (buffer.length > maxBytes) {
    return {
      ok: false,
      error: 'Document file exceeds 2 MB limit. Please upload a smaller PDF or image.',
    };
  }

  // Magic byte signature verification (prevents renamed .txt/.exe files)
  const isPdf =
    mime === 'application/pdf' &&
    buffer.subarray(0, 5).toString('ascii') === '%PDF-';
  const isJpeg =
    mime === 'image/jpeg' &&
    buffer[0] === 0xff &&
    buffer[1] === 0xd8 &&
    buffer[2] === 0xff;
  const isPng =
    mime === 'image/png' &&
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47;

  if (!isPdf && !isJpeg && !isPng) {
    return {
      ok: false,
      error:
        'Document verification failed: file signature does not match PDF, JPG, or PNG. Request cancelled.',
    };
  }

  return {
    ok: true,
    cleanReg,
    mime,
    sizeBytes: buffer.length,
    fileName: String(fileName || 'certificate').slice(0, 150),
    verifiedChecks: [
      `Valid ${mime === 'application/pdf' ? 'PDF' : mime.split('/')[1].toUpperCase()} Signature`,
      'Valid Registration No. Format',
      'File Size Verified',
    ],
  };
}

function makeUniqueSlug(name) {
  const base = String(name || 'hospital')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '')
    .slice(0, 56);
  return `${base || 'hospital'}-${Date.now().toString().slice(-6)}`;
}

function normalizeTokens(text, ignoreGeneric = false) {
  const generic = new Set(['hospital', 'clinic', 'centre', 'center', 'medical', 'health', 'care', 'the', 'and', 'of', 'in']);
  return String(text || '')
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length >= 2 && (!ignoreGeneric || !generic.has(w)));
}

function namesMatch(submittedName, registeredName) {
  const sClean = String(submittedName || '').toLowerCase().trim();
  const rClean = String(registeredName || '').toLowerCase().trim();
  if (sClean === rClean || sClean.includes(rClean) || rClean.includes(sClean)) return true;

  const sTokens = normalizeTokens(sClean, true);
  const rTokens = normalizeTokens(rClean, true);
  if (!sTokens.length || !rTokens.length) return false;
  const rSet = new Set(rTokens);
  const overlap = sTokens.filter((t) => rSet.has(t)).length;
  return overlap >= Math.max(1, Math.ceil(rTokens.length * 0.5));
}

function addressesMatch(submittedAddr, registryEntry) {
  const sTokens = new Set(normalizeTokens(submittedAddr, false));
  const rTokens = normalizeTokens(`${registryEntry.address} ${registryEntry.city}`, false);
  return rTokens.some((t) => sTokens.has(t));
}

export async function verifyRegistryLookupHandler(req, res, next) {
  try {
    const cleanReg = String(req.query.reg || '').trim().toUpperCase();
    if (!cleanReg) return res.status(400).json({ error: 'Registration number is required' });
    const entry = await HospitalRegistry.findOne({ registration_number: cleanReg, active: true }).lean();
    if (!entry) {
      return res.status(404).json({
        found: false,
        error: `Registration ID '${cleanReg}' not found in Clinical Establishment / NIN Registry.`,
      });
    }
    res.json({
      found: true,
      registry: {
        registration_number: entry.registration_number,
        source: entry.source,
        city: entry.city,
        state: entry.state,
        pincode: entry.pincode,
      },
    });
  } catch (err) {
    next(err);
  }
}

export async function postHospitalRequestHandler(req, res, next) {
  try {
    const parsed = requestListingSchema.safeParse(req.body);
    if (!parsed.success) {
      const firstIssue = parsed.error.issues?.[0]?.message || 'Invalid hospital registration data';
      return res.status(400).json({ error: firstIssue, details: parsed.error.flatten() });
    }

    const data = parsed.data;

    // 1. Spam guard: 1 pending hospital submission per signed-in user
    const existingPending = await Hospital.findOne({
      submitted_by: req.user._id,
      status: 'pending',
    }).lean();
    if (existingPending) {
      return res.status(429).json({
        error: `You already have a pending hospital request (${existingPending.name}) awaiting Super Admin review.`,
      });
    }

    // 2. Document & registration number verification
    const docCheck = verifyHospitalDocument({
      regNumber: data.registration_number,
      dataUrl: data.document_data_url,
      fileName: data.document_name,
    });
    if (!docCheck.ok) {
      return res.status(400).json({ error: docCheck.error });
    }

    // 3. Duplicate registration number guard
    const duplicateReg = await Hospital.findOne({
      registration_number: docCheck.cleanReg,
    }).lean();
    if (duplicateReg) {
      return res.status(409).json({
        error: `Registration number ${docCheck.cleanReg} is already registered (${duplicateReg.name}).`,
      });
    }

    // 3b. Official Clinical Establishment / NIN Registry Verification (ID + Name + Pincode + Address)
    const registryEntry = await HospitalRegistry.findOne({
      registration_number: docCheck.cleanReg,
      active: true,
    }).lean();
    if (!registryEntry) {
      return res.status(400).json({
        error: `Verification failed: Registration ID '${docCheck.cleanReg}' is not found in the Clinical Establishment / NIN Registry. Request cancelled.`,
      });
    }
    if (!namesMatch(data.name, registryEntry.hospital_name)) {
      return res.status(400).json({
        error: `Verification failed: Registration ID '${docCheck.cleanReg}' is registered to '${registryEntry.hospital_name}', which does not match '${data.name}'. Request cancelled.`,
      });
    }
    if (registryEntry.pincode !== data.pincode) {
      return res.status(400).json({
        error: `Verification failed: Registration ID '${docCheck.cleanReg}' is registered for pincode ${registryEntry.pincode} (${registryEntry.city}), not ${data.pincode}. Request cancelled.`,
      });
    }
    if (!addressesMatch(data.address, registryEntry)) {
      return res.status(400).json({
        error: `Verification failed: Submitted address does not match the registered address (${registryEntry.address}, ${registryEntry.city}). Request cancelled.`,
      });
    }

    // 4. Verify Indian pincode & resolve coordinates + City
    let pinInfo = null;
    if (env.nodeEnv !== 'test') {
      pinInfo = await lookupPincodeDetails(data.pincode);
    } else {
      pinInfo = {
        pincode: data.pincode,
        city: env.city.name,
        state: env.city.state,
        lat: env.city.lat,
        lng: env.city.lng,
      };
    }

    if (!pinInfo || pinInfo.lat === null || pinInfo.lng === null) {
      return res.status(400).json({
        error: `Pincode ${data.pincode} could not be verified. Please enter a valid 6-digit Indian pincode.`,
      });
    }

    const cityName = pinInfo.city || pinInfo.area || env.city.name;
    const stateName = pinInfo.state || 'India';
    let cityDoc = await City.findOne({ name: new RegExp(`^${cityName}$`, 'i') });
    if (!cityDoc) {
      cityDoc = await City.create({
        name: cityName,
        state: stateName,
        center: { type: 'Point', coordinates: [pinInfo.lng, pinInfo.lat] },
        active: true,
      });
    }

    // 5. Create Hospital in 'pending' status for Super Admin final approval
    const hospital = await Hospital.create({
      slug: makeUniqueSlug(data.name),
      name: data.name,
      type: data.type,
      city_id: cityDoc._id,
      address: data.address,
      pincode: data.pincode,
      location: { type: 'Point', coordinates: [pinInfo.lng, pinInfo.lat] },
      phone: data.phone,
      emergency_phone: data.emergency_phone,
      is_24x7: data.is_24x7,
      status: 'pending',
      registration_number: docCheck.cleanReg,
      submitted_by: req.user._id,
      verification_doc: {
        file_name: docCheck.fileName,
        mime_type: docCheck.mime,
        size_bytes: docCheck.sizeBytes,
        data_url: data.document_data_url,
        verified_checks: [
          ...docCheck.verifiedChecks,
          `${registryEntry.source} Registry ID Matched`,
          'Hospital Name & Address Verified',
          `Pincode ${data.pincode} (${cityName}) Verified`,
        ],
      },
    });

    await Promise.all([
      Resource.insertMany(
        RESOURCE_TYPES.map((type) => ({
          hospital_id: hospital._id,
          type,
          total: 0,
          available: 0,
          updated_at: new Date(),
        }))
      ),
      HospitalTiming.insertMany(
        DAYS.map((day) => ({
          hospital_id: hospital._id,
          day,
          open_time: data.is_24x7 ? '00:00' : '08:00',
          close_time: data.is_24x7 ? '23:59' : '21:00',
          is_closed: false,
        }))
      ),
    ]);

    await logAudit({
      actorId: req.user._id,
      action: 'hospital.request.submit',
      entity: 'Hospital',
      entityId: hospital._id,
      after: {
        name: hospital.name,
        pincode: hospital.pincode,
        registration_number: hospital.registration_number,
        status: 'pending',
      },
    });

    res.status(201).json({
      hospital: {
        _id: hospital._id,
        name: hospital.name,
        slug: hospital.slug,
        pincode: hospital.pincode,
        status: hospital.status,
        registration_number: hospital.registration_number,
        verified_checks: hospital.verification_doc.verified_checks,
      },
      message: 'Document verified! Your hospital registration request has been sent to Super Admin for approval.',
    });
  } catch (err) {
    next(err);
  }
}

export async function getMyHospitalRequestsHandler(req, res, next) {
  try {
    const hospitals = await Hospital.find({ submitted_by: req.user._id })
      .select('-verification_doc.data_url')
      .populate('city_id', 'name state')
      .sort({ createdAt: -1 })
      .lean();
    res.json({ hospitals });
  } catch (err) {
    next(err);
  }
}
