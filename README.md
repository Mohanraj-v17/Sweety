# Sweety – Blood Glucose Tracker

A production-quality healthcare SaaS web application for diabetes patients to record up to four daily blood glucose readings and monitor daily, month-to-date, and monthly health analytics.

---

## Tech Stack

- **Frontend:** React.js (Vite), Tailwind CSS, React Router DOM, Axios, Recharts, Lucide React, React Hot Toast
- **Backend:** Node.js, Express.js, Prisma ORM, PostgreSQL, JWT Authentication, bcrypt, dotenv
- **Testing:** Vitest & Supertest

---

## Project Structure

```text
Sweety/
├── .env.example
├── README.md
├── client/
│   ├── .env.example
│   ├── index.html
│   ├── package.json
│   ├── tailwind.config.js
│   ├── vite.config.js
│   └── src/
│       ├── components/       # Reusable UI cards, charts, modals, skeletons, badges
│       ├── context/          # AuthContext for JWT session & user state
│       ├── hooks/            # useAuth hook
│       ├── layouts/          # Responsive DashboardLayout (sidebar + navbar)
│       ├── pages/            # Login, Register, Overview, Blood Glucose, Reports, Settings
│       ├── services/         # Axios API clients
│       └── utils/            # Slot metadata, glucose status helpers, date helpers
└── server/
    ├── .env.example
    ├── app.js                # Express app configuration
    ├── server.js             # HTTP server bootstrap
    ├── package.json
    ├── controllers/          # Request/response handlers
    ├── middleware/           # JWT auth & centralized error handler
    ├── prisma/
    │   ├── schema.prisma     # PostgreSQL models & (userId, date, slot) unique constraint
    │   └── seed.js           # Demo patient & historical readings seed script
    ├── routes/               # Auth, Readings, and Reports route definitions
    ├── services/             # Business logic & transactional concurrency guards
    ├── tests/                # Vitest + Supertest API test suite
    ├── utils/                # Prisma client, AppError, date & formatting utilities
    └── validators/           # Request validation middleware
```

---

## Core Features & Business Rules

1. **Authentication & Security**
   - Registration (`POST /api/auth/register`), Login (`POST /api/auth/login`), Profile (`GET /api/auth/me`, `PUT /api/auth/me`), Password Change (`PUT /api/auth/password`)
   - Passwords hashed with `bcrypt`, protected routes via JWT Bearer tokens
   - Per-user data isolation enforced on every reading & report operation

2. **Blood Glucose Readings**
   - Four daily slots: `MORNING_FASTING`, `AFTER_BREAKFAST`, `AFTER_LUNCH`, `AFTER_DINNER`
   - Validation: whole integer required (`40`–`600` mg/dL), no future dates
   - Concurrency-safe enforcement of **1 reading per slot per day** and **maximum 4 readings per day** via Prisma transactions and PostgreSQL `@@unique([userId, date, slot])` constraint

3. **Reports & Analytics**
   - **Daily Report** (`GET /api/reports/daily?date=YYYY-MM-DD`): highest, lowest, 1-decimal average, total, and slot breakdown
   - **Month-to-Date Report** (`GET /api/reports/month-to-date?date=YYYY-MM-DD`): 1st of selected month through selected date + interactive daily average trend chart
   - **Previous Monthly Report** (`GET /api/reports/monthly?date=YYYY-MM-DD`): entire previous calendar month + interactive daily average bar chart

---

## Setup & Installation

### 1. Prerequisites
- Node.js `v18+` (tested with `v25.2.1`)
- PostgreSQL `14+` running locally

### 2. Configure Environment Variables

Create `server/.env` from `server/.env.example`:
```bash
cp server/.env.example server/.env
```
Update `DATABASE_URL` in `server/.env` with your PostgreSQL credentials and database name (e.g. `sweety_db`), plus a strong `JWT_SECRET`.

Create `client/.env` from `client/.env.example`:
```bash
cp client/.env.example client/.env
```

### 3. Install Dependencies & Setup Database

**Backend:**
```bash
cd server
npm install
npx prisma generate
npx prisma db push
npm run prisma:seed
```

**Frontend:**
```bash
cd client
npm install
```

