import bcrypt from 'bcryptjs';
import { z } from 'zod';
import {
  Hospital,
  Resource,
  BloodStock,
  Department,
  User,
  BedRequest,
  Referral,
  SearchLog,
  RESOURCE_TYPES,
  BLOOD_GROUPS,
  BLOOD_COMPONENTS,
  EMERGENCY_TYPES,
} from '../models/index.js';
import { computeFreshness } from '../services/hospitalQueryService.js';
import { acceptBedHoldRequest, updateBedRequestStatus } from '../services/bedHoldService.js';
import { emitEvent } from '../sockets/socketManager.js';
import { logAudit } from '../services/auditService.js';

const profilePatchSchema = z.object({
  phone: z.string().trim().min(6).max(20).optional(),
  emergency_phone: z.string().trim().min(6).max(20).optional(),
  address: z.string().trim().min(5).max(250).optional(),
  is_24x7: z.boolean().optional(),
});

const resourcePatchSchema = z.object({
  total: z.number().int().min(0).max(5000).optional(),
  available: z.number().int().min(0).max(5000).optional(),
  delta: z.number().int().min(-100).max(100).optional(),
});

const bloodPutSchema = z.object({
  group: z.enum(BLOOD_GROUPS),
  component: z.enum(BLOOD_COMPONENTS),
  units: z.number().int().min(0).max(1000),
});

const departmentSchema = z.object({
  name: z.string().trim().min(2).max(100),
  emergency_types: z.array(z.enum(EMERGENCY_TYPES)).default([]),
  doctor_on_duty: z.string().trim().max(100).default(''),
});

const staffCreateSchema = z.object({
  name: z.string().trim().min(2).max(100),
  email: z.string().email(),
  phone: z.string().trim().min(6).max(20),
  password: z.string().min(6).max(100),
});

export async function getHospitalOverviewHandler(req, res, next) {
  try {
    const hospitalId = req.user.hospital_id;
    const [hospital, resources, bloodStock, departments] = await Promise.all([
      Hospital.findById(hospitalId).lean(),
      Resource.find({ hospital_id: hospitalId }).lean(),
      BloodStock.find({ hospital_id: hospitalId }).lean(),
      Department.find({ hospital_id: hospitalId }).lean(),
    ]);

    if (!hospital) return res.status(404).json({ error: 'Hospital not found' });

    const latestUpdate = resources.reduce((max, r) => {
      const t = r.updated_at ? new Date(r.updated_at).getTime() : 0;
      return t > max ? t : max;
    }, 0);

    res.json({
      hospital,
      freshness: computeFreshness(latestUpdate || null),
      resources,
      bloodStock,
      departments,
    });
  } catch (err) {
    next(err);
  }
}

export async function getHospitalProfileHandler(req, res, next) {
  try {
    const hospital = await Hospital.findById(req.user.hospital_id).lean();
    if (!hospital) return res.status(404).json({ error: 'Hospital not found' });
    res.json({ hospital });
  } catch (err) {
    next(err);
  }
}

export async function patchHospitalProfileHandler(req, res, next) {
  try {
    const parsed = profilePatchSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: 'Invalid profile update', details: parsed.error.flatten() });
    }
    const before = await Hospital.findById(req.user.hospital_id).lean();
    if (!before) return res.status(404).json({ error: 'Hospital not found' });

    const updated = await Hospital.findByIdAndUpdate(
      req.user.hospital_id,
      { $set: parsed.data },
      { new: true }
    ).lean();

    await logAudit({
      actorId: req.user._id,
      action: 'hospital.profile.update',
      entity: 'Hospital',
      entityId: updated._id,
      before: { phone: before.phone, emergency_phone: before.emergency_phone, is_24x7: before.is_24x7 },
      after: { phone: updated.phone, emergency_phone: updated.emergency_phone, is_24x7: updated.is_24x7 },
    });

    res.json({ hospital: updated });
  } catch (err) {
    next(err);
  }
}

