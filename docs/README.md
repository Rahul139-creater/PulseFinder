# PulseFinder — Implemented Features & Architecture Guide

This document summarizes everything implemented in PulseFinder across authentication, Google OAuth, UI/UX & routing, live hospital data ingestion, zero-touch geo auto-discovery, HMS real-time webhooks, and the Super Admin control room.

---

## 1. Server Lifecycle & Environment Reliability
- **Graceful Shutdown & Port Conflict Handling** (`backend/src/server.js`):
  - Handles `EADDRINUSE` with a clear diagnostic message instead of crashing with an unhandled `'error'` event.
  - Registers `SIGINT` and `SIGTERM` handlers to cleanly close `io` (Socket.IO) and the HTTP server.
- **Nodemon `.env` Watching** (`backend/package.json`):
  - Configured `nodemonConfig.watch` (`["src/", "../.env"]`) so edits to the root `.env` automatically reload backend environment variables.

---

## 2. Full Authentication System & Google OAuth 2.0 (Arctic PKCE)

### Backend Auth (`backend/src/services/authService.js`, `backend/src/controllers/authController.js`, `backend/src/routes/authRoutes.js`)
- **Email/Password Registration & OTP Verification:**
  - `POST /api/auth/register` (and `/api/public/register` alias): Creates `PUBLIC_USER`, hashes password with `bcryptjs`, sends 6-digit OTP via SMTP (or saves to `MockMessage` for `/dev-inbox` in dev mode). Supports re-registering unverified accounts cleanly.
  - `POST /api/auth/verify-otp` (and `/api/public/verify-otp` alias): Verifies OTP, activates `emailVerified` & `isVerified`, and issues `pf_token` (`httpOnly` JWT cookie) + `pf_csrf` cookie immediately.
  - `POST /api/auth/resend-otp`: Issues a fresh 6-digit OTP for unverified accounts.
- **Session Login, Profile & Password Management:**
  - `POST /api/auth/login`: Rate-limited login; safely rejects Google-only accounts lacking a password hash, auto-generates a new OTP and returns `403` (`EMAIL_NOT_VERIFIED`) if a `PUBLIC_USER` has not verified their email yet, and returns sanitized user info (`sanitizeUser`).
  - `POST /api/auth/logout` & `GET /api/auth/me`: Clears/returns session with `hasPassword` and `googleLinked` flags.
  - `PUT /api/auth/profile`: Allows authenticated users to update `name` and `phone`.
  - `POST /api/auth/change-password`: Changes password when `password_hash` exists, or allows Google-only users to set an initial password.
- **Google Sign-In with `arctic` (OAuth 2.0 + PKCE):**
  - `GET /api/auth/providers`: Returns `{ googleEnabled: boolean }` based on `.env` configuration.
  - `GET /api/auth/google`: Generates `state` and `codeVerifier` via `arctic`, stores them in short-lived `httpOnly` cookies (`pf_oauth_state`, `pf_oauth_verifier`), and redirects to Google OAuth consent screen.
  - `GET /api/auth/google/callback`: Validates OAuth `state`, exchanges `code` + `codeVerifier` via `google.validateAuthorizationCode(...)`, decodes `tokens.idToken()` via `decodeIdToken` (with OIDC `userinfo` fallback), links/creates `PUBLIC_USER` (`findOrCreateGoogleUser`), issues auth cookies (`issueAuthSession`), and redirects to `/auth/callback?provider=google`.
  - Also maintains compatibility for `GET /api/public/google-auth-url` and `POST /api/public/google-login` in `backend/src/controllers/publicController.js`.

### Frontend Auth & Routing (`frontend/src/`)
- **State Management:** `frontend/src/services/authApi.js` and `frontend/src/context/AuthContext.jsx` (`AuthProvider`, `useAuth`, `getHomeRouteForRole`).
- **Route Guards (`frontend/src/App.jsx`):**
  - `GuestRoute` (`frontend/src/components/GuestRoute.jsx`): Redirects already signed-in users away from `/login`, `/register`, and `/verify-otp` to their role home (`/super`, `/hospital`, or `/account`).
  - `ProtectedRoute` (`frontend/src/components/ProtectedRoute.jsx`): Protects `/account`, `/hospital/*`, and `/super/*`, redirecting unauthorized roles to `getHomeRouteForRole(user.role)`.
  - Nested layout shells (`PublicShell`, `HospitalShell`, `HospitalAdminOnly`, `SuperShell`) and `NotFoundPage` (`*`).
