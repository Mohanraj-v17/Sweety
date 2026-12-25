# Sweety – Blood Glucose Tracker

A clinical-grade full-stack healthcare SaaS application for diabetes patients and their care doctors. Patients record up to four daily blood glucose readings (with optional meal/activity notes), monitor 30-day glycemic insights (Estimated A1C & Time-in-Range), and view Daily, Month-to-Date, and Monthly reports—while assigned doctors monitor patient trends and daily reminder dispatches.

---

## Tech Stack

- **Frontend:** React.js (Vite), Tailwind CSS, React Router DOM, Axios, Recharts, Lucide React, React Hot Toast
- **Backend:** Node.js, Express.js, Prisma ORM, PostgreSQL, Redis (`ioredis`), BullMQ, JWT, bcrypt, dotenv
- **Testing:** Vitest, Supertest, React Testing Library (`happy-dom`), GitHub Actions CI
- **Containers:** Docker Compose (PostgreSQL 16, Redis 7, Node API, Vite Client)

---

## Project Structure

```text
Sweety/
├── .env.example
├── docker-compose.yml
├── render.yaml               # Render one-click backend + PostgreSQL blueprint
├── package.json              # Root scripts using concurrently
├── README.md
├── client/
│   ├── .env.example
│   ├── Dockerfile
│   ├── vercel.json           # Vercel SPA routing rewrites
│   ├── playwright.config.js  # Playwright E2E configuration
│   ├── e2e/                  # End-to-end browser workflows
│   ├── package.json
│   ├── tailwind.config.js
│   ├── vite.config.js
│   ├── vitest.config.js
│   └── src/
│       ├── components/       # Cards, Recharts charts, ReadingModal, ClinicalInsightsCard, DailySlotStrip
│       ├── context/          # AuthContext for JWT session & role-aware user state
│       ├── hooks/            # useAuth hook
│       ├── layouts/          # Role-aware responsive DashboardLayout
│       ├── pages/            # Login, Register, Overview, Readings, Reports, Doctor Portal, Settings
│       ├── services/         # Axios clients (auth, readings, reports, doctor)
│       ├── tests/            # React Testing Library unit/component tests
│       └── utils/            # Slot metadata, glucose status rules, CSV export, date helpers
└── server/
    ├── .env.example
    ├── Dockerfile
    ├── app.js                # Express app configuration
    ├── server.js             # HTTP server + BullMQ queue lifecycle
    ├── package.json
    ├── controllers/          # Auth, Reading, Report, and Doctor controllers
    ├── jobs/                 # BullMQ daily reminder queue & worker (with fallback scanner)
    ├── middleware/           # JWT auth, requireRole RBAC, centralized error handler
    ├── prisma/
    │   ├── schema.prisma     # PostgreSQL models (User, Reading, ReminderLog, DoctorNote)
    │   └── seed.js           # Seeds 1 Doctor + 3 Patients + historical readings & reminder logs
    ├── routes/               # /api/auth, /api/readings, /api/reports, /api/doctor
    ├── services/             # Business logic, transactional concurrency guards, insights engine
    ├── tests/                # Vitest + Supertest API test suite
    ├── utils/                # Prisma client, Redis/memory cache, AppError, date & formatting helpers
    └── validators/           # Request validation middleware
```

---

## Implemented Features & Bonus Tasks

### Core Requirements
- **Authentication & Role Isolation:** Register (`PATIENT` or `DOCTOR`), Login, JWT Bearer authentication, `bcrypt` password hashing, and strict per-user reading isolation (`403` on unauthorized access).
- **Readings CRUD & Strict Validation:**
  - Four daily slots: `MORNING_FASTING`, `AFTER_BREAKFAST`, `AFTER_LUNCH`, `AFTER_DINNER`, plus optional meal/activity context notes (`note`).
  - Enforces whole integers `40`–`600 mg/dL`, no future dates, 1 reading per slot per day (with slot-specific errors), and max 4 readings per day via Prisma transactions + PostgreSQL `@@unique([userId, date, slot])`.
- **Daily, Month-to-Date, & Previous Monthly Reports:**
  - Highest, lowest, 1-decimal average, total count, Time-in-Range `%`, downloadable **Clinical PDF Report** (`jsPDF`), CSV export, print view, and empty states.