export async function patchHospitalResourceHandler(req, res, next) {
  try {
    const { type } = req.params;
    if (!RESOURCE_TYPES.includes(type)) {
      return res.status(400).json({ error: 'Invalid resource type' });
    }
    const parsed = resourcePatchSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: 'Invalid resource payload', details: parsed.error.flatten() });
    }

    const hospitalId = req.user.hospital_id;
    let resource = await Resource.findOne({ hospital_id: hospitalId, type });
    if (!resource) {
      resource = new Resource({ hospital_id: hospitalId, type, total: 0, available: 0 });
    }

    const before = { total: resource.total, available: resource.available };
    const nextTotal = parsed.data.total !== undefined ? parsed.data.total : resource.total;
    let nextAvailable =
      parsed.data.available !== undefined
        ? parsed.data.available
        : parsed.data.delta !== undefined
        ? resource.available + parsed.data.delta
        : resource.available;

    // Enforce 0 <= available <= total
    nextAvailable = Math.max(0, Math.min(nextTotal, nextAvailable));

    resource.total = nextTotal;
    resource.available = nextAvailable;
    resource.updated_at = new Date();
    resource.updated_by = req.user._id;
    await resource.save();

    const hospital = await Hospital.findById(hospitalId).select('slug').lean();
    const freshness = computeFreshness(resource.updated_at);

    emitEvent('resource:updated', {
      hospitalId: String(hospitalId),
      slug: hospital?.slug,
      type,
      total: resource.total,
      available: resource.available,
      updated_at: resource.updated_at,
      freshness,
    });

    await logAudit({
      actorId: req.user._id,
      action: 'hospital.resource.update',
      entity: 'Resource',
      entityId: resource._id,
      before,
      after: { type, total: resource.total, available: resource.available },
    });

    res.json({ resource, freshness });
  } catch (err) {
    next(err);
  }
}

export async function confirmAllResourcesHandler(req, res, next) {
  try {
    const hospitalId = req.user.hospital_id;
    const now = new Date();
    await Resource.updateMany(
      { hospital_id: hospitalId },
      { $set: { updated_at: now, updated_by: req.user._id } }
    );
    const hospital = await Hospital.findById(hospitalId).select('slug').lean();
    const freshness = computeFreshness(now);

    emitEvent('resource:updated', {
      hospitalId: String(hospitalId),
      slug: hospital?.slug,
      confirmedAll: true,
      updated_at: now,
      freshness,
    });

    res.json({ ok: true, updated_at: now, freshness });
  } catch (err) {
    next(err);
  }
}

export async function putHospitalBloodHandler(req, res, next) {
  try {
    const parsed = bloodPutSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: 'Invalid blood stock payload', details: parsed.error.flatten() });
    }
    const { group, component, units } = parsed.data;
    const stock = await BloodStock.findOneAndUpdate(
      { hospital_id: req.user.hospital_id, group, component },
      { $set: { units, updated_at: new Date() } },
      { new: true, upsert: true }
    ).lean();

    res.json({ stock });
  } catch (err) {
    next(err);
  }
}

export async function listDepartmentsHandler(req, res, next) {
  try {
    const departments = await Department.find({ hospital_id: req.user.hospital_id }).lean();
    res.json({ departments });
  } catch (err) {
    next(err);
  }
}

export async function createDepartmentHandler(req, res, next) {
  try {
    const parsed = departmentSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: 'Invalid department payload', details: parsed.error.flatten() });
    }
    const department = await Department.create({
      hospital_id: req.user.hospital_id,
      ...parsed.data,
      updated_at: new Date(),
    });
    res.status(201).json({ department });
  } catch (err) {
    next(err);
  }
}

export async function updateDepartmentHandler(req, res, next) {
  try {
    const parsed = departmentSchema.partial().safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: 'Invalid department update' });
    }
    const department = await Department.findOneAndUpdate(
      { _id: req.params.id, hospital_id: req.user.hospital_id },
      { $set: { ...parsed.data, updated_at: new Date() } },
      { new: true }
    ).lean();
    if (!department) return res.status(404).json({ error: 'Department not found' });
    res.json({ department });
  } catch (err) {
    next(err);
  }
}