- **Auth & User Pages:**
  - `LoginPage.jsx`, `RegisterPage.jsx`, `VerifyOtpPage.jsx`: Compact **50:50 split-viewport** layout (`AuthSplitLayout.jsx`) with animated ECG/hospital telemetry illustration on the left and zero-scrollbar forms on the right.
  - `GoogleButton.jsx`: Reusable Google Sign-In button with official Google icon.
  - `AuthCallbackPage.jsx`: React `<StrictMode>`-safe callback handler at `/auth/callback` and `/auth/google/callback`.
  - `AccountPage.jsx`: Protected `/account` dashboard for profile editing, setting/changing password, quick emergency tools, and bed request tracking.
  - `Navbar.jsx` & `DevInboxPage.jsx`: Dynamic Sign In / Register / Account / Logout actions in Navbar; fixed `/public/dev-inbox` API path.

---

## 3. UI/UX & Landing Page Redesign
- **Medical Blue & White Theme (`frontend/src/index.css`):** Added `.bg-medical-grid`, `.bg-medical-grid-dark`, and `.animate-ecg` ECG pulse animation.
- **Hero & Home Page (`frontend/src/components/ThreeJsHero.jsx`, `frontend/src/pages/HomePage.jsx`):**
  - Replaced static 3D boxes with an interactive **Live Medical Emergency Command Visual** (pulsing sonar radar rings, animated ECG heartbeat monitor, live resource capacity bars, and floating telemetry cards).
  - Wired `Start Emergency SOS` button directly to `/sos`.
  - Upgraded Stats Row, SOS Banner, unified Quick Search pill with live autocomplete, Quick Finder tiles, Emergency Type grid, and Blue-Gradient Trust Banner with Framer Motion scroll/hover animations.
- **Bug Fix (`frontend/src/components/HospitalCard.jsx`):** Added missing `Navigation` icon import from `lucide-react` (preventing global `window.Navigation` `TypeError: Illegal constructor`).

---

## 4. Scalable Live Hospital Data Sync, Zero-Touch Auto-Discovery & HMS Webhooks

### Data Models (`backend/src/models/`)
- `Hospital.js`: Added `external_source`, `external_id`, `last_synced_at`, and a partial unique compound index on `(external_source, external_id)`.
- `HospitalIntegration.js`: Stores per-hospital SHA-256 hashed HMS API keys (`pf_hms_...`), `key_prefix`, `enabled`, `last_push_at`, and `push_count`.
- `SyncJobRun.js`: Tracks directory sync job runs (`source`, `city_name`, `state`, `trigger: 'cron' | 'manual' | 'cli' | 'auto_geo'`, `status`, `fetched_count`, `inserted_count`, `updated_count`, `duration_ms`) and enforces an active-run lock.

### Services, Cron Jobs & CLI (`backend/src/`)
- **Hospital Directory Sync (`backend/src/services/hospitalSyncService.js`):**
  - `fetchOsmHospitalsForCity`: Queries OpenStreetMap Overpass API (with mirror fallback + Nominatim geocoding) and normalizes coordinates `[lng, lat]`, inferred hospital type (`government`, `private`, `trust`), address, pincode, phone, and 24×7 status.
  - `syncCityHospitals` & `syncAllActiveCities`: Performs idempotent `Hospital.bulkWrite` upserts (preserving existing admin-controlled `status`, `trust_score`, and live resource/blood counts) and initializes default timings, emergency department, and resource rows for newly inserted hospitals.
  - `checkStaleHospitalResources`: Aggregates `Resource.updated_at` to detect stale hospitals and queue throttled reminders.
- **Zero-Touch Geo Auto-Discovery & Dynamic Pincode Geocoding (`hospitalSyncService.js`, `hospitalQueryService.js`):**
  - `geocodeIndianPincode`: Resolves any 6-digit Indian pincode via Nominatim with an in-memory cache.
  - `ensureNearbyHospitalsDiscovered`: Automatically triggers when `/api/hospitals/nearby` or `/api/sos` finds `< 3` approved hospitals within 25 km of any Indian `(lat, lng)` or pincode, with a `~11 km` geo-tile (`getGeoTileKey`) 24-hour cooldown and in-flight deduplication.
  - `bootstrapMajorIndianCities`: Progressively seeds `INDIA_MAJOR_CITIES` in the background.
- **Scheduled Jobs (`backend/src/jobs/cronJobs.js`):**
  - `* * * * *`: Expires overdue bed hold requests (`expireOverdueRequests`).
  - `HOSPITAL_SYNC_CRON` (default `0 3 * * *`): Syncs all active cities daily.
  - `0 */6 * * *` (plus 15s post-start warm-up): Gradually bootstraps missing major Indian cities.
  - `STALE_CHECK_CRON` (default `0 */2 * * *`): Checks stale hospital resources (`STALE_HOURS_THRESHOLD`, default `6` hours).
