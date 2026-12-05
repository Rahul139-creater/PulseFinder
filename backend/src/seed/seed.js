import bcrypt from 'bcryptjs';
import mongoose from 'mongoose';
import { connectDB } from '../config/db.js';
import { env } from '../config/env.js';
import {
  User,
  City,
  Hospital,
  HospitalTiming,
  Department,
  Scheme,
  HospitalScheme,
  Resource,
  BloodStock,
  BedRequest,
  Donor,
  Ambulance,
  Report,
  SearchLog,
  Announcement,
  Setting,
  BLOOD_GROUPS,
  BLOOD_COMPONENTS,
  RESOURCE_TYPES,
  EMERGENCY_TYPES,
} from '../models/index.js';

const FICTIONAL_HOSPITALS = [
  { name: 'Indraprastha Metro Trauma Centre', type: 'government', area: 'Connaught Place', pincode: '110001', dLat: 0.008, dLng: -0.005, status: 'approved', is24x7: true, trust: 96, minsAgo: 8 },
  { name: 'Yamuna Lifeline Multi-Specialty', type: 'private', area: 'ITO', pincode: '110002', dLat: 0.015, dLng: 0.022, status: 'approved', is24x7: true, trust: 92, minsAgo: 15 },
  { name: 'Sarojini Care & Emergency Hospital', type: 'trust', area: 'Sarojini Nagar', pincode: '110023', dLat: -0.038, dLng: -0.018, status: 'approved', is24x7: true, trust: 88, minsAgo: 45 },
  { name: 'Rohini Jan Seva Medical Institute', type: 'government', area: 'Rohini', pincode: '110085', dLat: 0.095, dLng: -0.095, status: 'approved', is24x7: true, trust: 94, minsAgo: 12 },
  { name: 'Dwarka Apex Critical Care', type: 'private', area: 'Dwarka', pincode: '110075', dLat: -0.045, dLng: -0.155, status: 'approved', is24x7: true, trust: 90, minsAgo: 20 },
  { name: 'Lajpat Nagar Heart & Lung Centre', type: 'private', area: 'Lajpat Nagar', pincode: '110024', dLat: -0.046, dLng: 0.032, status: 'approved', is24x7: true, trust: 95, minsAgo: 5 },
  { name: 'Karol Bagh Civic General Hospital', type: 'government', area: 'Karol Bagh', pincode: '110005', dLat: 0.038, dLng: -0.021, status: 'approved', is24x7: true, trust: 85, minsAgo: 110 },
  { name: 'Saket Medicity Super Specialty', type: 'private', area: 'Saket', pincode: '110017', dLat: -0.092, dLng: 0.008, status: 'approved', is24x7: true, trust: 98, minsAgo: 10 },
  { name: 'Shahdara East Delhi District Hospital', type: 'government', area: 'Shahdara', pincode: '110032', dLat: 0.062, dLng: 0.082, status: 'approved', is24x7: true, trust: 82, minsAgo: 220 },
  { name: 'Vasant Kunj Mother & Child Care', type: 'trust', area: 'Vasant Kunj', pincode: '110070', dLat: -0.094, dLng: -0.052, status: 'approved', is24x7: true, trust: 91, minsAgo: 25 },
  { name: 'Pitampura Neuro & Stroke Institute', type: 'private', area: 'Pitampura', pincode: '110034', dLat: 0.082, dLng: -0.068, status: 'approved', is24x7: false, trust: 89, minsAgo: 70 },
  { name: 'Mayur Vihar Burn & Trauma Unit', type: 'government', area: 'Mayur Vihar', pincode: '110091', dLat: -0.012, dLng: 0.095, status: 'approved', is24x7: true, trust: 87, minsAgo: 18 },
  { name: 'Janakpuri Hope Charitable Hospital', type: 'trust', area: 'Janakpuri', pincode: '110058', dLat: 0.008, dLng: -0.125, status: 'approved', is24x7: true, trust: 84, minsAgo: 250 },
  { name: 'Narela North Care Hospital', type: 'private', area: 'Narela', pincode: '110040', dLat: 0.165, dLng: -0.115, status: 'pending', is24x7: true, trust: 100, minsAgo: 30 },
  { name: 'Okhla Industrial Emergency Clinic', type: 'trust', area: 'Okhla', pincode: '110020', dLat: -0.072, dLng: 0.065, status: 'pending', is24x7: false, trust: 100, minsAgo: 40 },
];

const DAYS = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'];

function slugify(text) {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
}