export async function deleteDepartmentHandler(req, res, next) {
  try {
    const deleted = await Department.findOneAndDelete({
      _id: req.params.id,
      hospital_id: req.user.hospital_id,
    }).lean();
    if (!deleted) return res.status(404).json({ error: 'Department not found' });
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
}

export async function listStaffHandler(req, res, next) {
  try {
    const staff = await User.find({
      hospital_id: req.user.hospital_id,
      role: 'HOSPITAL_STAFF',
    })
      .select('-password_hash')
      .lean();
    res.json({ staff });
  } catch (err) {
    next(err);
  }
}

export async function createStaffHandler(req, res, next) {
  try {
    const parsed = staffCreateSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: 'Invalid staff payload', details: parsed.error.flatten() });
    }
    const existing = await User.findOne({ email: parsed.data.email.toLowerCase() });
    if (existing) {
      return res.status(409).json({ error: 'Email already in use' });
    }
    const password_hash = await bcrypt.hash(parsed.data.password, 10);
    const user = await User.create({
      name: parsed.data.name,
      email: parsed.data.email.toLowerCase(),
      phone: parsed.data.phone,
      password_hash,
      role: 'HOSPITAL_STAFF',
      hospital_id: req.user.hospital_id,
      active: true,
    });
    res.status(201).json({
      staff: {
        _id: user._id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        role: user.role,
        active: user.active,
      },
    });
  } catch (err) {
    next(err);
  }
}

export async function toggleStaffActiveHandler(req, res, next) {
  try {
    const staff = await User.findOne({
      _id: req.params.id,
      hospital_id: req.user.hospital_id,
      role: 'HOSPITAL_STAFF',
    });
    if (!staff) return res.status(404).json({ error: 'Staff member not found' });
    staff.active = !staff.active;
    await staff.save();
    res.json({ ok: true, active: staff.active });
  } catch (err) {
    next(err);
  }
}

export async function deleteStaffHandler(req, res, next) {
  try {
    const deleted = await User.findOneAndDelete({
      _id: req.params.id,
      hospital_id: req.user.hospital_id,
      role: 'HOSPITAL_STAFF',
    });
    if (!deleted) return res.status(404).json({ error: 'Staff member not found' });
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
}

export async function listHospitalRequestsHandler(req, res, next) {
  try {
    const requests = await BedRequest.find({ hospital_id: req.user.hospital_id })
      .sort({ createdAt: -1 })
      .limit(50)
      .lean();
    res.json({ requests });
  } catch (err) {
    next(err);
  }
}

const requestActionSchema = z.object({
  action: z.enum(['accept', 'reject', 'arrive', 'cancel']),
});

export async function patchHospitalRequestHandler(req, res, next) {
  try {
    const parsed = requestActionSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: 'Invalid request action' });
    }
    const { action } = parsed.data;
    if (action === 'accept') {
      const result = await acceptBedHoldRequest(req.params.id, req.user.hospital_id, req.user._id);
      return res.json(result);
    }
    const updated = await updateBedRequestStatus(req.params.id, req.user.hospital_id, action);
    res.json({ request: updated });
  } catch (err) {
    next(err);
  }
}

const referralCreateSchema = z.object({
  to_hospital_id: z.string().min(10),
  resource_type: z.enum(RESOURCE_TYPES),
  note: z.string().trim().max(300).default(''),
});

const referralPatchSchema = z.object({
  status: z.enum(['accepted', 'rejected', 'completed']),
});

