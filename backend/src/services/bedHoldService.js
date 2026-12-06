import crypto from 'crypto';
import nodemailer from 'nodemailer';
import { BedRequest, Resource, Hospital, MockMessage } from '../models/index.js';
import { emitEvent } from '../sockets/socketManager.js';
import { computeFreshness } from './hospitalQueryService.js';
import { env } from '../config/env.js';

export function maskPhone(phone) {
  const s = String(phone || '').trim();
  if (s.length <= 4) return '****';
  return `${s.slice(0, 2)}${'X'.repeat(Math.max(2, s.length - 4))}${s.slice(-2)}`;
}

export async function sendEmailOrPhoneOtp(target) {
  const cleanTarget = String(target || '').trim().toLowerCase();
  const otp = String(Math.floor(100000 + Math.random() * 900000));
  const expiresAt = new Date(Date.now() + 10 * 60 * 1000);

  const otpDoc = await MockMessage.create({
    channel: 'otp',
    to: cleanTarget,
    body: `PulseFinder verification OTP: ${otp}. Valid for 10 minutes.`,
    otp_code: otp,
    expires_at: expiresAt,
    verified: false,
  });

  let emailSent = false;
  if (env.nodeEnv !== 'test' && !process.env.VITEST && cleanTarget.includes('@') && env.smtp.user && env.smtp.pass) {
    const transporter = nodemailer.createTransport({
      host: env.smtp.host,
      port: env.smtp.port,
      secure: env.smtp.port === 465,
      auth: {
        user: env.smtp.user,
        pass: env.smtp.pass,
      },
    });
    const fromAddr = env.smtp.user;
    await transporter.sendMail({
      from: fromAddr,
      replyTo: env.smtp.user,
      to: cleanTarget,
      subject: 'Your PulseFinder Verification Code',
      text: `Hello,\n\nYour PulseFinder verification code is: ${otp}\n\nThis code is valid for 10 minutes. Please do not share it with anyone.\n\nRegards,\nPulseFinder Team`,
      html: `<div style="font-family:Arial,sans-serif;max-width:480px;margin:0 auto;padding:20px;border:1px solid #e2e8f0;border-radius:8px;color:#0f172a;">
        <p style="margin:0 0 12px;font-size:15px;">Hello,</p>
        <p style="margin:0 0 16px;font-size:15px;">Your PulseFinder verification code for bed hold confirmation is:</p>
        <p style="margin:0 0 16px;font-size:24px;font-weight:bold;letter-spacing:3px;color:#1D4ED8;">${otp}</p>
        <p style="margin:0 0 12px;font-size:13px;color:#475569;">This code is valid for 10 minutes.</p>
        <p style="margin:0;font-size:13px;color:#64748b;">Regards,<br/>PulseFinder Team</p>
      </div>`,
    });
    emailSent = true;
    console.log(`[EMAIL OTP SENT] To: ${cleanTarget}`);
  } else {
    console.log(`[OTP] To: ${cleanTarget} | OTP: ${otp} (Set SMTP_USER & SMTP_PASS in .env for real email delivery)`);
  }

  return { otp, expiresAt, emailSent, otpId: otpDoc._id.toString() };
}

export async function verifyMockOtp(target, otp) {
  const cleanTarget = String(target || '').trim().toLowerCase();
  const msg = await MockMessage.findOne({
    to: cleanTarget,
    channel: 'otp',
    otp_code: String(otp || '').trim(),
    verified: false,
    expires_at: { $gt: new Date() },
  }).sort({ createdAt: -1 });

  if (!msg) return false;
  msg.verified = true;
  await msg.save();
  return true;
}

