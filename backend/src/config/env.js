import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
// Load root .env from PulseFinder/.env if present
dotenv.config({ path: path.resolve(__dirname, '../../../.env') });
dotenv.config(); // fallback to backend/.env if present

export const env = {
  port: Number(process.env.PORT) || 5000,
  nodeEnv: process.env.NODE_ENV || 'development',
  clientUrl: process.env.CLIENT_URL || 'http://localhost:5173',
  mongodbUri: process.env.MONGODB_URI || '',
  jwtSecret: process.env.JWT_SECRET || 'dev_jwt_secret_change_me',
  cookieSecret: process.env.COOKIE_SECRET || 'dev_cookie_secret_change_me',
  csrfSecret: process.env.CSRF_SECRET || 'dev_csrf_secret_change_me',
  superAdmin: {
    name: process.env.SUPER_ADMIN_NAME || 'PulseFinder Owner',
    email: process.env.SUPER_ADMIN_EMAIL || 'owner@pulsefinder.demo',
    phone: process.env.SUPER_ADMIN_PHONE || '9999900000',
    password: process.env.SUPER_ADMIN_PASSWORD || 'ChangeMe@123',
  },
  city: {
    name: process.env.CITY_NAME || 'Delhi',
    state: process.env.CITY_STATE || 'Delhi',
    lat: Number(process.env.CITY_LAT) || 28.6139,
    lng: Number(process.env.CITY_LNG) || 77.209,
  },
  mockMessaging: process.env.MOCK_MESSAGING !== 'false',
  smtp: {
    host: process.env.SMTP_HOST || 'smtp.gmail.com',
    port: Number(process.env.SMTP_PORT) || 587,
    user: process.env.SMTP_USER || '',
    pass: process.env.SMTP_PASS || '',
    from: process.env.SMTP_FROM || process.env.SMTP_USER || 'no-reply@pulsefinder.app',
  },
  google: {
    clientId: process.env.GOOGLE_CLIENT_ID || '',
    clientSecret: process.env.GOOGLE_CLIENT_SECRET || '',
    callbackUrl: process.env.GOOGLE_CALLBACK_URL || 'http://localhost:5000/api/auth/google/callback',
  },
  sync: {
    autoSyncEnabled: process.env.ENABLE_AUTO_HOSPITAL_SYNC !== 'false',
    hospitalSyncCron: process.env.HOSPITAL_SYNC_CRON || '0 3 * * *',
    staleCheckCron: process.env.STALE_CHECK_CRON || '0 */2 * * *',
    staleHoursThreshold: Number(process.env.STALE_HOURS_THRESHOLD) || 6,
  },
};
