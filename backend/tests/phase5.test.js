import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import request from 'supertest';
import mongoose from 'mongoose';
import { createApp } from '../src/app.js';
import { connectDB } from '../src/config/db.js';
import { env } from '../src/config/env.js';
import { BloodRequest, Donor } from '../src/models/index.js';

const hasDb = Boolean(env.mongodbUri);

describe.skipIf(!hasDb)('Phase 5: Blood Broadcast, Donor Registry & Analytics', () => {
  const app = createApp();

  beforeAll(async () => {
    await connectDB();
  });

  afterAll(async () => {
    await mongoose.disconnect();
  });

  it('Blood request masks phone until donor accepts', async () => {
    const createRes = await request(app).post('/api/blood-requests').send({
      group: 'O+',
      component: 'whole_blood',
      units: 2,
      pincode: '110001',
      phone: '9876543210',
      hospital_name: 'Indraprastha Metro Trauma Centre',
    });
    expect(createRes.status).toBe(201);
    expect(createRes.body.request.phone_hidden).toBe(true);
    expect(createRes.body.request.phone).not.toBe('9876543210');

    const listRes = await request(app).get('/api/blood-requests');
    expect(listRes.status).toBe(200);
    const found = listRes.body.requests.find((r) => r._id === createRes.body.request._id);
    expect(found.phone_hidden).toBe(true);
    expect(found.phone).not.toBe('9876543210');

    const acceptRes = await request(app)
      .post(`/api/blood-requests/${createRes.body.request._id}/accept`)
      .send({ donor_phone: '9811119999', donor_name: 'Test Donor' });
    expect(acceptRes.status).toBe(200);
    expect(acceptRes.body.request.phone).toBe('9876543210');
    expect(acceptRes.body.request.phone_hidden).toBe(false);

    await BloodRequest.deleteOne({ _id: createRes.body.request._id });
  });

  it('Donor registration requires consent and supports delete', async () => {
    const bad = await request(app).post('/api/donors').send({
      name: 'No Consent',
      phone: '9811118888',
      group: 'A+',
      consent: false,
    });
    expect(bad.status).toBe(400);

    const good = await request(app).post('/api/donors').send({
      name: 'Test Volunteer',
      phone: '9811118888',
      group: 'A+',
      pincode: '110001',
      consent: true,
    });
    expect(good.status).toBe(201);

    const del = await request(app).delete('/api/donors/me?phone=9811118888');
    expect(del.status).toBe(200);
    const check = await Donor.findOne({ phone: '9811118888' }).lean();
    expect(check).toBeNull();
  });

  it('Hospital and Super Admin analytics endpoints return structured data', async () => {
    const hAgent = request.agent(app);
    await hAgent
      .post('/api/auth/login')
      .send({ email: 'admin1@pulsefinder.demo', password: 'Hospital@123' });
    const hAnalytics = await hAgent.get('/api/hospital/analytics');
    expect(hAnalytics.status).toBe(200);
    expect(hAnalytics.body.occupancy.length).toBeGreaterThan(0);

    const sAgent = request.agent(app);
    await sAgent.post('/api/auth/login').send({
      email: env.superAdmin.email,
      password: env.superAdmin.password,
    });
    const sAnalytics = await sAgent.get('/api/super/analytics');
    expect(sAnalytics.status).toBe(200);
    expect(Array.isArray(sAnalytics.body.unmetByArea)).toBe(true);
    expect(Array.isArray(sAnalytics.body.capacityByHospital)).toBe(true);
  });
});