### Completed Bonus Tasks
1. **Pagination:** `GET /api/readings?page=1&limit=20` with `{ page, limit, total, totalPages }` metadata and UI pagination controls.
2. **Interactive Recharts Line & Bar Visualizations:** Multi-series Fasting vs. Post-Meal `LineChart` with shaded 70–140 mg/dL target zone (`ReferenceArea`), plus slot `BarChart`.
3. **Redis Report Caching (`ioredis`):** Report endpoints cache responses (`X-Cache: HIT | MISS`), automatically invalidated whenever a patient creates, updates, or deletes a reading (with graceful in-memory fallback when Redis is not running locally).
4. **BullMQ Daily Reminder Worker:** Scans patients with `< 4` readings on the target date, records `ReminderLog` entries, schedules a daily 20:00 job when Redis is connected, and supports manual runs from the Doctor Portal (`POST /api/doctor/reminders/run`).
5. **Doctor Role & Care Portal (`/doctor`):** Doctors view assigned patients' cohort metrics, 30-day glycemic insights (Estimated A1C & Time-in-Range), Daily/MTD/Monthly reports, downloadable patient Clinical PDF summaries, BullMQ reminder logs, send **Care Recommendations** (`DoctorNote`), and customize patient fasting/post-meal target ranges (`403` if accessing unassigned patients).
6. **AI Smart Logger, Voice Q&A, Note Correlations & Conversational Memory (`/api/ai/*`):**
   - Plain-English reading parser (`"135 after lunch walked 15 mins"`).
   - **Note-Correlation Analytics:** Statistically compares readings tagged with activity (`walk`, `exercise`), fiber/protein, or refined-carb notes against baseline logs.
   - **Voice-Enabled Conversational Q&A:** Speak or type questions inside **Ask Data** with multi-turn memory (`history`) grounded in 30-day PostgreSQL metrics.
7. **Swagger / OpenAPI Docs (`/api/docs`), Bulk CSV Import & Shortcuts:**
   - Interactive OpenAPI 3.0 documentation at `/api/docs` & `/api/openapi.json`.
   - `POST /api/readings/import` for batch glucometer/Sweety CSV imports (automatically deduplicated per day/slot), plus keyboard shortcut **`N`** to quick-add readings.
8. **Docker Compose, Cloud Blueprints & E2E CI Pipeline:** Single-command orchestration (`docker-compose.yml`), Render/Vercel deploy configs (`render.yaml`, `client/vercel.json`), Vitest + Supertest API tests, RTL frontend tests, and **Playwright E2E** tests in `.github/workflows/ci.yml`.

---

## Setup & Installation

### 1. Prerequisites
- Node.js `v18+` (tested with `v25.2.1`)
- PostgreSQL `14+` running locally (or Docker Desktop)
- Optional: Redis `7+` (if omitted locally, the server automatically uses its built-in in-memory cache and fallback reminder runner)

### 2. Configure Environment Variables

Create `server/.env` from `server/.env.example`:
```bash
cp server/.env.example server/.env
```
Update `DATABASE_URL` in `server/.env` with your PostgreSQL credentials (URL-encode special characters like `@` as `%40` in passwords) and set a strong `JWT_SECRET`. Comment out `REDIS_URL` if running locally without Redis.

Create `client/.env` from `client/.env.example`:
```bash
cp client/.env.example client/.env
```

### 3. Install Dependencies & Setup Database

From the root `Sweety/` folder:
```bash
npm run install:all
cd server
npx prisma generate
npx prisma db push
npm run prisma:seed
```

### 4. Run the Application

**Option A — Run Backend & Frontend together (Recommended):**
From the root `Sweety/` directory:
```bash
npm run dev
```
- Frontend: `http://localhost:5173`
- Backend API: `http://localhost:5000`

**Option B — Run with Docker Compose (PostgreSQL + Redis + Server + Client):**
```bash
docker compose up --build
```

**Option C — Cloud Deployment (Render + Vercel):**
1. Connect this repository to **Render** (`New -> Blueprint`) — [render.yaml](render.yaml) provisions PostgreSQL, runs Prisma migrations + seed, and starts the Express API (`/api/docs` & `/api/health`).
2. Import `client/` into **Vercel** (uses [client/vercel.json](client/vercel.json) SPA rewrites), set `VITE_API_URL=https://<your-render-service>.onrender.com/api`, and set `CLIENT_URL` on Render to your Vercel domain.

---

## Demo Credentials

After running `npm run prisma:seed`, you can sign in immediately (or click **Patient Demo** / **Doctor Demo** on the Login page):

| Role | Name | Email | Password |
| :--- | :--- | :--- | :--- |
| **Patient** | Maya Lin | `demo@sweety.health` | `Password123!` |
| **Patient** | Rohan Verma | `rohan@sweety.health` | `Password123!` |
| **Patient** | Ananya Iyer | `ananya@sweety.health` | `Password123!` |
| **Doctor** | Dr. Aarav Nair | `doctor@sweety.health` | `Password123!` |

---

## Running Tests

Run all backend and frontend tests from the root `Sweety/` folder:
```bash
npm test
```

Or run individually:
```bash
# Backend API tests (Vitest + Supertest)
cd server && npm test

# Frontend component tests (Vitest + React Testing Library)
cd client && npm test

# Frontend production build
cd client && npm run build

# End-to-End browser tests (when dev server is running)
cd client && npm run test:e2e
```

---

