import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import request from 'supertest';
import mongoose from 'mongoose';
import { createApp } from '../src/app.js';
import { connectDB } from '../src/config/db.js';
import { env } from '../src/config/env.js';

const hasDb = Boolean(env.mongodbUri);

describe.skipIf(!hasDb)('Phase 2: Public Search, SOS, Detail & Blood APIs', () => {
  const app = createApp();

  beforeAll(async () => {
    await connectDB();
  });

  afterAll(async () => {
    await mongoose.disconnect();
  });

  it('GET /api/hospitals/nearby returns only approved hospitals within radius', async () => {
    const res2km = await request(app).get('/api/hospitals/nearby?lat=28.6139&lng=77.2090&radius=2');
    const res25km = await request(app).get('/api/hospitals/nearby?lat=28.6139&lng=77.2090&radius=25');

    expect(res2km.status).toBe(200);
    expect(res25km.status).toBe(200);
    expect(res25km.body.count).toBeGreaterThanOrEqual(res2km.body.count);
    expect(res25km.body.hospitals.every((h) => h.status === 'approved')).toBe(true);
    expect(res2km.body.hospitals.every((h) => h.distance_km <= 2)).toBe(true);
  });

  it('GET /api/hospitals/nearby filters by type=government and scheme=Ayushman', async () => {
    const res = await request(app).get(
      '/api/hospitals/nearby?radius=25&type=government&scheme=Ayushman'
    );
    expect(res.status).toBe(200);
    expect(res.body.count).toBeGreaterThan(0);
    for (const h of res.body.hospitals) {
      expect(h.type).toBe('government');
      expect(h.schemes.some((s) => s.toLowerCase().includes('ayushman'))).toBe(true);
    }
  });

  it('GET /api/hospitals/nearby filters by emergencyType=heart', async () => {
    const res = await request(app).get('/api/hospitals/nearby?radius=25&emergencyType=heart');
    expect(res.status).toBe(200);
    expect(res.body.count).toBeGreaterThan(0);
    for (const h of res.body.hospitals) {
      expect(h.departments.some((d) => d.emergency_types.includes('heart'))).toBe(true);
    }
  });

  it('POST /api/sos returns top 3 hospitals with notice', async () => {
    const res = await request(app)
      .post('/api/sos')
      .send({ lat: 28.6139, lng: 77.209, emergencyType: 'accident' });
    expect(res.status).toBe(200);
    expect(res.body.hospitals.length).toBeLessThanOrEqual(3);
    expect(res.body.hospitals.length).toBeGreaterThan(0);
    expect(res.body.notice).toBe('Please call before leaving');
  });

  it('GET /api/hospitals/:slug returns full detail for approved hospital and 404 for pending/missing', async () => {
    const detail = await request(app).get('/api/hospitals/indraprastha-metro-trauma-centre');
    expect(detail.status).toBe(200);
    expect(detail.body.hospital.name).toBe('Indraprastha Metro Trauma Centre');
    expect(detail.body.hospital.blood_stock.length).toBeGreaterThan(0);

    const pending = await request(app).get('/api/hospitals/narela-north-care-hospital');
    expect(pending.status).toBe(404);
  });

  it('GET /api/blood/search returns hospitals with matching blood group & component', async () => {
    const res = await request(app).get('/api/blood/search?group=O%2B&component=whole_blood&radius=25');
    expect(res.status).toBe(200);
    for (const item of res.body.results) {
      expect(item.stocks.some((s) => s.group === 'O+' && s.units > 0)).toBe(true);
    }
  });

  it('GET /api/hospitals/suggest and nearby q=inder match Indraprastha', async () => {
    const suggest = await request(app).get('/api/hospitals/suggest?q=inder');
    expect(suggest.status).toBe(200);
    expect(suggest.body.suggestions.some((s) => s.name.includes('Indraprastha'))).toBe(true);

    const nearby = await request(app).get('/api/hospitals/nearby?q=inder');
    expect(nearby.status).toBe(200);
    expect(nearby.body.hospitals.some((h) => h.name.includes('Indraprastha'))).toBe(true);
  });
});
