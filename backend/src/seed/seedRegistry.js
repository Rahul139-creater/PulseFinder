import { HospitalRegistry } from '../models/index.js';

export const REGISTRY_ENTRIES = [
  {
    registration_number: 'CEA/UP/2023/12345',
    hospital_name: 'Agra Care Multi-Specialty Hospital',
    type: 'private',
    address: '45 Taj Road, Agra',
    city: 'Agra',
    state: 'Uttar Pradesh',
    pincode: '282001',
    source: 'CEA',
  },
  {
    registration_number: 'NIN-1000282001',
    hospital_name: 'SN Medical Emergency Centre',
    type: 'government',
    address: 'Motilal Nehru Road, Agra',
    city: 'Agra',
    state: 'Uttar Pradesh',
    pincode: '282002',
    source: 'NIN',
  },
  {
    registration_number: 'CEA/PB/2024/14101',
    hospital_name: 'Ludhiana Lifeline Trauma Hospital',
    type: 'private',
    address: 'Ferozepur Road, Ludhiana',
    city: 'Ludhiana',
    state: 'Punjab',
    pincode: '141001',
    source: 'CEA',
  },
  {
    registration_number: 'CEA/DL/2023/11001',
    hospital_name: 'Connaught Place Metro Hospital',
    type: 'private',
    address: 'Barakhamba Road, Connaught Place, New Delhi',
    city: 'Delhi',
    state: 'Delhi',
    pincode: '110001',
    source: 'CEA',
  },
  {
    registration_number: 'NIN-1000110024',
    hospital_name: 'Lajpat Nagar Heart & Critical Care',
    type: 'trust',
    address: 'Ring Road, Lajpat Nagar, New Delhi',
    city: 'Delhi',
    state: 'Delhi',
    pincode: '110024',
    source: 'NIN',
  },
  {
    registration_number: 'CEA/MH/2023/40001',
    hospital_name: 'Fort Mumbai Emergency Institute',
    type: 'private',
    address: 'DN Road, Fort, Mumbai',
    city: 'Mumbai',
    state: 'Maharashtra',
    pincode: '400001',
    source: 'CEA',
  },
  {
    registration_number: 'CEA/RJ/2024/30201',
    hospital_name: 'Jaipur Pink City Medical Centre',
    type: 'private',
    address: 'MI Road, Jaipur',
    city: 'Jaipur',
    state: 'Rajasthan',
    pincode: '302001',
    source: 'CEA',
  },
  {
    registration_number: 'CEA/KA/2024/56001',
    hospital_name: 'Bengaluru Apex Super Specialty',
    type: 'private',
    address: 'MG Road, Bengaluru',
    city: 'Bengaluru',
    state: 'Karnataka',
    pincode: '560001',
    source: 'CEA',
  },
];

export async function seedHospitalRegistry() {
  for (const entry of REGISTRY_ENTRIES) {
    await HospitalRegistry.updateOne(
      { registration_number: entry.registration_number },
      { $setOnInsert: entry },
      { upsert: true }
    );
  }
}

if (import.meta.url === `file://${process.argv[1]}`) {
  import('../config/db.js').then(async ({ connectDB }) => {
    await connectDB();
    await seedHospitalRegistry();
    console.log(`Seeded ${REGISTRY_ENTRIES.length} HospitalRegistry entries.`);
    process.exit(0);
  });
}
