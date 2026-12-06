# PulseFinder — Emergency Hospital, Bed, Ventilator & Blood Finder

PulseFinder is a full-stack **MERN (JavaScript)** web application built to help patients and families find nearby hospitals, ICU/ventilator/oxygen beds, and blood banks in real time, with role-based portals for **Hospital Admins/Staff** and **Super Admin**.

> **Disclaimer:** Please call before leaving. Bed availability is never guaranteed online.

---

## Tech Stack
- **Frontend:** React 19 (Vite), React Router, Tailwind CSS v4, Axios, React Leaflet (OpenStreetMap), Recharts, `react-i18next` (English & Hindi), `socket.io-client`, `vite-plugin-pwa`
- **Backend:** Node.js, Express.js, MongoDB + Mongoose (`2dsphere` + `$geoNear`), Socket.IO, Zod, `bcryptjs`, `jsonwebtoken`, `nodemailer`, `node-cron`, `helmet`, `express-rate-limit`
- **Testing:** Vitest + Supertest

---

## Implemented Features & Flows (Phases 1–6)

1. **Public Emergency Search, Map & SOS (`/`, `/sos`, `/search`, `/hospital/:slug`)**
   - One-Tap **SOS** returns top 3 nearest suitable approved hospitals with direct `Call` and Google Maps `Directions` (within 3 taps, zero login).
   - Nearby search uses MongoDB `$geoNear` (`2/5/10/25 km` radius), filters by resource (`general`, `icu`, `nicu`, `emergency`, `ventilator`, `oxygen`), emergency type (`accident`, `heart`, `stroke`, `delivery`, `child`, `burn`, `breathing`), hospital type (`government`, `private`, `trust`), schemes (`Ayushman Bharat`, etc.), `openNow`, and `24x7`.
   - **Freshness Badges:** `<30m` Fresh (green), `30m–3h` May have changed (amber), `>3h` Call to confirm (grey).
   - **Voice Search:** Web Speech API microphone button on Home search bar (`en-IN` / `hi-IN`).
   - **Offline PWA:** Installable PWA (`vite-plugin-pwa`) + `localStorage` fallback for last search results.

2. **Atomic Bed Hold & Pre-Arrival Alert (`/hospital/:slug` → `/request/:code`)**
   - Patient verifies email via **OTP** (`nodemailer` SMTP when configured, or dev log fallback), enters ETA (`"I am coming"`), and submits a Bed Hold request (`5 min` hospital response window).
   - Hospital Admin/Staff receives a live **audio beep + countdown** on `/hospital/requests`. Accepting runs an atomic `Resource.findOneAndUpdate({ available: { $gt: 0 } }, { $inc: { available: -1 } })` so **two users can never get the last bed**.
   - Accepted holds reserve 1 unit for `30 min`; `node-cron` automatically expires overdue holds and releases the bed back.

3. **Blood Bank Search, Broadcast & Donor Registry (`/blood`, `/donate`)**
   - Search hospital blood stock by blood group & component.
   - **Blood Broadcast:** Users can broadcast urgent blood requests (`POST /api/blood-requests`). Nearby donors (25 km) receive a live Socket.IO alert + sound beep on `/donate`.
   - **Privacy & Location:** Requester phone stays masked until a donor clicks **I Can Donate (Accept)**; once accepted, both parties see contact info and a **Share My Location with Donor** button.
   - **Cancel & 24h Auto-Archive:** Requesters can cancel anytime; accepted requests are silently archived after 24 hours by backend cron.

4. **Hospital Admin & Staff Portal (`/login`, `/hospital/*`)**
   - Strictly scoped to `req.user.hospital_id` (Hospital A cannot read or edit Hospital B).
   - Overview with `"Data is correct"` 1-click confirm, big `+/-` resource steppers with Undo (broadcasting live via Socket.IO `resource:updated`), Blood stock, Bed Hold requests, Hospital-to-Hospital Referrals, Departments & Doctors on duty, Staff logins, Analytics (Recharts), and Embeddable Widget snippet.

5. **Super Admin Control Room (`/super/*`)**
   - Seeded from `.env` (no public signup).
   - KPIs, Approve / Suspend / Delete hospitals, Manage users & cities, Wrong-info Reports (verifying deducts `10` from `trust_score`), Audit Logs, Announcements, System Settings, Shortage Analytics + City Capacity Map, and **City Disaster Mode**.

6. **Ambulance Simulation & Targeted Disaster Mode**
   - **Simulated Ambulance Tracking (`/ambulance/:id`):** Dispatches an ambulance from SOS and streams simulated GPS coordinates over Socket.IO (`ambulance:location`) on a live Leaflet map.
   - **Targeted Disaster Mode (`/disaster`):** Super Admin enters the disaster pincode in a modal; hospitals and users in that pincode zone see a live capacity board for beds, ICU, ventilators, and oxygen.
   - **Smart Voice Search & Pincode Area Display:** Web Speech API waits ~3.5 seconds after speech finishes; spoken 6-digit pincodes automatically update the location bar with the area name (e.g. `Dwarka (110075)`), while hospital/symptom queries fill the search bar.

---

## Quick Setup
1. Copy `.env.example` to `.env` inside `PulseFinder/` and fill in `MONGODB_URI`, `JWT_SECRET`, and optional `SMTP_USER` / `SMTP_PASS`.
2. Install & seed:
   ```bash
   npm install
   npm install --prefix backend
   npm install --prefix frontend
   npm run seed
   ```
3. Run development servers:
   ```bash
   npm run dev
   ```
4. Run backend tests:
   ```bash
   npm test --prefix backend
   ```
