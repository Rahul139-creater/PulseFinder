import bcrypt from 'bcryptjs';
import mongoose from 'mongoose';
import { z } from 'zod';
import {
  Hospital,
  User,
  City,
  Report,
  BedRequest,
  Resource,
  AuditLog,
  Announcement,
  Setting,
  RESOURCE_TYPES,
} from '../models/index.js';
import { logAudit } from '../services/auditService.js';

const hospitalCreateSchema = z.object({
  name: z.string().trim().min(3).max(150),
  type: z.enum(['government', 'private', 'trust']),
  city_id: z.string().min(10),
  address: z.string().trim().min(5).max(250),
  pincode: z.string().trim().min(5).max(10),
  lat: z.coerce.number().min(-90).max(90),
  lng: z.coerce.number().min(-180).max(180),
  phone: z.string().trim().min(6).max(20),
  emergency_phone: z.string().trim().min(6).max(20),
  is_24x7: z.boolean().default(true),
  status: z.enum(['pending', 'approved', 'suspended']).default('approved'),
});

const statusPatchSchema = z.object({
  status: z.enum(['pending', 'approved', 'suspended']),
});

const userCreateSchema = z.object({
  name: z.string().trim().min(2).max(100),
  email: z.string().email(),
  phone: z.string().trim().min(6).max(20),
  password: z.string().min(6).max(100),
  role: z.enum(['HOSPITAL_ADMIN', 'HOSPITAL_STAFF']),
  hospital_id: z.string().min(10),
});

const cityCreateSchema = z.object({
  name: z.string().trim().min(2).max(100),
  state: z.string().trim().min(2).max(100),
  lat: z.coerce.number().min(-90).max(90),
  lng: z.coerce.number().min(-180).max(180),
});

const announcementSchema = z.object({
  text_en: z.string().trim().min(3).max(400),
  text_hi: z.string().trim().min(3).max(400),
  active: z.boolean().default(true),
});

function slugify(text) {
  return `${text.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '')}-${Date.now().toString().slice(-4)}`;
}

export async function getSuperHealthHandler(_req, res, next) {
  try {
    const todayStart = new Date();
    todayStart.setHours(0, 0, 0, 0);
    const threeHoursAgo = new Date(Date.now() - 3 * 60 * 60 * 1000);

    const [
      totalHospitals,
      approvedHospitals,
      pendingApprovals,
      suspendedHospitals,
      openReports,
      requestsToday,
      staleHospitalIds,
    ] = await Promise.all([
      Hospital.countDocuments({}),
      Hospital.countDocuments({ status: 'approved' }),
      Hospital.countDocuments({ status: 'pending' }),
      Hospital.countDocuments({ status: 'suspended' }),
      Report.countDocuments({ status: 'open' }),
      BedRequest.countDocuments({ createdAt: { $gte: todayStart } }),
      Resource.distinct('hospital_id', { updated_at: { $lt: threeHoursAgo } }),
    ]);

    res.json({
      db: mongoose.connection.readyState === 1 ? 'connected' : 'disconnected',
      kpis: {
        totalHospitals,
        approvedHospitals,
        pendingApprovals,
        suspendedHospitals,
        openReports,
        requestsToday,
        staleHospitals: staleHospitalIds.length,
      },
    });
  } catch (err) {
    next(err);
  }
}

export async function listSuperHospitalsHandler(req, res, next) {
  try {
    const filter = {};
    if (req.query.status) filter.status = req.query.status;
    if (req.query.q) {
      filter.name = { $regex: String(req.query.q).trim(), $options: 'i' };
    }
    const hospitals = await Hospital.find(filter)
      .populate('city_id', 'name state')
      .sort({ createdAt: -1 })
      .lean();
    res.json({ hospitals });
  } catch (err) {
    next(err);
  }
}

