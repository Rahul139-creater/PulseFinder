import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import request from 'supertest';
import mongoose from 'mongoose';
import { createApp } from '../src/app.js';
import { connectDB } from '../src/config/db.js';
import { env } from '../src/config/env.js';
import { Ambulance } from '../src/models/index.js';

const hasDb = Boolean(env.mongodbUri);

describe.skipIf(!hasDb)('Phase 6: Ambulance Simulation & Disaster Mode', () => {
  const app = createApp();

  beforeAll(async () => {
    await connectDB();
  });

  afterAll(async () => {
    await mongoose.disconnect();
  });

  it('POST /api/ambulances/request dispatches ambulance and GET /api/ambulances/:id returns it', async () => {
    const reqRes = await request(app)
      .post('/api/ambulances/request')
      .send({ lat: 28.6139, lng: 77.209 });
    expect(reqRes.status).toBe(201);
    expect(reqRes.body.ambulance.status).toBe('dispatched');

    const getRes = await request(app).get(`/api/ambulances/${reqRes.body.ambulance._id}`);
    expect(getRes.status).toBe(200);
    expect(getRes.body.ambulance.vehicle_number).toBeTruthy();

    // Restore to available
    await Ambulance.updateOne(
      { _id: reqRes.body.ambulance._id },
      { $set: { status: 'available' } }
    );
  });

  it('Super Admin can toggle disaster_mode and public disaster board reflects it', async () => {
    const sAgent = request.agent(app);
    const login = await sAgent.post('/api/auth/login').send({
      email: env.superAdmin.email,
      password: env.superAdmin.password,
    });
    const csrf = login.body.csrfToken;

    const enable = await sAgent
      .patch('/api/super/settings')
      .set('x-csrf-token', csrf)
      .send({ key: 'disaster_mode', value: true });
    expect(enable.status).toBe(200);

    const board = await request(app).get('/api/public/disaster-board');
    expect(board.status).toBe(200);
    expect(board.body.disaster_mode).toBe(true);
    expect(board.body.summary.totalBeds).toBeGreaterThan(0);

    // Restore disaster_mode to false
    await sAgent
      .patch('/api/super/settings')
      .set('x-csrf-token', csrf)
      .send({ key: 'disaster_mode', value: false });
  });
});