export async function createBedHoldRequest({
  hospital_id,
  resource_type,
  patient_name,
  patient_email,
  patient_phone,
  eta_min,
  note,
}) {
  const hospital = await Hospital.findOne({ _id: hospital_id, status: 'approved' }).lean();
  if (!hospital) {
    const err = new Error('Approved hospital not found');
    err.status = 404;
    throw err;
  }

  const tracking_code = `PF-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
  const respond_by = new Date(Date.now() + 5 * 60 * 1000); // 5 min to respond

  const reqDoc = await BedRequest.create({
    hospital_id,
    resource_type,
    patient_name: patient_name || '',
    patient_email: patient_email || '',
    patient_phone,
    eta_min: eta_min || 15,
    status: 'pending',
    respond_by,
    expires_at: null,
    tracking_code,
    note: note || '',
  });

  emitEvent('request:new', {
    hospitalId: String(hospital_id),
    request: {
      ...reqDoc.toObject(),
      patient_phone_masked: maskPhone(patient_phone),
    },
  });

  return reqDoc;
}

export async function acceptBedHoldRequest(requestId, hospitalId, actorId = null) {
  const reqDoc = await BedRequest.findOne({ _id: requestId, hospital_id: hospitalId });
  if (!reqDoc) {
    const err = new Error('Bed request not found');
    err.status = 404;
    throw err;
  }
  if (reqDoc.status !== 'pending') {
    const err = new Error(`Request is already ${reqDoc.status}`);
    err.status = 409;
    throw err;
  }

  // Atomic check & decrement: available > 0 guarantees two users cannot get the last bed
  const updatedResource = await Resource.findOneAndUpdate(
    {
      hospital_id: hospitalId,
      type: reqDoc.resource_type,
      available: { $gt: 0 },
    },
    {
      $inc: { available: -1 },
      $set: { updated_at: new Date(), ...(actorId ? { updated_by: actorId } : {}) },
    },
    { new: true }
  );

  if (!updatedResource) {
    const err = new Error('No available units left to reserve');
    err.status = 409;
    throw err;
  }

  reqDoc.status = 'accepted';
  reqDoc.expires_at = new Date(Date.now() + 30 * 60 * 1000); // 30 min hold
  await reqDoc.save();

  const hospital = await Hospital.findById(hospitalId).select('slug name').lean();
  const freshness = computeFreshness(updatedResource.updated_at);

  emitEvent('resource:updated', {
    hospitalId: String(hospitalId),
    slug: hospital?.slug,
    type: reqDoc.resource_type,
    total: updatedResource.total,
    available: updatedResource.available,
    updated_at: updatedResource.updated_at,
    freshness,
  });

  emitEvent('request:updated', {
    hospitalId: String(hospitalId),
    tracking_code: reqDoc.tracking_code,
    status: reqDoc.status,
    expires_at: reqDoc.expires_at,
  });

  await MockMessage.create({
    channel: 'sms',
    to: reqDoc.patient_phone,
    body: `PulseFinder: Your ${reqDoc.resource_type} hold (${reqDoc.tracking_code}) at ${hospital?.name || 'Hospital'} is ACCEPTED for 30 min. Please call before leaving.`,
  }).catch(() => {});

  return { request: reqDoc, resource: updatedResource };
}

export async function releaseBedForRequest(reqDoc) {
  // Release 1 unit atomically while keeping available <= total
  const updatedResource = await Resource.findOneAndUpdate(
    {
      hospital_id: reqDoc.hospital_id,
      type: reqDoc.resource_type,
      $expr: { $lt: ['$available', '$total'] },
    },
    {
      $inc: { available: 1 },
      $set: { updated_at: new Date() },
    },
    { new: true }
  );

  if (updatedResource) {
    const hospital = await Hospital.findById(reqDoc.hospital_id).select('slug').lean();
    emitEvent('resource:updated', {
      hospitalId: String(reqDoc.hospital_id),
      slug: hospital?.slug,
      type: reqDoc.resource_type,
      total: updatedResource.total,
      available: updatedResource.available,
      updated_at: updatedResource.updated_at,
      freshness: computeFreshness(updatedResource.updated_at),
    });
  }
  return updatedResource;
}

export async function updateBedRequestStatus(requestId, hospitalId, action) {
  const reqDoc = await BedRequest.findOne({ _id: requestId, hospital_id: hospitalId });
  if (!reqDoc) {
    const err = new Error('Bed request not found');
    err.status = 404;
    throw err;
  }

  if (action === 'reject') {
    if (reqDoc.status !== 'pending') {
      const err = new Error(`Cannot reject request in ${reqDoc.status} state`);
      err.status = 409;
      throw err;
    }
    reqDoc.status = 'rejected';
    await reqDoc.save();
  } else if (action === 'arrive') {
    if (reqDoc.status !== 'accepted') {
      const err = new Error('Only accepted holds can be marked arrived');
      err.status = 409;
      throw err;
    }
    reqDoc.status = 'arrived';
    await reqDoc.save();
  } else if (action === 'cancel') {
    const wasAccepted = reqDoc.status === 'accepted';
    if (!['pending', 'accepted'].includes(reqDoc.status)) {
      const err = new Error(`Cannot cancel request in ${reqDoc.status} state`);
      err.status = 409;
      throw err;
    }
    reqDoc.status = 'cancelled';
    await reqDoc.save();
    if (wasAccepted) {
      await releaseBedForRequest(reqDoc);
    }
  }

  emitEvent('request:updated', {
    hospitalId: String(hospitalId),
    tracking_code: reqDoc.tracking_code,
    status: reqDoc.status,
  });

  return reqDoc;
}

export async function expireOverdueRequests(now = new Date()) {
  let expiredPending = 0;
  let expiredAccepted = 0;

  // 1. Expire pending requests past 5-min respond_by
  const overduePending = await BedRequest.find({
    status: 'pending',
    respond_by: { $lt: now },
  });
  for (const r of overduePending) {
    r.status = 'expired';
    await r.save();
    expiredPending++;
    emitEvent('request:updated', {
      hospitalId: String(r.hospital_id),
      tracking_code: r.tracking_code,
      status: 'expired',
    });
  }

  // 2. Expire accepted holds past 30-min expires_at & release the bed
  const overdueAccepted = await BedRequest.find({
    status: 'accepted',
    expires_at: { $lt: now },
  });
  for (const r of overdueAccepted) {
    r.status = 'expired';
    await r.save();
    await releaseBedForRequest(r);
    expiredAccepted++;
    emitEvent('request:updated', {
      hospitalId: String(r.hospital_id),
      tracking_code: r.tracking_code,
      status: 'expired',
    });
  }

  return { expiredPending, expiredAccepted };
}
