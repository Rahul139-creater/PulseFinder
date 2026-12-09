import { test, expect } from '@playwright/test';
import { createRequire } from 'node:module';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const require = createRequire(path.resolve(__dirname, '../backend/package.json'));
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const dotenv = require('dotenv');

dotenv.config({ path: path.resolve(__dirname, '../.env') });

const MONGODB_URI = process.env.MONGODB_URI;

function makeTempPdfBuffer() {
  return Buffer.concat([
    Buffer.from('%PDF-1.4\n1 0 obj\n<< /Type /Catalog >>\nendobj\n'),
    Buffer.alloc(6000, 'A'),
  ]);
}

test.describe('PulseFinder End-to-End Verification (Public User, Hospital Admin, Super Admin)', () => {
  const testUserEmail = `e2e.user.${Date.now()}@pulsefinder.demo`;
  const testRegNo = `CEA/UP/2026/${String(Date.now()).slice(-5)}`;
  let testUserId = null;
  let createdHospitalId = null;

  test.beforeAll(async () => {
    if (!MONGODB_URI) return;
    await mongoose.connect(MONGODB_URI);
    const db = mongoose.connection.db;

    const hash = await bcrypt.hash('TestPass123!', 10);
    const uRes = await db.collection('users').insertOne({
      name: 'E2E Hospital Applicant',
      email: testUserEmail,
      phone: '9876543210',
      password_hash: hash,
      role: 'PUBLIC_USER',
      isVerified: true,
      emailVerified: true,
      active: true,
      createdAt: new Date(),
      updatedAt: new Date(),
    });
    testUserId = uRes.insertedId;

    await db.collection('hospitalregistries').insertOne({
      registration_number: testRegNo,
      hospital_name: 'E2E Agra Verified Hospital',
      type: 'private',
      address: '45 Taj Road, Agra',
      city: 'Agra',
      state: 'Uttar Pradesh',
      pincode: '282001',
      source: 'CEA',
      active: true,
      createdAt: new Date(),
      updatedAt: new Date(),
    });
  });

  test.afterAll(async () => {
    if (!MONGODB_URI) return;
    const db = mongoose.connection.db;
    if (createdHospitalId) {
      await db.collection('resources').deleteMany({ hospital_id: createdHospitalId });
      await db.collection('hospitaltimings').deleteMany({ hospital_id: createdHospitalId });
      await db.collection('hospitals').deleteOne({ _id: createdHospitalId });
    }
    await db.collection('hospitalregistries').deleteOne({ registration_number: testRegNo });
    if (testUserId) {
      await db.collection('users').deleteOne({ _id: testUserId });
    }
    await db.collection('announcements').deleteMany({ text_en: /E2E Live Test Notice/i });
    await mongoose.disconnect();
  });

  test('1. Public User: Location Popup, Agra Pincode, Hindi/English Toggle, Search, SOS & Blood', async ({
    page,
  }) => {
    await page.goto('/');

    // Startup location popup appears
    await expect(page.getByText('Enable Your Location')).toBeVisible();
    await page.getByPlaceholder('6-digit pincode (e.g. 141001, 110001)').fill('282001');
    await page.getByRole('button', { name: 'Apply' }).click();

    // Location bar resolves Agra, Uttar Pradesh (282001)
    await expect(page.getByText(/Agra.*282001/i)).toBeVisible({ timeout: 15000 });

    // Logged out: "Add Hospital" must NOT be visible in Navbar
    await expect(page.getByRole('link', { name: /Add Hospital/i })).toHaveCount(0);

    // Language Toggle: English -> Hindi -> English
    await page.getByRole('button', { name: /Change language|भाषा बदलें/i }).click();
    await expect(
      page.getByRole('navigation').getByRole('link', { name: 'अस्पताल खोजें' })
    ).toBeVisible();
    await expect(page.getByRole('navigation').getByRole('link', { name: 'ब्लड खोजें' })).toBeVisible();
    await page.getByRole('button', { name: /Change language|भाषा बदलें/i }).click();
    await expect(
      page.getByRole('navigation').getByRole('link', { name: 'Find Hospitals' })
    ).toBeVisible();

    // Navigate to Search Hospitals & verify Agra hospitals load
    await page.getByRole('navigation').getByRole('link', { name: 'Find Hospitals' }).click();
    await expect(page).toHaveURL(/\/search/);
    await expect(page.getByText(/hospitals within/i)).toBeVisible({ timeout: 25000 });

    // SOS flow + Simulated Ambulance Tracking
    await page.getByRole('link', { name: 'SOS' }).first().click();
    await expect(page).toHaveURL(/\/sos/);
    await expect(page.getByText('One-Tap Emergency SOS')).toBeVisible();
    await page.getByRole('button', { name: 'Track Simulated Ambulance' }).click();
    await expect(page).toHaveURL(/\/ambulance\//);
    await expect(page.getByText(/Simulated Ambulance Tracking/i)).toBeVisible({ timeout: 15000 });

    // Blood Search page
    await page.getByRole('link', { name: 'Blood Search' }).first().click();
    await expect(page).toHaveURL(/\/blood/);
    await expect(page.getByText('Blood Bank Search')).toBeVisible();
  });

  test('2. Signed-in Normal User: Add Hospital with Registry + PDF Verification', async ({ page }) => {
    await page.goto('/login');
    await page.evaluate(() => localStorage.setItem('pf_location_prompted', '1'));

    await page.locator('input[type="email"]').fill(testUserEmail);
    await page.locator('input[type="password"]').fill('TestPass123!');
    await page.getByRole('button', { name: /Sign In|Login/i }).click();

    await expect(page).toHaveURL(/\/account|\/$/, { timeout: 15000 });

    await page
      .getByRole('button', { name: /Continue with Delhi/i })
      .click({ timeout: 5000 })
      .catch(() => {});

    // Logged in: "Add Hospital" link IS visible in Navbar
    const addHospLink = page.getByRole('link', { name: 'Add Hospital' }).first();
    await expect(addHospLink).toBeVisible();
    await addHospLink.click();
    await expect(page).toHaveURL(/\/register-hospital/);

    // Fill form with WRONG hospital name first -> must be rejected!
    await page.getByPlaceholder(/City Care Multi-Specialty/i).fill('Fake Wrong Hospital');
    await page.getByPlaceholder(/282001/i).fill('282001');
    await page.getByPlaceholder(/CEA\/UP\/2023/i).fill(testRegNo);
    await page.getByPlaceholder(/Street, Area, Landmark/i).fill('45 Taj Road, Agra');
    await page.getByPlaceholder(/\+91 98/i).fill('9876543210');
    await page.getByPlaceholder(/\+91 11/i).fill('9876543211');

    const pdfInput = page.locator('input[type="file"]');
    await pdfInput.setInputFiles({
      name: 'license.pdf',
      mimeType: 'application/pdf',
      buffer: makeTempPdfBuffer(),
    });

    await page.getByRole('button', { name: /Verify Document & Submit Request/i }).click();
    await expect(page.getByText(/does not match/i)).toBeVisible({ timeout: 10000 });

    // Now enter MATCHING registered hospital name -> succeeds!
    await page.getByPlaceholder(/City Care Multi-Specialty/i).fill('E2E Agra Verified Hospital');
    await page.getByRole('button', { name: /Verify Document & Submit Request/i }).click();
    await expect(page.getByText(/Document verified!/i)).toBeVisible({ timeout: 15000 });
    await expect(page.getByText('E2E Agra Verified Hospital')).toBeVisible();

    if (MONGODB_URI && mongoose.connection.readyState === 1) {
      const h = await mongoose.connection.db
        .collection('hospitals')
        .findOne({ registration_number: testRegNo });
      if (h) createdHospitalId = h._id;
    }
  });

  test('3. Super Admin: Announcement Publish/Delete + Hospital View Doc, Approve & Suspend', async ({
    page,
  }) => {
    await page.goto('/login');
    await page.evaluate(() => localStorage.setItem('pf_location_prompted', '1'));

    await page.locator('input[type="email"]').fill(process.env.SUPER_ADMIN_EMAIL || 'owner@pulsefinder.demo');
    await page.locator('input[type="password"]').fill(process.env.SUPER_ADMIN_PASSWORD || 'ChangeMe@123');
    await page.getByRole('button', { name: /Sign In|Login/i }).click();
    await expect(page).toHaveURL(/\/super/, { timeout: 15000 });

    // A) Publish Announcement -> verify visible to public -> Delete Announcement -> verify gone
    await page.goto('/super/settings');
    await page
      .getByPlaceholder(/Announcement in English/i)
      .fill('E2E Live Test Notice: Emergency Blood Camp Open');
    await page
      .getByPlaceholder(/Announcement in Hindi/i)
      .fill('E2E लाइव सूचना: इमरजेंसी ब्लड कैंप खुला है');
    await page.getByRole('button', { name: /Publish Announcement/i }).click();
    await expect(page.getByText(/Announcement published live/i)).toBeVisible({ timeout: 10000 });

    // Verify public homepage shows the polished Public Notice banner
    await page.goto('/');
    await expect(page.getByText('Public Notice')).toBeVisible({ timeout: 10000 });
    await expect(
      page.getByText('E2E Live Test Notice: Emergency Blood Camp Open')
    ).toBeVisible();

    // Delete the test announcement in Super Admin
    await page.goto('/super/settings');
    const annCard = page
      .locator('div')
      .filter({ hasText: 'E2E Live Test Notice: Emergency Blood Camp Open' })
      .filter({ has: page.locator('button') })
      .last();
    await annCard.locator('button').click();
    await expect(
      page.getByText('E2E Live Test Notice: Emergency Blood Camp Open')
    ).toHaveCount(0, { timeout: 10000 });

    // B) Super Admin Hospital Review: View Doc -> Approve -> Suspend
    await page.goto('/super/hospitals');
    await page.getByPlaceholder('Search hospital name...').fill('E2E Agra Verified Hospital');
    await expect(page.getByText('E2E Agra Verified Hospital')).toBeVisible({ timeout: 10000 });

    await page.getByRole('button', { name: 'View Doc' }).first().click();
    await expect(page.getByText(/Verification Document — E2E Agra Verified Hospital/i)).toBeVisible();
    await page.getByRole('button', { name: 'Approve Hospital' }).click();
    await expect(page.locator('tbody').getByText('approved').first()).toBeVisible({ timeout: 10000 });

    // Test Suspend (accept browser confirm dialog)
    page.on('dialog', (dialog) => dialog.accept());
    await page.getByRole('button', { name: 'Suspend' }).first().click();
    await expect(page.locator('tbody').getByText('suspended').first()).toBeVisible({ timeout: 10000 });
  });

  test('4. Hospital Admin: Login, Overview & Bed Resource Update', async ({ page }) => {
    await page.goto('/login');
    await page.evaluate(() => localStorage.setItem('pf_location_prompted', '1'));

    await page.locator('input[type="email"]').fill('admin1@pulsefinder.demo');
    await page.locator('input[type="password"]').fill('Hospital@123');
    await page.getByRole('button', { name: /Sign In|Login/i }).click();
    await expect(page).toHaveURL(/\/hospital/, { timeout: 15000 });

    // Navigate to Beds & Resources and verify instant -/+ live update + Undo works
    await page.goto('/hospital/resources');
    await expect(page.getByText(/Beds, Ventilators & Oxygen/i)).toBeVisible({ timeout: 10000 });
    const undoBtn = page.getByRole('button', { name: 'Undo' });
    await expect(undoBtn).toBeVisible();
    const minusBtn = page.locator('button:has(svg.lucide-minus)').first();
    await minusBtn.click();
    await expect(undoBtn).toBeEnabled({ timeout: 10000 });
    await undoBtn.click();
  });
});