export async function createSuperHospitalHandler(req, res, next) {
  try {
    const parsed = hospitalCreateSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: 'Invalid hospital data', details: parsed.error.flatten() });
    }
    const { lat, lng, ...rest } = parsed.data;
    const hospital = await Hospital.create({
      ...rest,
      slug: slugify(rest.name),
      location: { type: 'Point', coordinates: [lng, lat] },
    });

    await Resource.insertMany(
      RESOURCE_TYPES.map((type) => ({
        hospital_id: hospital._id,
        type,
        total: 10,
        available: 5,
        updated_at: new Date(),
      }))
    );

    await logAudit({
      actorId: req.user._id,
      action: 'super.hospital.create',
      entity: 'Hospital',
      entityId: hospital._id,
      after: { name: hospital.name, status: hospital.status },
    });

    res.status(201).json({ hospital });
  } catch (err) {
    next(err);
  }
}

export async function patchSuperHospitalStatusHandler(req, res, next) {
  try {
    const parsed = statusPatchSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: 'Invalid status' });
    }
    const before = await Hospital.findById(req.params.id).lean();
    if (!before) return res.status(404).json({ error: 'Hospital not found' });

    const hospital = await Hospital.findByIdAndUpdate(
      req.params.id,
      { $set: { status: parsed.data.status } },
      { new: true }
    ).lean();

    await logAudit({
      actorId: req.user._id,
      action: 'super.hospital.status',
      entity: 'Hospital',
      entityId: hospital._id,
      before: { status: before.status },
      after: { status: hospital.status },
    });

    res.json({ hospital });
  } catch (err) {
    next(err);
  }
}

export async function deleteSuperHospitalHandler(req, res, next) {
  try {
    const hospital = await Hospital.findByIdAndDelete(req.params.id).lean();
    if (!hospital) return res.status(404).json({ error: 'Hospital not found' });

    await logAudit({
      actorId: req.user._id,
      action: 'super.hospital.delete',
      entity: 'Hospital',
      entityId: hospital._id,
      before: { name: hospital.name, status: hospital.status },
    });

    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
}

export async function listSuperUsersHandler(_req, res, next) {
  try {
    const users = await User.find({})
      .select('-password_hash')
      .populate('hospital_id', 'name slug')
      .sort({ createdAt: -1 })
      .lean();
    res.json({ users });
  } catch (err) {
    next(err);
  }
}

export async function createSuperUserHandler(req, res, next) {
  try {
    const parsed = userCreateSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: 'Invalid user data', details: parsed.error.flatten() });
    }
    const exists = await User.findOne({ email: parsed.data.email.toLowerCase() });
    if (exists) return res.status(409).json({ error: 'Email already exists' });

    const password_hash = await bcrypt.hash(parsed.data.password, 10);
    const user = await User.create({
      ...parsed.data,
      email: parsed.data.email.toLowerCase(),
      password_hash,
      active: true,
    });

    await logAudit({
      actorId: req.user._id,
      action: 'super.user.create',
      entity: 'User',
      entityId: user._id,
      after: { email: user.email, role: user.role, hospital_id: user.hospital_id },
    });

    res.status(201).json({
      user: { _id: user._id, name: user.name, email: user.email, role: user.role, active: user.active },
    });
  } catch (err) {
    next(err);
  }
}

export async function toggleSuperUserActiveHandler(req, res, next) {
  try {
    const user = await User.findById(req.params.id);
    if (!user) return res.status(404).json({ error: 'User not found' });
    if (user.role === 'SUPER_ADMIN') {
      return res.status(400).json({ error: 'Cannot deactivate Super Admin' });
    }
    const before = { active: user.active };
    user.active = !user.active;
    await user.save();

    await logAudit({
      actorId: req.user._id,
      action: 'super.user.toggle',
      entity: 'User',
      entityId: user._id,
      before,
      after: { active: user.active },
    });

    res.json({ ok: true, active: user.active });
  } catch (err) {
    next(err);
  }
}

export async function listSuperCitiesHandler(_req, res, next) {
  try {
    const cities = await City.find({}).sort({ name: 1 }).lean();
    res.json({ cities });
  } catch (err) {
    next(err);
  }
}

