import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import request from 'supertest';
import mongoose from 'mongoose';
import { createApp } from '../src/app.js';
import { connectDB } from '../src/config/db.js';
import { env } from '../src/config/env.js';
import { Resource, Hospital, BedRequest, Report, Referral } from '../src/models/index.js';
import { expireOverdueRequests } from '../src/services/bedHoldService.js';

const hasDb = Boolean(env.mongodbUri);

describe.skipIf(!hasDb)('Phase 4: Atomic Bed Hold, Expiry, Referral & Reports', () => {
  const app = createApp();

  beforeAll(async () => {
    await connectDB();
  });

  afterAll(async () => {
    await mongoose.disconnect();
  });

  it('Email OTP send and verify work end-to-end', async () => {
    const sendRes = await request(app).post('/api/otp/send').send({ email: 'patient@example.com' });
    expect(sendRes.status).toBe(200);
    const otp = sendRes.body.mockOtpHint;
    expect(otp).toHaveLength(6);

    const verifyRes = await request(app)
      .post('/api/otp/verify')
      .send({ email: 'patient@example.com', otp });
    expect(verifyRes.status).toBe(200);
    expect(verifyRes.body.verified).toBe(true);
  });

  it('Two users cannot get the last bed, and expiry releases it', async () => {
    const agent = request.agent(app);
    const login = await agent
      .post('/api/auth/login')
      .send({ email: 'admin1@pulsefinder.demo', password: 'Hospital@123' });
    expect(login.status).toBe(200);
    const csrf = login.body.csrfToken;
    const hospitalId = login.body.user.hospital_id;

    // Save original ICU resource to restore later
    const origResource = await Resource.findOne({ hospital_id: hospitalId, type: 'icu' }).lean();

    // Set available = 1 (last bed)
    await Resource.updateOne(
      { hospital_id: hospitalId, type: 'icu' },
      { $set: { total: Math.max(origResource.total, 2), available: 1 } }
    );

    const r1 = await request(app).post('/api/bed-requests').send({
      hospital_id: hospitalId,
      resource_type: 'icu',
      patient_phone: '9811110001',
      eta_min: 15,
    });
    const r2 = await request(app).post('/api/bed-requests').send({
      hospital_id: hospitalId,
      resource_type: 'icu',
      patient_phone: '9811110002',
      eta_min: 20,
    });
    expect(r1.status).toBe(201);
    expect(r2.status).toBe(201);

    // Concurrent accept attempts for the last bed
    const [res1, res2] = await Promise.all([
      agent
        .patch(`/api/hospital/requests/${r1.body.request._id}`)
        .set('x-csrf-token', csrf)
        .send({ action: 'accept' }),
      agent
        .patch(`/api/hospital/requests/${r2.body.request._id}`)
        .set('x-csrf-token', csrf)
        .send({ action: 'accept' }),
    ]);

    const statuses = [res1.status, res2.status].sort();
    expect(statuses).toEqual([200, 409]);

    const afterAccept = await Resource.findOne({ hospital_id: hospitalId, type: 'icu' }).lean();
    expect(afterAccept.available).toBe(0);

    // Force accepted request to be expired and run expiry job
    const winnerId = res1.status === 200 ? r1.body.request._id : r2.body.request._id;
    await BedRequest.updateOne(
      { _id: winnerId },
      { $set: { expires_at: new Date(Date.now() - 60000) } }
    );

    const expiryResult = await expireOverdueRequests();
    expect(expiryResult.expiredAccepted).toBeGreaterThanOrEqual(1);

    const afterExpiry = await Resource.findOne({ hospital_id: hospitalId, type: 'icu' }).lean();
    expect(afterExpiry.available).toBe(1);

    // Cleanup test data & restore original resource
    await BedRequest.deleteMany({ _id: { $in: [r1.body.request._id, r2.body.request._id] } });
    await Resource.updateOne(
      { hospital_id: hospitalId, type: 'icu' },
      { $set: { total: origResource.total, available: origResource.available } }
    );
  });

  it('Hospital-to-hospital referral and verified wrong report (-10 trust) work', async () => {
    const h1Agent = request.agent(app);
    const l1 = await h1Agent
      .post('/api/auth/login')
      .send({ email: 'admin1@pulsefinder.demo', password: 'Hospital@123' });
    const h2Agent = request.agent(app);
    const l2 = await h2Agent
      .post('/api/auth/login')
      .send({ email: 'admin2@pulsefinder.demo', password: 'Hospital@123' });

    const refCreate = await h1Agent
      .post('/api/hospital/referrals')
      .set('x-csrf-token', l1.body.csrfToken)
      .send({
        to_hospital_id: l2.body.user.hospital_id,
        resource_type: 'ventilator',
        note: 'Need ventilator transfer',
      });
    expect(refCreate.status).toBe(201);

    const refAccept = await h2Agent
      .patch(`/api/hospital/referrals/${refCreate.body.referral._id}`)
      .set('x-csrf-token', l2.body.csrfToken)
      .send({ status: 'accepted' });
    expect(refAccept.status).toBe(200);
    expect(refAccept.body.referral.status).toBe('accepted');

    await Referral.deleteOne({ _id: refCreate.body.referral._id });

    // Wrong-info report -> Super Admin verifies -> trust_score -10
    const hospBefore = await Hospital.findById(l1.body.user.hospital_id).lean();
    const repRes = await request(app).post('/api/reports').send({
      hospital_id: l1.body.user.hospital_id,
      reason: 'no_beds_available',
      note: 'Test report',
    });
    expect(repRes.status).toBe(201);

    const sAgent = request.agent(app);
    const sLogin = await sAgent.post('/api/auth/login').send({
      email: env.superAdmin.email,
      password: env.superAdmin.password,
    });
    const verifyRep = await sAgent
      .patch(`/api/super/reports/${repRes.body.report._id}`)
      .set('x-csrf-token', sLogin.body.csrfToken)
      .send({ status: 'verified' });
    expect(verifyRep.status).toBe(200);
    expect(verifyRep.body.hospital.trust_score).toBe(Math.max(0, hospBefore.trust_score - 10));

    // Restore trust score & clean up test report
    await Hospital.updateOne(
      { _id: hospBefore._id },
      { $set: { trust_score: hospBefore.trust_score } }
    );
    await Report.deleteOne({ _id: repRes.body.report._id });
  });
});
