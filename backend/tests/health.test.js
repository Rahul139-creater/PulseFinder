import { describe, it, expect } from 'vitest';
import request from 'supertest';
import { createApp } from '../src/app.js';

describe('Phase 1: Health & Schema Setup', () => {
  const app = createApp();

  it('GET /api/health returns service status and default Delhi coordinates', async () => {
    const res = await request(app).get('/api/health');
    expect(res.status).toBe(200);
    expect(res.body.ok).toBe(true);
    expect(res.body.service).toBe('pulsefinder-api');
    expect(res.body.demoData).toBe(true);
    expect(res.body.city.name).toBe('Delhi');
  });
});