export async function createSuperCityHandler(req, res, next) {
  try {
    const parsed = cityCreateSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: 'Invalid city data' });
    }
    const city = await City.create({
      name: parsed.data.name,
      state: parsed.data.state,
      center: { type: 'Point', coordinates: [parsed.data.lng, parsed.data.lat] },
      active: true,
    });
    res.status(201).json({ city });
  } catch (err) {
    next(err);
  }
}

export async function listAuditLogsHandler(_req, res, next) {
  try {
    const logs = await AuditLog.find({})
      .populate('actor_id', 'name email role')
      .sort({ created_at: -1 })
      .limit(100)
      .lean();
    res.json({ logs });
  } catch (err) {
    next(err);
  }
}

export async function listAnnouncementsHandler(_req, res, next) {
  try {
    const announcements = await Announcement.find({}).sort({ createdAt: -1 }).lean();
    res.json({ announcements });
  } catch (err) {
    next(err);
  }
}

export async function createAnnouncementHandler(req, res, next) {
  try {
    const parsed = announcementSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: 'Invalid announcement' });
    }
    const announcement = await Announcement.create(parsed.data);
    res.status(201).json({ announcement });
  } catch (err) {
    next(err);
  }
}

export async function deleteAnnouncementHandler(req, res, next) {
  try {
    await Announcement.findByIdAndDelete(req.params.id);
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
}

export async function getSuperSettingsHandler(_req, res, next) {
  try {
    const settings = await Setting.find({}).lean();
    res.json({ settings });
  } catch (err) {
    next(err);
  }
}

export async function patchSuperSettingsHandler(req, res, next) {
  try {
    const { key, value } = req.body || {};
    if (!key) return res.status(400).json({ error: 'Setting key is required' });
    const setting = await Setting.findOneAndUpdate(
      { key },
      { $set: { value } },
      { new: true, upsert: true }
    ).lean();
    await logAudit({
      actorId: req.user._id,
      action: 'super.setting.update',
      entity: 'Setting',
      entityId: key,
      after: { key, value },
    });
    res.json({ setting });
  } catch (err) {
    next(err);
  }
}

export async function listSuperReportsHandler(req, res, next) {
  try {
    const filter = {};
    if (req.query.status) filter.status = req.query.status;
    const reports = await Report.find(filter)
      .populate('hospital_id', 'name slug trust_score')
      .sort({ createdAt: -1 })
      .lean();
    res.json({ reports });
  } catch (err) {
    next(err);
  }
}

const reportPatchSchema = z.object({
  status: z.enum(['verified', 'dismissed']),
});

export async function patchSuperReportHandler(req, res, next) {
  try {
    const parsed = reportPatchSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: 'Invalid report status' });
    }
    const report = await Report.findById(req.params.id);
    if (!report) return res.status(404).json({ error: 'Report not found' });
    if (report.status !== 'open') {
      return res.status(409).json({ error: `Report already ${report.status}` });
    }

    report.status = parsed.data.status;
    report.resolved_by = req.user._id;
    await report.save();

    let updatedHospital = null;
    if (parsed.data.status === 'verified') {
      const hosp = await Hospital.findById(report.hospital_id);
      if (hosp) {
        const beforeScore = hosp.trust_score;
        hosp.trust_score = Math.max(0, (hosp.trust_score ?? 100) - 10);
        await hosp.save();
        updatedHospital = hosp;

        await logAudit({
          actorId: req.user._id,
          action: 'super.report.verify',
          entity: 'Hospital',
          entityId: hosp._id,
          before: { trust_score: beforeScore },
          after: { trust_score: hosp.trust_score, report_id: report._id },
        });
      }
    } else {
      await logAudit({
        actorId: req.user._id,
        action: 'super.report.dismiss',
        entity: 'Report',
        entityId: report._id,
        after: { status: 'dismissed' },
      });
    }

    res.json({ report, hospital: updatedHospital });
  } catch (err) {
    next(err);
  }
}