- **CLI Import Command (`backend/src/seed/syncHospitals.js`, `backend/package.json`):**
  - `npm run sync:hospitals -- <CityName> <StateName>` or `npm run sync:hospitals -- --all`.
- **HMS Real-Time Push Webhook (`backend/src/services/integrationService.js`, `integrationController.js`, `integrationRoutes.js`):**
  - `POST /api/integrations/hospital-sync`: Authenticated via `x-api-key` (`pf_hms_...`), atomically updates `Resource` and `BloodStock` via `bulkWrite`, and broadcasts real-time `resource:updated` / `blood:updated` events over Socket.IO.
  - Hospital Portal endpoints (`GET /api/hospital/integration`, `POST /api/hospital/integration/key`, `PATCH /api/hospital/integration/toggle`) surfaced in `HospitalProfilePage.jsx`.

---

## 5. Production-Ready Super Admin Control Room
- **Backend (`backend/src/controllers/superController.js`, `superRoutes.js`):**
  - `GET /api/super/health`: Returns KPIs, Recharts analytics (`resourceSummary`, 7-day `requestsByDay`, `hospitalsByType`), `staleHospitalsList`, and `latestSyncRun`.
  - `POST /api/super/hospitals/:id/remind`: Queues an update reminder for stale hospitals.
  - `PATCH /api/super/cities/:id/toggle` + duplicate-safe `POST /api/super/cities`.
  - Search/filter query support on `GET /api/super/users` and `GET /api/super/audit-logs`, plus system configuration defaults in `GET /api/super/settings`.
  - `GET /api/super/sync/status` and `POST /api/super/sync/run`.
- **Frontend (`frontend/src/pages/super/`, `SuperLayout.jsx`):**
  - `SuperLayout.jsx`: Blue-slate gradient sidebar.
  - `SuperOverviewPage.jsx`: KPI cards, Recharts bed capacity `BarChart` & 7-day requests `AreaChart`, Pending Approvals, and Stale Hospitals list with one-click **Send Reminder**.
  - `SuperHospitalsPage.jsx`: **"+ Add Hospital"** modal, OpenStreetMap Auto-Sync bar, and toggleable **Sync History** table.
  - `SuperUsersPage.jsx`: User search/role filter, **Cities Registry** with **+ Add City** form and active/inactive toggles.
  - `SuperReportsPage.jsx`, `SuperAuditPage.jsx`, and `SuperSettingsPage.jsx`: Status/action filters and **Platform Configuration** controls (Auto-Sync toggle, Stale Threshold hours, Bed Hold expiry timers).

---

## 6. Environment Variables (`.env`)
```env
PORT=5000
NODE_ENV=development
CLIENT_URL=http://localhost:5173
MONGODB_URI=your_mongodb_connection_string

# Google OAuth (Arctic PKCE)
GOOGLE_CLIENT_ID=your_google_client_id
GOOGLE_CLIENT_SECRET=your_google_client_secret
GOOGLE_CALLBACK_URL=http://localhost:5000/api/auth/google/callback

# Optional Live Sync & Cron Overrides
ENABLE_AUTO_HOSPITAL_SYNC=true
HOSPITAL_SYNC_CRON=0 3 * * *
STALE_CHECK_CRON=0 */2 * * *
STALE_HOURS_THRESHOLD=6
```
In Google Cloud Console, set:
- **Authorised JavaScript origins:** `http://localhost:5173` and `http://localhost:5000`
- **Authorised redirect URI:** `http://localhost:5000/api/auth/google/callback`

---

## 7. Verification
- **Backend Unit Tests:** `npx --prefix backend vitest run backend/tests/live_sync.test.js backend/tests/auth_google.test.js` — **16/16 tests passed** (9 tests in `live_sync.test.js`, 7 tests in `auth_google.test.js`).
- **Frontend Production Build:** `npm run build --prefix frontend` — passes cleanly (`vite v6.4.6`).
- **Live End-to-End Checks:**
  - `GET /api/health` -> `{"ok":true,"service":"pulsefinder-api","db":"connected",...}`
  - `GET /api/auth/providers` -> `{"googleEnabled":true}`
  - `GET /api/auth/google` -> `302` redirect to `https://accounts.google.com/o/oauth2/v2/auth?...`
  - `GET /api/hospitals/nearby?pincode=302001&radius=10` -> dynamically geocoded Jaipur and auto-discovered **50** real hospitals into MongoDB.