function randomInt(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

async function seed() {
  await connectDB();
  console.log('[Seed] Connected to MongoDB. Syncing indexes...');

  const models = [
    User, City, Hospital, HospitalTiming, Department, Scheme, HospitalScheme,
    Resource, BloodStock, BedRequest, Donor, Ambulance, Report, SearchLog,
    Announcement, Setting,
  ];
  await Promise.all(models.map((m) => m.syncIndexes()));

  // Clear existing data
  await Promise.all(models.map((m) => m.deleteMany({})));
  console.log('[Seed] Cleared existing collections.');

  // 1. City
  const city = await City.create({
    name: env.city.name,
    state: env.city.state,
    center: { type: 'Point', coordinates: [env.city.lng, env.city.lat] },
    active: true,
  });

  // 2. Super Admin
  const superPasswordHash = await bcrypt.hash(env.superAdmin.password, 10);
  const superAdmin = await User.create({
    name: env.superAdmin.name,
    email: env.superAdmin.email,
    phone: env.superAdmin.phone,
    password_hash: superPasswordHash,
    role: 'SUPER_ADMIN',
    hospital_id: null,
    active: true,
  });

  // 3. Schemes
  const schemeNames = ['Ayushman Bharat', 'CGHS', 'ECHS', 'Delhi Arogya Kosh'];
  const schemes = await Scheme.insertMany(schemeNames.map((name) => ({ name })));

  // 4. Hospitals, Admins, Timings, Departments, Resources, BloodStock, Ambulances
  const adminPasswordHash = await bcrypt.hash('Hospital@123', 10);
  const createdHospitals = [];

  for (let i = 0; i < FICTIONAL_HOSPITALS.length; i++) {
    const h = FICTIONAL_HOSPITALS[i];
    const lat = Number((env.city.lat + h.dLat).toFixed(6));
    const lng = Number((env.city.lng + h.dLng).toFixed(6));
    const updatedTime = new Date(Date.now() - h.minsAgo * 60 * 1000);

    const hospital = await Hospital.create({
      slug: slugify(h.name),
      name: h.name,
      type: h.type,
      city_id: city._id,
      address: `Plot ${10 + i * 3}, ${h.area}, ${env.city.name}`,
      pincode: h.pincode,
      location: { type: 'Point', coordinates: [lng, lat] },
      phone: `011-2400${String(1000 + i).slice(-4)}`,
      emergency_phone: `011-2499${String(1000 + i).slice(-4)}`,
      is_24x7: h.is24x7,
      status: h.status,
      trust_score: h.trust,
    });
    createdHospitals.push({ hospital, area: h.area });

    const hospitalAdmin = await User.create({
      name: `${h.area} Admin`,
      email: `admin${i + 1}@pulsefinder.demo`,
      phone: `9810000${String(100 + i).slice(-3)}`,
      password_hash: adminPasswordHash,
      role: 'HOSPITAL_ADMIN',
      hospital_id: hospital._id,
      active: true,
    });

    // Timings
    await HospitalTiming.insertMany(
      DAYS.map((day) => ({
        hospital_id: hospital._id,
        day,
        open_time: h.is24x7 ? '00:00' : '08:00',
        close_time: h.is24x7 ? '23:59' : '21:00',
        is_closed: false,
      }))
    );

    // Departments
    const deptPresets = [
      { name: 'Emergency & Trauma', emergency_types: ['accident', 'burn', 'breathing'], doctor_on_duty: 'Dr. R. Sharma' },
      { name: 'Cardiology & Stroke', emergency_types: ['heart', 'stroke'], doctor_on_duty: 'Dr. A. Verma' },
      { name: 'Maternity & Pediatrics', emergency_types: ['delivery', 'child'], doctor_on_duty: 'Dr. N. Gupta' },
    ];
    const selectedDepts = i % 3 === 0 ? deptPresets : deptPresets.slice(0, 2);
    await Department.insertMany(
      selectedDepts.map((d) => ({
        hospital_id: hospital._id,
        ...d,
        updated_at: updatedTime,
      }))
    );

    // Schemes (government hospitals get all, others get 1-2)
    const assignedSchemes = h.type === 'government' ? schemes : schemes.slice(0, (i % 2) + 1);
    await HospitalScheme.insertMany(
      assignedSchemes.map((s) => ({ hospital_id: hospital._id, scheme_id: s._id }))
    );

    // Resources
    await Resource.insertMany(
      RESOURCE_TYPES.map((type) => {
        const total = type === 'general' ? randomInt(30, 80) : randomInt(6, 20);
        // Make one hospital intentionally have 0 ICU to test edge cases
        const available = i === 6 && type === 'icu' ? 0 : randomInt(0, Math.ceil(total * 0.6));
        return {
          hospital_id: hospital._id,
          type,
          total,
          available,
          updated_at: updatedTime,
          updated_by: hospitalAdmin._id,
        };
      })
    );

    // Blood Stock
    const stockDocs = [];
    for (const group of BLOOD_GROUPS) {
      for (const component of BLOOD_COMPONENTS.slice(0, 2)) {
        stockDocs.push({
          hospital_id: hospital._id,
          group,
          component,
          units: randomInt(0, 12),
          updated_at: updatedTime,
        });
      }
    }
    await BloodStock.insertMany(stockDocs);

    // Ambulance (1 per approved hospital)
    if (h.status === 'approved') {
      await Ambulance.create({
        hospital_id: hospital._id,
        vehicle_number: `DL-1C-AB-${1000 + i}`,
        driver_name: `Driver ${i + 1}`,
        status: 'available',
        location: { type: 'Point', coordinates: [lng, lat] },
      });
    }
  }

  // 5. 30 Donors
  const donorDocs = [];
  for (let i = 1; i <= 30; i++) {
    const dLat = (Math.random() - 0.5) * 0.14;
    const dLng = (Math.random() - 0.5) * 0.18;
    donorDocs.push({
      name: `Demo Donor ${i}`,
      phone: `971100${String(1000 + i).slice(-4)}`,
      group: BLOOD_GROUPS[i % BLOOD_GROUPS.length],
      location: {
        type: 'Point',
        coordinates: [Number((env.city.lng + dLng).toFixed(6)), Number((env.city.lat + dLat).toFixed(6))],
      },
      last_donated_at: i % 4 === 0 ? new Date(Date.now() - 120 * 86400000) : null,
      consent_at: new Date(),
      available: i % 5 !== 0,
    });
  }
  await Donor.insertMany(donorDocs);

  // 6. 14 days of sample SearchLogs & BedRequests
  const searchLogs = [];
  const areas = ['Connaught Place', 'Rohini', 'Dwarka', 'Shahdara', 'Saket', 'Lajpat Nagar'];
  for (let d = 0; d < 14; d++) {
    const dayDate = new Date(Date.now() - d * 86400000);
    for (let j = 0; j < 6; j++) {
      const resource_type = RESOURCE_TYPES[(d + j) % RESOURCE_TYPES.length];
      const result_count = (d + j) % 4 === 0 ? 0 : randomInt(1, 9);
      searchLogs.push({
        city_id: city._id,
        emergency_type: EMERGENCY_TYPES[(d + j) % EMERGENCY_TYPES.length],
        resource_type,
        radius: [5, 10, 25][(d + j) % 3],
        result_count,
        area_label: areas[(d + j) % areas.length],
        location: { type: 'Point', coordinates: [env.city.lng, env.city.lat] },
        created_at: dayDate,
      });
    }
  }
  await SearchLog.insertMany(searchLogs);

  // Sample historical BedRequests
  const statuses = ['accepted', 'arrived', 'expired', 'rejected', 'cancelled'];
  const sampleBedRequests = [];
  for (let i = 0; i < 10; i++) {
    const h = createdHospitals[i % 10].hospital;
    sampleBedRequests.push({
      hospital_id: h._id,
      resource_type: RESOURCE_TYPES[i % 4],
      patient_phone: `9899000${String(100 + i).slice(-3)}`,
      eta_min: randomInt(10, 35),
      status: statuses[i % statuses.length],
      respond_by: new Date(Date.now() - 3600000),
      expires_at: new Date(Date.now() - 1800000),
      tracking_code: `PF-${100000 + i}`,
    });
  }
  await BedRequest.insertMany(sampleBedRequests);

  // Sample Report
  await Report.create({
    hospital_id: createdHospitals[6].hospital._id,
    reason: 'no_beds_available',
    note: 'Demo report: ICU count showed available but reception said full.',
    status: 'open',
  });

  // Announcements & Settings
  await Announcement.create({
    text_en: 'Demo data mode active. Always call hospital emergency desk before leaving.',
    text_hi: 'डेमो डेटा मोड सक्रिय है। निकलने से पहले हमेशा अस्पताल के इमरजेंसी नंबर पर कॉल करें।',
    active: true,
  });

  await Setting.create({ key: 'disaster_mode', value: false });

  console.log('[Seed] Done! Seeded:');
  console.log(`  - City: ${city.name}`);
  console.log(`  - Super Admin: ${superAdmin.email}`);
  console.log(`  - Hospitals: ${createdHospitals.length} (13 approved, 2 pending)`);
  console.log(`  - Hospital Admins: admin1@pulsefinder.demo .. admin15@pulsefinder.demo (pass: Hospital@123)`);
  console.log(`  - Donors: ${donorDocs.length}`);
  console.log(`  - SearchLogs: ${searchLogs.length}`);

  await mongoose.disconnect();
}

seed().catch((err) => {
  console.error('[Seed] Error:', err);
  process.exit(1);
});
