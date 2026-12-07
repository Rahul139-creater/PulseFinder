import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import request from 'supertest';
import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import { createApp } from '../src/app.js';
import { connectDB } from '../src/config/db.js';
import { env } from '../src/config/env.js';
import { User, Hospital, HospitalRegistry, Resource, HospitalTiming } from '../src/models/index.js';

const hasDb = Boolean(env.mongodbUri);

describe.skipIf(!hasDb)('User Hospital Registration & Document Verification', () => {
  const app = createApp();
  const testEmail = `hosp.reg.test.${Date.now()}@pulsefinder.demo`;
  const testRegNo = `CEA/UP/2026/${String(Date.now()).slice(-5)}`;
  let testUserId = null;
  let createdHospitalId = null;

  beforeAll(async () => {
    await connectDB();
    const hash = await bcrypt.hash('TestPass123!', 10);
    const user = await User.create({
      name: 'Test Hospital Owner',
      email: testEmail,
      phone: '9876543210',
      password_hash: hash,
      role: 'PUBLIC_USER',
      isVerified: true,
      emailVerified: true,
      active: true,
    });
    testUserId = user._id;

    await HospitalRegistry.create({
      registration_number: testRegNo,
      hospital_name: 'Agra Care Verification Test Hospital',
      type: 'private',
      address: '45 Taj Road, Agra',
      city: 'Agra',
      state: 'Uttar Pradesh',
      pincode: '282001',
      source: 'CEA',
      active: true,
    });
  });

  afterAll(async () => {
    if (createdHospitalId) {
      await Promise.all([
        Resource.deleteMany({ hospital_id: createdHospitalId }),
        HospitalTiming.deleteMany({ hospital_id: createdHospitalId }),
        Hospital.deleteOne({ _id: createdHospitalId }),
      ]);
    }
    await HospitalRegistry.deleteOne({ registration_number: testRegNo });
    if (testUserId) {
      await User.deleteOne({ _id: testUserId });
    }
    await mongoose.disconnect();
  });

  it('rejects unauthenticated requests to POST /api/hospitals/request-listing', async () => {
    const res = await request(app).post('/api/hospitals/request-listing').send({});
    expect(res.status).toBe(401);
  });

  it('verifies registry ID + hospital name + address + pincode + PDF signature strictly', async () => {
    const uAgent = request.agent(app);
    const login = await uAgent.post('/api/auth/login').send({
      email: testEmail,
      password: 'TestPass123!',
    });
    expect(login.status).toBe(200);
    const uCsrf = login.body.csrfToken;

    const validPdfBuf = Buffer.concat([
      Buffer.from('%PDF-1.4\n1 0 obj\n<< /Type /Catalog >>\nendobj\n'),
      Buffer.alloc(6000, 'A'),
    ]);

    // 1. Fake PDF (text bytes disguised as application/pdf, >5KB) must fail magic-byte check
    const fakePdfBuf = Buffer.from('FAKE_TXT_NOT_A_PDF '.repeat(400));
    const fakeRes = await uAgent
      .post('/api/hospitals/request-listing')
      .set('x-csrf-token', uCsrf)
      .send({
        name: 'Agra Care Verification Test Hospital',
        type: 'private',
        address: '45 Taj Road, Agra',
        pincode: '282001',
        phone: '9876543210',
        emergency_phone: '9876543211',
        is_24x7: true,
        registration_number: testRegNo,
        document_name: 'fake.pdf',
        document_data_url: `data:application/pdf;base64,${fakePdfBuf.toString('base64')}`,
      });
    expect(fakeRes.status).toBe(400);
    expect(fakeRes.body.error).toMatch(/signature/i);

    // 2. Unregistered / made-up ID must be rejected (400)
    const unregRes = await uAgent
      .post('/api/hospitals/request-listing')
      .set('x-csrf-token', uCsrf)
      .send({
        name: 'Agra Care Verification Test Hospital',
        type: 'private',
        address: '45 Taj Road, Agra',
        pincode: '282001',
        phone: '9876543210',
        emergency_phone: '9876543211',
        is_24x7: true,
        registration_number: 'CEA/UP/2099/00000',
        document_name: 'license.pdf',
        document_data_url: `data:application/pdf;base64,${validPdfBuf.toString('base64')}`,
      });
    expect(unregRes.status).toBe(400);
    expect(unregRes.body.error).toMatch(/not found in the Clinical Establishment/i);

    // 3. Registered ID with WRONG hospital name must be rejected (400)
    const wrongNameRes = await uAgent
      .post('/api/hospitals/request-listing')
      .set('x-csrf-token', uCsrf)
      .send({
        name: 'Completely Different Hospital',
        type: 'private',
        address: '45 Taj Road, Agra',
        pincode: '282001',
        phone: '9876543210',
        emergency_phone: '9876543211',
        is_24x7: true,
        registration_number: testRegNo,
        document_name: 'license.pdf',
        document_data_url: `data:application/pdf;base64,${validPdfBuf.toString('base64')}`,
      });
    expect(wrongNameRes.status).toBe(400);
    expect(wrongNameRes.body.error).toMatch(/does not match/i);

    // 4. Registered ID with MATCHING name + address + pincode + valid PDF succeeds (201)
    const okRes = await uAgent
      .post('/api/hospitals/request-listing')
      .set('x-csrf-token', uCsrf)
      .send({
        name: 'Agra Care Verification Test Hospital',
        type: 'private',
        address: '45 Taj Road, Agra',
        pincode: '282001',
        phone: '9876543210',
        emergency_phone: '9876543211',
        is_24x7: true,
        registration_number: testRegNo,
        document_name: 'license.pdf',
        document_data_url: `data:application/pdf;base64,${validPdfBuf.toString('base64')}`,
      });
    expect(okRes.status).toBe(201);
    expect(okRes.body.hospital.status).toBe('pending');
    createdHospitalId = okRes.body.hospital._id;

    // 5. Anti-spam guard: second pending request from same user is blocked (429)
    const spamRes = await uAgent
      .post('/api/hospitals/request-listing')
      .set('x-csrf-token', uCsrf)
      .send({
        name: 'Agra Care Verification Test Hospital',
        type: 'private',
        address: '45 Taj Road, Agra',
        pincode: '282001',
        phone: '9876543210',
        emergency_phone: '9876543211',
        is_24x7: true,
        registration_number: testRegNo,
        document_name: 'license2.pdf',
        document_data_url: `data:application/pdf;base64,${validPdfBuf.toString('base64')}`,
      });
    expect(spamRes.status).toBe(429);

    // 6. Super Admin can view the document and approve, promoting user to HOSPITAL_ADMIN
    const sAgent = request.agent(app);
    const sLogin = await sAgent.post('/api/auth/login').send({
      email: env.superAdmin.email,
      password: env.superAdmin.password,
    });
    const sCsrf = sLogin.body.csrfToken;

    const docRes = await sAgent.get(`/api/super/hospitals/${createdHospitalId}/document`);
    expect(docRes.status).toBe(200);
    expect(docRes.body.registration_number).toBe(testRegNo);

    const approveRes = await sAgent
      .patch(`/api/super/hospitals/${createdHospitalId}/status`)
      .set('x-csrf-token', sCsrf)
      .send({ status: 'approved' });
    expect(approveRes.status).toBe(200);
    expect(approveRes.body.hospital.status).toBe('approved');

    const updatedUser = await User.findById(testUserId).lean();
    expect(updatedUser.role).toBe('HOSPITAL_ADMIN');
    expect(String(updatedUser.hospital_id)).toBe(String(createdHospitalId));
  });
});
