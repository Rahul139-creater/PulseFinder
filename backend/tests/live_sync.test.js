import { describe, it, expect } from 'vitest';
import {
  slugify,
  inferHospitalType,
  normalizeOsmElement,
  buildOverpassQuery,
  getGeoTileKey,
  INDIA_MAJOR_CITIES,
  ensureNearbyHospitalsDiscovered,
} from '../src/services/hospitalSyncService.js';
import { hashApiKey } from '../src/services/integrationService.js';
import { hmsPushSyncHandler, runSuperSyncHandler } from '../src/controllers/integrationController.js';

function createMockRes() {
  return {
    statusCode: 200,
    body: null,
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(payload) {
      this.body = payload;
      return this;
    },
  };
}

describe('Live Hospital Sync & HMS Integration Unit Tests', () => {
  it('inferHospitalType classifies government, trust, and private hospitals accurately', () => {
    expect(inferHospitalType({ name: 'AIIMS Trauma Centre', 'operator:type': 'government' })).toBe(
      'government'
    );
    expect(inferHospitalType({ name: 'St. Jude Charitable Trust Hospital' })).toBe('trust');
    expect(inferHospitalType({ name: 'Apollo Spectra Hospital' })).toBe('private');
  });

  it('normalizeOsmElement maps node/way coordinates as [lng, lat] and builds deterministic slug', () => {
    const normalized = normalizeOsmElement(
      {
        type: 'way',
        id: 987654321,
        center: { lat: 28.6139, lon: 77.209 },
        tags: {
          name: 'Metro Care Hospital',
          'addr:street': 'Ring Road',
          'addr:postcode': '110001',
          phone: '+91-11-23456789;+91-11-98765432',
          opening_hours: '24/7',
        },
      },
      'Delhi'
    );

    expect(normalized).not.toBeNull();
    expect(normalized.external_source).toBe('osm');
    expect(normalized.external_id).toBe('way/987654321');
    expect(normalized.slug).toBe(`${slugify('Metro Care Hospital')}-w987654321`);
    expect(normalized.location.coordinates).toEqual([77.209, 28.6139]);
    expect(normalized.pincode).toBe('110001');
    expect(normalized.phone).toBe('+91-11-23456789');
    expect(normalized.is_24x7).toBe(true);
  });

  it('normalizeOsmElement skips unnamed elements', () => {
    expect(normalizeOsmElement({ type: 'node', id: 1, lat: 28.6, lon: 77.2, tags: {} })).toBeNull();
  });

  it('buildOverpassQuery uses around query when coordinates provided and area query otherwise', () => {
    const aroundQ = buildOverpassQuery({
      cityName: 'Delhi',
      centerLat: 28.6139,
      centerLng: 77.209,
      radiusMeters: 15000,
      limit: 50,
    });
    expect(aroundQ).toContain('around:15000,28.6139,77.209');
    expect(aroundQ).toContain('out center tags 50;');

    const areaQ = buildOverpassQuery({ cityName: 'Mumbai', limit: 80 });
    expect(areaQ).toContain('area["name"="Mumbai"]');
    expect(areaQ).toContain('out center tags 80;');
  });

  it('hashApiKey produces consistent 64-char SHA-256 hex digest', () => {
    const h1 = hashApiKey('pf_hms_test_123');
    const h2 = hashApiKey('pf_hms_test_123');
    expect(h1).toBe(h2);
    expect(h1).toHaveLength(64);
  });

  it('hmsPushSyncHandler rejects missing API key with 401', async () => {
    const res = createMockRes();
    await hmsPushSyncHandler({ headers: {}, body: { confirmAll: true } }, res, () => {});
    expect(res.statusCode).toBe(401);
  });

  it('runSuperSyncHandler rejects invalid cityName with 400', async () => {
    const res = createMockRes();
    await runSuperSyncHandler({ body: { cityName: 'A' } }, res, () => {});
    expect(res.statusCode).toBe(400);
  });

  it('getGeoTileKey buckets nearby coordinates and INDIA_MAJOR_CITIES includes metros', () => {
    expect(getGeoTileKey(29.534, 76.969)).toBe('29.5:77.0');
    expect(INDIA_MAJOR_CITIES.length).toBeGreaterThanOrEqual(15);
    expect(INDIA_MAJOR_CITIES.some((c) => c.name === 'Mumbai')).toBe(true);
  });

  it('ensureNearbyHospitalsDiscovered skips safely in test mode', async () => {
    const res = await ensureNearbyHospitalsDiscovered({ lat: 28.6139, lng: 77.209 });
    expect(res.triggered).toBe(false);
  });
});
