import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import request from 'supertest';
import mongoose from 'mongoose';
import { createApp } from '../src/app.js';
import { connectDB } from '../src/config/db.js';
import { env } from '../src/config/env.js';
import { Hospital, Department } from '../src/models/index.js';

const hasDb = Boolean(env.mongodbUri);

describe.skipIf(!hasDb)('Phase 3: Auth, Ownership Guards & Super Admin', () => {
  const app = createApp();

  beforeAll(async () => {
    await connectDB();
  });

  afterAll(async () => {
    await mongoose.disconnect();
  });

  it('rejects unauthenticated requests to protected routes with 401', async () => {
    const hRes = await request(app).get('/api/hospital/overview');
    const sRes = await request(app).get('/api/super/health');
    expect(hRes.status).toBe(401);
    expect(sRes.status).toBe(401);
  });

  it('Hospital A cannot edit Hospital B and cannot access Super Admin routes', async () => {
    const agent = request.agent(app);
    const login = await agent
      .post('/api/auth/login')
      .send({ email: 'admin1@pulsefinder.demo', password: 'Hospital@123' });

    expect(login.status).toBe(200);
    expect(login.body.user.role).toBe('HOSPITAL_ADMIN');
    const csrf = login.body.csrfToken;

    // Cannot access super admin
    const superAttempt = await agent.get('/api/super/health');
    expect(superAttempt.status).toBe(403);

    // Find another hospital and its department
    const otherHospital = await Hospital.findOne({
      _id: { $ne: login.body.user.hospital_id },
    }).lean();
    const otherDept = await Department.findOne({ hospital_id: otherHospital._id }).lean();

    // Passing hospital_id of Hospital B is blocked with 403
    const crossHospitalPatch = await agent
      .patch('/api/hospital/resources/icu')
      .set('x-csrf-token', csrf)
      .send({ hospital_id: String(otherHospital._id), delta: 1 });
    expect(crossHospitalPatch.status).toBe(403);

    // Trying to delete Hospital B's department fails with 404 (scoped to req.user.hospital_id)
    if (otherDept) {
      const delOtherDept = await agent
        .delete(`/api/hospital/departments/${otherDept._id}`)
        .set('x-csrf-token', csrf);
      expect(delOtherDept.status).toBe(404);
    }

    // Can update own ICU resource (and confirm-all works)
    const ownOverview = await agent.get('/api/hospital/overview');
    expect(ownOverview.status).toBe(200);
    const confirm = await agent
      .post('/api/hospital/resources/confirm-all')
      .set('x-csrf-token', csrf);
    expect(confirm.status).toBe(200);
  });

  it('Super Admin can login, view KPIs, and approve/restore hospital status', async () => {
    const agent = request.agent(app);
    const login = await agent.post('/api/auth/login').send({
      email: env.superAdmin.email,
      password: env.superAdmin.password,
    });
    expect(login.status).toBe(200);
    expect(login.body.user.role).toBe('SUPER_ADMIN');
    const csrf = login.body.csrfToken;

    const health = await agent.get('/api/super/health');
    expect(health.status).toBe(200);
    expect(health.body.kpis.totalHospitals).toBeGreaterThanOrEqual(15);

    const pendingHospital = await Hospital.findOne({ status: 'pending' }).lean();
    if (pendingHospital) {
      const approve = await agent
        .patch(`/api/super/hospitals/${pendingHospital._id}/status`)
        .set('x-csrf-token', csrf)
        .send({ status: 'approved' });
      expect(approve.status).toBe(200);
      expect(approve.body.hospital.status).toBe('approved');

      // Restore back to pending so seed state remains clean
      await agent
        .patch(`/api/super/hospitals/${pendingHospital._id}/status`)
        .set('x-csrf-token', csrf)
        .send({ status: 'pending' });
    }
  });
});