export async function listHospitalReferralsHandler(req, res, next) {
  try {
    const hospitalId = req.user.hospital_id;
    const [incoming, outgoing, otherHospitals] = await Promise.all([
      Referral.find({ to_hospital_id: hospitalId })
        .populate('from_hospital_id', 'name slug phone emergency_phone')
        .sort({ createdAt: -1 })
        .lean(),
      Referral.find({ from_hospital_id: hospitalId })
        .populate('to_hospital_id', 'name slug phone emergency_phone')
        .sort({ createdAt: -1 })
        .lean(),
      Hospital.find({ _id: { $ne: hospitalId }, status: 'approved' })
        .select('name slug')
        .sort({ name: 1 })
        .lean(),
    ]);
    res.json({ incoming, outgoing, otherHospitals });
  } catch (err) {
    next(err);
  }
}

export async function createHospitalReferralHandler(req, res, next) {
  try {
    const parsed = referralCreateSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: 'Invalid referral payload' });
    }
    if (String(parsed.data.to_hospital_id) === String(req.user.hospital_id)) {
      return res.status(400).json({ error: 'Cannot refer to your own hospital' });
    }
    const target = await Hospital.findOne({ _id: parsed.data.to_hospital_id, status: 'approved' }).lean();
    if (!target) {
      return res.status(404).json({ error: 'Target approved hospital not found' });
    }
    const referral = await Referral.create({
      from_hospital_id: req.user.hospital_id,
      to_hospital_id: parsed.data.to_hospital_id,
      resource_type: parsed.data.resource_type,
      note: parsed.data.note,
      status: 'pending',
    });
    res.status(201).json({ referral });
  } catch (err) {
    next(err);
  }
}

export async function patchHospitalReferralHandler(req, res, next) {
  try {
    const parsed = referralPatchSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: 'Invalid referral status' });
    }
    const referral = await Referral.findOneAndUpdate(
      { _id: req.params.id, to_hospital_id: req.user.hospital_id },
      { $set: { status: parsed.data.status } },
      { new: true }
    ).lean();
    if (!referral) {
      return res.status(404).json({ error: 'Incoming referral not found for your hospital' });
    }
    res.json({ referral });
  } catch (err) {
    next(err);
  }
}

export async function getHospitalAnalyticsHandler(req, res, next) {
  try {
    const hospitalId = req.user.hospital_id;
    const fourteenDaysAgo = new Date(Date.now() - 14 * 86400000);

    const [requests, resources, totalSearches] = await Promise.all([
      BedRequest.find({ hospital_id: hospitalId, createdAt: { $gte: fourteenDaysAgo } }).lean(),
      Resource.find({ hospital_id: hospitalId }).lean(),
      SearchLog.countDocuments({ created_at: { $gte: fourteenDaysAgo } }),
    ]);

    const summary = {
      received: requests.length,
      accepted: requests.filter((r) => ['accepted', 'arrived'].includes(r.status)).length,
      arrived: requests.filter((r) => r.status === 'arrived').length,
      rejected: requests.filter((r) => r.status === 'rejected').length,
      expired: requests.filter((r) => r.status === 'expired').length,
      pending: requests.filter((r) => r.status === 'pending').length,
      searchViews14d: totalSearches,
    };

    const occupancy = resources.map((r) => {
      const used = Math.max(0, r.total - r.available);
      const pct = r.total > 0 ? Math.round((used / r.total) * 100) : 0;
      return {
        type: r.type.toUpperCase(),
        total: r.total,
        available: r.available,
        occupied: used,
        occupancyPct: pct,
      };
    });

    const dailyMap = new Map();
    for (let i = 6; i >= 0; i--) {
      const d = new Date(Date.now() - i * 86400000);
      const key = d.toISOString().slice(0, 10);
      dailyMap.set(key, { date: key.slice(5), received: 0, accepted: 0 });
    }
    for (const r of requests) {
      const key = new Date(r.createdAt).toISOString().slice(0, 10);
      if (dailyMap.has(key)) {
        const entry = dailyMap.get(key);
        entry.received++;
        if (['accepted', 'arrived'].includes(r.status)) entry.accepted++;
      }
    }

    res.json({
      summary,
      occupancy,
      trend: Array.from(dailyMap.values()),
    });
  } catch (err) {
    next(err);
  }
}
