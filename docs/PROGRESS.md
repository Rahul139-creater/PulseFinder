# PulseFinder — Build Progress

## Completed Work
- **Phase 1:** Setup, 18+ Mongoose models, `2dsphere` indexes, Delhi seed script.
- **Phase 2:** Public search (`$geoNear`), Leaflet map, Hospital detail, One-Tap SOS, Blood search, Hindi/English i18n.
- **Phase 3:** Auth (`httpOnly` JWT + CSRF), Hospital Admin/Staff portal, Super Admin Control Room, Live Socket.IO `resource:updated`.
- **Phase 4:** Email OTP (`nodemailer`), Atomic Bed Hold (5m accept / 30m hold / cron expiry), Pre-Arrival ETA, Referrals, Wrong-info Reports (`-10` trust score).
- **Phase 5:** Blood Broadcast (masked phone until donor accepts, live sound alert, Cancel + 24h silent archive, Share Location with Donor), Consent Donor Registry (`/donate`), Recharts Analytics + City Capacity Map, Installable PWA + offline last-search cache.
- **Phase 6:** Simulated Ambulance Tracking (`/ambulance/:id`), Voice Search (Web Speech API), City Disaster Mode (`/disaster` + Super Admin toggle), Embeddable Widget (`/embed/:slug`), and updated `README.md`.

## Pending Work
- **Phase 7:** Playwright E2E tests, final screenshots/deploy guide, and `docs/VIVA.md` (Hinglish).
