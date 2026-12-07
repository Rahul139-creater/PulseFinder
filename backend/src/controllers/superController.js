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
  MockMessage,
  SyncJobRun,
  SearchLog,
  RESOURCE_TYPES,
} from '../models/index.js';
import { logAudit } from '../services/auditService.js';
import { env } from '../config/env.js';
import { emitEvent } from '../sockets/socketManager.js';
import { lookupPincodeDetails } from '../services/hospitalQueryService.js';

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
  text_hi: z.string().trim().max(400).optional().default(''),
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
    const sevenDaysAgo = new Date(Date.now() - 6 * 24 * 60 * 60 * 1000);
    sevenDaysAgo.setHours(0, 0, 0, 0);

    const [
      totalHospitals,
      approvedHospitals,
      pendingApprovals,
      suspendedHospitals,
      openReports,
      requestsToday,
      staleAgg,
      resourceSummaryAgg,
      requestsByDayAgg,
      hospitalsByTypeAgg,
      latestSyncRun,
    ] = await Promise.all([
      Hospital.countDocuments({}),
      Hospital.countDocuments({ status: 'approved' }),
      Hospital.countDocuments({ status: 'pending' }),
      Hospital.countDocuments({ status: 'suspended' }),
      Report.countDocuments({ status: 'open' }),
      BedRequest.countDocuments({ createdAt: { $gte: todayStart } }),
      Resource.aggregate([
        { $group: { _id: '$hospital_id', latestUpdate: { $max: '$updated_at' } } },
        { $match: { latestUpdate: { $lt: threeHoursAgo } } },
        { $sort: { latestUpdate: 1 } },
      ]),
      Resource.aggregate([
        {
          $group: {
            _id: '$type',
            total: { $sum: '$total' },
            available: { $sum: '$available' },
          },
        },
      ]),
      BedRequest.aggregate([
        { $match: { createdAt: { $gte: sevenDaysAgo } } },
        {
          $group: {
            _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } },
            count: { $sum: 1 },
          },
        },
        { $sort: { _id: 1 } },
      ]),
      Hospital.aggregate([
        { $group: { _id: '$type', count: { $sum: 1 } } },
      ]),
      SyncJobRun.findOne({}).sort({ started_at: -1 }).lean(),
    ]);

    const staleMap = new Map(staleAgg.map((r) => [String(r._id), r.latestUpdate]));
    const staleHospitalsDocs = staleAgg.length
      ? await Hospital.find({ _id: { $in: staleAgg.map((r) => r._id) }, status: 'approved' })
          .select('name slug phone city_id')
          .populate('city_id', 'name')
          .limit(20)
          .lean()
      : [];

    const staleHospitalsList = staleHospitalsDocs.map((h) => ({
      _id: h._id,
      name: h.name,
      slug: h.slug,
      phone: h.phone,
      city: h.city_id?.name || '',
      lastUpdated: staleMap.get(String(h._id)) || null,
    }));

    const resourceSummaryMap = new Map(
      resourceSummaryAgg.map((r) => [r._id, { total: r.total, available: r.available }])
    );
    const resourceSummary = RESOURCE_TYPES.map((type) => ({
      type,
      label: type.toUpperCase(),
      total: resourceSummaryMap.get(type)?.total || 0,
      available: resourceSummaryMap.get(type)?.available || 0,
    }));

    const reqCountMap = new Map(requestsByDayAgg.map((r) => [r._id, r.count]));
    const requestsByDay = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date(Date.now() - i * 24 * 60 * 60 * 1000);
      const key = d.toISOString().slice(0, 10);
      requestsByDay.push({
        date: key.slice(5),
        requests: reqCountMap.get(key) || 0,
      });
    }

    const hospitalsByType = hospitalsByTypeAgg.reduce((acc, row) => {
      if (row._id) acc[row._id] = row.count;
      return acc;
    }, {});

    res.json({
      db: mongoose.connection.readyState === 1 ? 'connected' : 'disconnected',
      kpis: {
        totalHospitals,
        approvedHospitals,
        pendingApprovals,
        suspendedHospitals,
        openReports,
        requestsToday,
        staleHospitals: staleHospitalsList.length,
      },
      staleHospitalsList,
      latestSyncRun: latestSyncRun || null,
      analytics: {
        resourceSummary,
        requestsByDay,
        hospitalsByType,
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
      .select('-verification_doc.data_url')
      .populate('city_id', 'name state')
      .populate('submitted_by', 'name email phone role')
      .sort({ createdAt: -1 })
      .lean();
    res.json({ hospitals });
  } catch (err) {
    next(err);
  }
}

export async function getSuperHospitalDocumentHandler(req, res, next) {
  try {
    const hospital = await Hospital.findById(req.params.id)
      .select('name registration_number verification_doc submitted_by')
      .populate('submitted_by', 'name email phone')
      .lean();
    if (!hospital) return res.status(404).json({ error: 'Hospital not found' });
    if (!hospital.verification_doc?.data_url) {
      return res.status(404).json({ error: 'No verification document attached for this hospital' });
    }
    res.json({
      hospital_name: hospital.name,
      registration_number: hospital.registration_number,
      submitted_by: hospital.submitted_by,
      verification_doc: hospital.verification_doc,
    });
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

    // If approved and submitted by a PUBLIC_USER, promote them to HOSPITAL_ADMIN for this hospital
    if (parsed.data.status === 'approved' && hospital.submitted_by) {
      await User.updateOne(
        { _id: hospital.submitted_by, role: 'PUBLIC_USER' },
        { $set: { role: 'HOSPITAL_ADMIN', hospital_id: hospital._id } }
      );
    }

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

export async function listSuperUsersHandler(req, res, next) {
  try {
    const filter = {};
    if (req.query.role) filter.role = String(req.query.role);
    if (req.query.q) {
      const rx = { $regex: String(req.query.q).trim(), $options: 'i' };
      filter.$or = [{ name: rx }, { email: rx }];
    }
    const users = await User.find(filter)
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
    const existing = await City.findOne({
      name: parsed.data.name,
      state: parsed.data.state,
    }).lean();
    if (existing) {
      return res.status(409).json({ error: 'City already exists in this state' });
    }
    const city = await City.create({
      name: parsed.data.name,
      state: parsed.data.state,
      center: { type: 'Point', coordinates: [parsed.data.lng, parsed.data.lat] },
      active: true,
    });
    await logAudit({
      actorId: req.user._id,
      action: 'super.city.create',
      entity: 'City',
      entityId: city._id,
      after: { name: city.name, state: city.state },
    });
    res.status(201).json({ city });
  } catch (err) {
    next(err);
  }
}

export async function toggleSuperCityHandler(req, res, next) {
  try {
    const city = await City.findById(req.params.id);
    if (!city) return res.status(404).json({ error: 'City not found' });
    const before = { active: city.active };
    city.active = !city.active;
    await city.save();
    await logAudit({
      actorId: req.user._id,
      action: 'super.city.toggle',
      entity: 'City',
      entityId: city._id,
      before,
      after: { active: city.active },
    });
    res.json({ ok: true, city });
  } catch (err) {
    next(err);
  }
}

export async function remindHospitalHandler(req, res, next) {
  try {
    const hospital = await Hospital.findById(req.params.id).select('name slug').lean();
    if (!hospital) return res.status(404).json({ error: 'Hospital not found' });

    const msg = await MockMessage.create({
      channel: 'email',
      to: `hospital:${hospital.slug}`,
      body: `[Owner Reminder] ${hospital.name}: Please update your live bed, oxygen, and blood counts in the Hospital Portal.`,
      verified: true,
    });

    await logAudit({
      actorId: req.user._id,
      action: 'super.hospital.remind',
      entity: 'Hospital',
      entityId: hospital._id,
      after: { messageId: msg._id },
    });

    res.json({ ok: true, message: `Reminder queued for ${hospital.name}` });
  } catch (err) {
    next(err);
  }
}

export async function listAuditLogsHandler(req, res, next) {
  try {
    const filter = {};
    if (req.query.q) {
      const rx = { $regex: String(req.query.q).trim(), $options: 'i' };
      filter.$or = [{ action: rx }, { entity: rx }];
    }
    const logs = await AuditLog.find(filter)
      .populate('actor_id', 'name email role')
      .sort({ created_at: -1 })
      .limit(120)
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
      return res.status(400).json({ error: 'Announcement text must be at least 3 characters' });
    }
    const payload = {
      text_en: parsed.data.text_en,
      text_hi: parsed.data.text_hi?.trim() || parsed.data.text_en,
      active: parsed.data.active,
    };
    const announcement = await Announcement.create(payload);
    const activeAnnouncements = await Announcement.find({ active: true })
      .sort({ createdAt: -1 })
      .lean();
    emitEvent('announcement:updated', { announcements: activeAnnouncements });
    res.status(201).json({ announcement });
  } catch (err) {
    next(err);
  }
}

export async function deleteAnnouncementHandler(req, res, next) {
  try {
    await Announcement.findByIdAndDelete(req.params.id);
    const activeAnnouncements = await Announcement.find({ active: true })
      .sort({ createdAt: -1 })
      .lean();
    emitEvent('announcement:updated', { announcements: activeAnnouncements });
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
}

export async function getSuperSettingsHandler(_req, res, next) {
  try {
    const settings = await Setting.find({}).lean();
    const map = Object.fromEntries(settings.map((s) => [s.key, s.value]));
    res.json({
      settings,
      config: {
        auto_sync_enabled:
          map.auto_sync_enabled !== undefined ? Boolean(map.auto_sync_enabled) : env.sync.autoSyncEnabled,
        stale_hours_threshold:
          Number(map.stale_hours_threshold) || env.sync.staleHoursThreshold,
        bed_hold_pending_minutes: Number(map.bed_hold_pending_minutes) || 5,
        bed_hold_accepted_minutes: Number(map.bed_hold_accepted_minutes) || 30,
      },
    });
  } catch (err) {
    next(err);
  }
}

export async function patchSuperSettingsHandler(req, res, next) {
  try {
    const { key, value } = req.body || {};
    if (!key) return res.status(400).json({ error: 'Setting key is required' });
    let finalValue = value;
    if (key === 'disaster_mode' && typeof value === 'object' && value?.enabled && value?.pincode) {
      const details = await lookupPincodeDetails(value.pincode);
      finalValue = {
        enabled: true,
        pincode: String(value.pincode).trim(),
        area: value.area || details?.label || `Pincode ${value.pincode}`,
        lat: details?.lat ?? null,
        lng: details?.lng ?? null,
      };
    }

    const setting = await Setting.findOneAndUpdate(
      { key },
      { $set: { value: finalValue } },
      { new: true, upsert: true }
    ).lean();
    await logAudit({
      actorId: req.user._id,
      action: 'super.setting.update',
      entity: 'Setting',
      entityId: key,
      after: { key, value: finalValue },
    });
    if (key === 'disaster_mode') {
      const enabled = typeof finalValue === 'object' ? Boolean(finalValue?.enabled) : Boolean(finalValue);
      const pincode = typeof finalValue === 'object' ? String(finalValue?.pincode || '') : '';
      const area = typeof finalValue === 'object' ? String(finalValue?.area || '') : '';
      const lat = typeof finalValue === 'object' ? finalValue?.lat ?? null : null;
      const lng = typeof finalValue === 'object' ? finalValue?.lng ?? null : null;
      emitEvent('disaster:mode', { enabled, pincode, area, lat, lng });
    }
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

export async function getSuperAnalyticsHandler(_req, res, next) {
  try {
    const fourteenDaysAgo = new Date(Date.now() - 14 * 86400000);
    const [logs, hospitals, resources] = await Promise.all([
      SearchLog.find({ created_at: { $gte: fourteenDaysAgo } }).lean(),
      Hospital.find({ status: 'approved' }).select('name location trust_score type').lean(),
      Resource.find({}).lean(),
    ]);

    const unmetLogs = logs.filter((l) => l.result_count === 0);

    const areaMap = new Map();
    const resMap = new Map();
    for (const l of unmetLogs) {
      const area = l.area_label || 'Delhi';
      areaMap.set(area, (areaMap.get(area) || 0) + 1);
      const rType = l.resource_type || 'any';
      resMap.set(rType, (resMap.get(rType) || 0) + 1);
    }

    const unmetByArea = Array.from(areaMap.entries())
      .map(([area, count]) => ({ area, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 8);

    const unmetByResource = Array.from(resMap.entries())
      .map(([resource, count]) => ({ resource: resource.toUpperCase(), count }))
      .sort((a, b) => b.count - a.count);

    const capacityByHospital = hospitals.map((h) => {
      const hRes = resources.filter((r) => String(r.hospital_id) === String(h._id));
      const total = hRes.reduce((s, r) => s + r.total, 0);
      const available = hRes.reduce((s, r) => s + r.available, 0);
      return {
        _id: h._id,
        name: h.name,
        location: h.location,
        total,
        available,
        pctAvailable: total > 0 ? Math.round((available / total) * 100) : 0,
      };
    });

    res.json({
      totals: {
        searches14d: logs.length,
        unmet14d: unmetLogs.length,
      },
      unmetByArea,
      unmetByResource,
      capacityByHospital,
    });
  } catch (err) {
    next(err);
  }
}