### 4. Run the Application

**Option A — Run both Backend & Frontend together (Recommended):**
From the root `Sweety/` directory:
```bash
npm install
npm run dev
```
This uses `concurrently` to start both the Express API (`http://localhost:5000`) and the Vite React client (`http://localhost:5173`).

**Option B — Run separately:**
Start the backend API server (from `server/`):
```bash
npm run dev
```
Server runs on `http://localhost:5000`.

Start the frontend development server (from `client/`):
```bash
npm run dev
```
App runs on `http://localhost:5173`.

---

## Demo User Credentials

After running `npm run prisma:seed`, you can sign in immediately with:
- **Email:** `demo@sweety.health`
- **Password:** `Password123!`

You can also click **Auto-fill** on the Login page to populate these credentials.

---

## Running Tests

Run the backend API test suite (Vitest + Supertest):
```bash
cd server
npm test
```

Run the frontend component test suite (Vitest + React Testing Library):
```bash
cd client
npm test
```

Build the frontend for production:
```bash
cd client
npm run build
```

---

## Docker Setup (Optional)

Run PostgreSQL, Backend API, and Frontend together using Docker Compose:
```bash
docker compose up --build
```
- Frontend: `http://localhost:5173`
- Backend API: `http://localhost:5000`
- PostgreSQL: `localhost:5432`

---

## API Reference

| Method | Endpoint | Auth | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/health` | Public | API health check |
| `POST` | `/api/auth/register` | Public | Register a new patient account |
| `POST` | `/api/auth/login` | Public | Authenticate & receive JWT |
| `GET` | `/api/auth/me` | Bearer | Get current user profile |
| `PUT` | `/api/auth/me` | Bearer | Update user name and email |
| `PUT` | `/api/auth/password` | Bearer | Change account password |
| `POST` | `/api/readings` | Bearer | Create a glucose reading (`40`–`600`, max 4/day) |
| `GET` | `/api/readings` | Bearer | List readings (filters: `date`, `startDate`, `endDate`, `slot`, `page`, `limit`) |
| `GET` | `/api/readings/:id` | Bearer | Get a single reading owned by the user |
| `PUT` | `/api/readings/:id` | Bearer | Update an existing reading |
| `DELETE` | `/api/readings/:id` | Bearer | Delete a reading |
| `GET` | `/api/reports/daily?date=YYYY-MM-DD` | Bearer | Daily stats + slot breakdown |
| `GET` | `/api/reports/month-to-date?date=YYYY-MM-DD` | Bearer | Month-to-date stats + daily averages |
| `GET` | `/api/reports/monthly?date=YYYY-MM-DD` | Bearer | Previous calendar month stats + daily averages |

---

## Notes (Assumptions & Future Improvements)

### Assumptions
- **Calendar Date Storage (`@db.Date`):** Glucose reading dates are stored as pure PostgreSQL `DATE` values (`YYYY-MM-DD`) rather than timestamp instants so timezone offsets never shift a patient's evening reading into the next or previous day.
- **No Future Dates:** Readings are validated against the current local calendar date (`YYYY-MM-DD`).
- **Clinical Reference Ranges:** Status pills use standard general diabetes guidance (`70–100 mg/dL` for Morning Fasting and `< 140 mg/dL` post-meal) as visual indicators, not medical diagnoses.
- **Concurrency Safety:** Enforcing a 4-value `TimeSlot` enum alongside `@@unique([userId, date, slot])` in PostgreSQL plus a Prisma `$transaction` ensures at most 4 readings per user per day even under concurrent requests.

### What I Would Improve With More Time
- **Doctor / Caregiver View:** Role-based access (`PATIENT` / `DOCTOR`) so patients can securely share read-only trend reports with their clinician.
- **Scheduled Reminders & Redis Caching:** Background reminder notifications via BullMQ for incomplete daily slots and Redis caching for monthly analytics reports invalidated on mutations.
- **End-to-End Browser Suite:** Full Playwright E2E regression tests covering auth, modal CRUD, and responsive mobile layouts.
- **Custom Target Thresholds:** Allow patients to personalize their fasting/post-meal target ranges in Settings.