## API Reference

| Method | Endpoint | Auth / Role | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/health` | Public | API & cache backend health check |
| `GET` | `/api/docs` | Public | Interactive Swagger UI API documentation |
| `GET` | `/api/openapi.json` | Public | OpenAPI 3.0 JSON specification |
| `POST` | `/api/auth/register` | Public | Register a `PATIENT` or `DOCTOR` account |
| `POST` | `/api/auth/login` | Public | Authenticate & receive JWT |
| `GET` | `/api/auth/me` | Bearer | Get current user profile |
| `PUT` | `/api/auth/me` | Bearer | Update name, email, or assigned `doctorId` |
| `PUT` | `/api/auth/password` | Bearer | Change account password |
| `GET` | `/api/auth/doctors` | Bearer | List available doctors for patient assignment |
| `GET` | `/api/auth/care-notes` | Bearer | View recent clinical care notes from assigned doctor |
| `POST` | `/api/ai/parse-reading` | Bearer | Parse plain-English reading text into structured `{ value, slot, date, note }` |
| `POST` | `/api/ai/ask` | Bearer | Ask grounded clinical questions about 30-day glucose data |
| `POST` | `/api/readings` | Bearer | Create a reading (`40`–`600`, max 4/day, optional `note`) |
| `POST` | `/api/readings/import` | Bearer | Bulk CSV/batch reading import with per-slot deduplication |
| `GET` | `/api/readings` | Bearer | List readings (`date`, `startDate`, `endDate`, `slot`, `page`, `limit`) |
| `GET` | `/api/readings/:id` | Bearer | Get a single reading owned by the user |
| `PUT` | `/api/readings/:id` | Bearer | Update an existing reading & invalidate cached reports |
| `DELETE` | `/api/readings/:id` | Bearer | Delete a reading & invalidate cached reports |
| `GET` | `/api/reports/daily?date=YYYY-MM-DD` | Bearer | Cached daily stats + slot breakdown |
| `GET` | `/api/reports/month-to-date?date=YYYY-MM-DD` | Bearer | Cached month-to-date stats + daily averages |
| `GET` | `/api/reports/monthly?date=YYYY-MM-DD` | Bearer | Cached previous calendar month stats + daily averages |
| `GET` | `/api/reports/insights?date=YYYY-MM-DD` | Bearer | 30-day Estimated A1C, Time-in-Range %, and clinical highlights |
| `GET` | `/api/doctor/patients` | `DOCTOR` | List assigned patients with 30-day insights & today's count |
| `GET` | `/api/doctor/patients/:patientId/reports` | `DOCTOR` | View assigned patient's daily, MTD, monthly reports & insights |
| `POST` | `/api/doctor/patients/:patientId/notes` | `DOCTOR` | Send a clinical care recommendation to an assigned patient |
| `PUT` | `/api/doctor/patients/:patientId/targets` | `DOCTOR` | Customize fasting/post-meal target thresholds for an assigned patient |
| `GET` | `/api/doctor/reminders` | `DOCTOR` | View BullMQ daily reminder logs for assigned patients |
| `POST` | `/api/doctor/reminders/run` | `DOCTOR` | Trigger daily reminder scan for patients with `< 4` readings |

---

## Screenshots & Demo Video

- **Screen Recording (2–3 mins):** `_Add your Loom / Google Drive link before submission_`
- **Screenshots:** `_Add Overview, AI Assistant, Reports (PDF/CSV), and Doctor Portal screenshots_`

---

## Notes (Assumptions & Future Improvements)

### Assumptions
- **Calendar Date Storage (`@db.Date`):** Reading dates are stored as pure PostgreSQL `DATE` values (`YYYY-MM-DD`) rather than UTC timestamps so timezone differences never shift late-night readings into the wrong calendar day.
- **No Future Dates:** Dates are validated against the current local calendar date (`YYYY-MM-DD`).
- **Clinical Guidance Thresholds:** Range badges (`70–100 mg/dL` fasting, `< 140 mg/dL` post-meal) and the ADAG Estimated A1C formula `(avg + 46.7) / 28.7` are informational wellness indicators, not medical diagnoses.
- **Graceful Local Redis Fallback:** Redis caching (`ioredis`) and BullMQ reminders run automatically when `REDIS_URL` is active (such as via `docker compose up`), and fall back cleanly to an in-memory TTL store and direct scheduler scan when running locally without Redis.

### What I Would Improve With More Time
- **End-to-End Playwright Suite:** Automated browser regression tests covering patient login, doctor triage flows, and mobile viewport snapshots.
- **Real Email/Push Delivery:** Connect the BullMQ reminder worker to Resend/SendGrid or Web Push notifications rather than database `ReminderLog` audit records alone.
- **CGM / Glucometer Sync:** Import Apple Health, Libre, or Dexcom CSV/webhooks directly into patient reading timelines.
