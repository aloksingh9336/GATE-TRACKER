# GATE CSE 2027 Tracker

A complete, full-stack personal preparation system for GATE CSE 2027. Every number on the dashboard is computed from records stored in MongoDB for your account — nothing is hardcoded.

## Features

- **JWT authentication** — register, login, persistent sessions, password change.
- **Dashboard** — total/today study hours, completed topics, PYQs solved, average mock score, streak, syllabus %, exam countdown, goals, reminders and a daily summary.
- **Daily Tracker** — 7 default tasks plus custom tasks (add/edit/delete), auto-saved checkboxes, completion %, rest days, historical per-day records, date selector.
- **Study Logs** — multiple sessions per day, auto-calculated duration, question accuracy, notes, filters, daily totals and subject-wise time.
- **Syllabus Tracker** — all 12 GATE CSE subjects with a seeded topic/subtopic catalog, status, understanding level, 6 checkpoints, personal notes, partial/unique validation, subject & overall progress.
- **PYQ Tracker** — year, question, marks, difficulty, status, mistake category, solution notes, filters, accuracy stats, subject accuracy and year distribution.
- **Mock Tests** — full CRUD, score/accuracy trends, best/average/latest score, improvement, strong/weak subjects and mistake notes.
- **Error Notebook** — mistake types, correct explanations, revision status, search and filters.
- **Revision Planner** — automatic revisions 1/3/7 days after topic completion, manual rescheduling, today/overdue/upcoming/completed groups, dashboard reminders.
- **Calendar** — study days, missed days, mock days, revision deadlines, checklist completion; click a day to open its full record.
- **Analytics** — 8 interactive charts with 7/30/90-day and custom range filters.
- **Goals** — daily/weekly hour and question targets, weekly PYQ target, per-subject deadlines.
- **Data management** — full JSON backup, CSV export for every collection, daily/weekly reports, backup restore with merge or replace mode and duplicate prevention.
- **UI** — light/dark theme, sidebar navigation, responsive layout (desktop/tablet/mobile), Recharts charts, Lucide icons, smooth transitions.

## Tech stack

| Layer | Technology |
| --- | --- |
| Frontend | React 18, Vite, Tailwind CSS, Lucide React, Recharts, Day.js, React Router, Axios |
| Backend | Node.js, Express.js, Mongoose |
| Database | MongoDB (local or Atlas) |
| Auth | JWT (bcrypt password hashing) |
| Tests | Node test runner, Supertest, MongoDB Memory Server |

## Project structure

```
.
├── backend/
│   ├── src/
│   │   ├── app.js               # Express app and API routes
│   │   ├── server.js            # Entry point
│   │   ├── config/db.js
│   │   ├── middleware/          # JWT auth + error handling
│   │   ├── models/              # Mongoose schemas
│   │   ├── routes/              # Auth, dashboard, days, logs, syllabus, pyqs,
│   │   │                        # mocks, errors, revisions, calendar, analytics, data
│   │   └── utils/               # Validation, syllabus seed, streak logic
│   └── tests/integration.test.js
├── frontend/
│   └── src/
│       ├── api/                 # Axios client + data hook
│       ├── components/          # Layout, ui kit
│       ├── context/             # Auth + toast providers
│       ├── pages/               # All 11 screens + login
│       └── utils/
├── .env.example
└── README.md
```

## Setup

### Prerequisites

- Node.js 18+ (20+ recommended) and npm
- MongoDB 6+ running locally, or a MongoDB Atlas connection string

### 1. Install

```bash
npm run setup
```

This installs root, backend and frontend dependencies.

### 2. Configure environment

```bash
copy .env.example .env
```

Edit `.env`:

```env
MONGODB_URI=mongodb://127.0.0.1:27017/gate-tracker-2027
JWT_SECRET=a-long-random-secret-of-your-choice
CLIENT_URL=http://localhost:5173
PORT=5000
```

The backend loads `.env` from `backend/` and the repository root; either location works. The frontend reads `VITE_API_URL` from `frontend/.env`; leave it unset in development to use Vite's `/api` proxy to `http://localhost:5000`.

> `.env` files (including `.env.local`, `backend/.env`, `frontend/.env`) are gitignored and are never committed. Only `.env.example` is tracked, and it contains no secrets.

> The default exam date is **14 Feb 2027**. Confirm the official GATE 2027 CSE date and change it in **Settings → Profile & exam** when the date is announced.

### 3. Run

```bash
npm run dev
```

- Frontend: <http://localhost:5173>
- Backend: <http://localhost:5000/api/health>

Register a new account. The complete GATE CSE syllabus (12 subjects, 317 topic/subtopic rows) is seeded automatically with "Not Started" status, so all progress starts at a real 0%.

For production:

```bash
npm run build     # produces frontend/dist
npm start         # serves the API (serve dist with your static host / reverse proxy)
```

## Live deployment

Production: **https://tracker-teal-ten-27.vercel.app**

## Install it on your desktop

The site is a PWA, so you can open it in its own window like a native app:

- **Chrome / Edge:** open the site, then click the **Install app** icon in the address bar (or menu → **Cast, save and share → Install page as app**).
- **Windows shortcut without installing:** create a desktop shortcut to
  `msedge.exe --app=https://tracker-teal-ten-27.vercel.app` (or `chrome.exe --app=...`).
- **Android:** browser menu → **Add to Home screen**.
- **iPhone/iPad:** Safari share button → **Add to Home Screen**.

The app shell is cached for offline opening; API data is never cached, so records always come live from the database.

## Deploying to Vercel

The repo includes a serverless wrapper (`api/index.mjs`) and `vercel.json`, so the Express API and React frontend deploy together.

1. Push the repo to GitHub (already done).
2. In Vercel → **Add New → Project**, import `https://github.com/aloksingh9336/GATE-TRACKER.git`.
3. Vercel will detect `vercel.json`; accept the defaults (no extra build settings needed).
4. Add these **Environment Variables** for the Production environment:
   - `MONGODB_URI` — a MongoDB Atlas connection string (local `mongodb://127.0.0.1` will not work from Vercel).
   - `JWT_SECRET` — a long random string.
   - `JWT_EXPIRES_IN` — optional, default `30d`.
   - `CLIENT_URL` — your Vercel domain, e.g. `https://gate-tracker.vercel.app`.
   - Leave `VITE_API_URL` unset so the frontend calls `/api` on the same origin.
5. Deploy. Your live URL is the Vercel project domain.

Notes:
- The API and frontend share one origin, so no CORS configuration is needed in production.
- Register a new account on the deployed site; the GATE CSE syllabus is seeded automatically.
- If you change `JWT_SECRET`, users must sign in again.
- Database connections are cached between warm serverless invocations.

## Testing

```bash
npm --prefix backend test
```

Runs 13 end-to-end API tests against a temporary in-memory MongoDB instance: authentication, validation, all CRUD operations, revision scheduling, computed dashboard/analytics statistics, calendar, export/import/report and data persistence after a fresh login.

## API reference

All endpoints are prefixed with `/api`. Protected routes require `Authorization: Bearer <token>`.

| Method | Endpoint | Purpose |
| --- | --- | --- |
| POST | `/auth/register`, `/auth/login` | Authentication |
| GET /PUT | `/auth/me` | Profile |
| PUT | `/auth/password` | Change password |
| GET | `/dashboard` | All dashboard statistics |
| GET /PUT | `/days/:date`, `/days?from&to` | Daily checklist |
| POST /PUT /DELETE | `/days/:date/tasks[/:id]` | Custom checklist tasks |
| POST | `/days/reset-defaults` | Restore default tasks |
| GET /POST | `/logs`, `/logs/summary` | Study sessions and totals |
| PUT /DELETE | `/logs/:id` | Edit/delete session |
| GET /POST | `/syllabus`, `/syllabus/catalog` | Syllabus and standard catalog |
| PUT /DELETE | `/syllabus/:id` | Edit/delete topic (auto-schedules revisions) |
| GET /PUT /DELETE | `/syllabus/goals[/:subject]` | Subject deadlines |
| GET /POST | `/pyqs` | PYQ records and statistics |
| PUT /DELETE | `/pyqs/:id` | Edit/delete PYQ |
| GET /POST | `/mocks` | Mock tests and statistics |
| PUT /DELETE | `/mocks/:id` | Edit/delete mock test |
| GET /POST | `/errors` | Error notebook and filters |
| PUT /DELETE | `/errors/:id` | Edit/resolve/delete mistake |
| GET /POST | `/revisions` | Revision planner |
| PUT /DELETE | `/revisions/:id` | Reschedule/complete/delete revision |
| GET | `/calendar?month=YYYY-MM` | Monthly calendar data |
| GET | `/analytics?range=7|30|90|custom` | All analytics series |
| GET | `/data/export?format=json|csv&type=` | Backup / CSV |
| POST | `/data/import` | Restore backup (`mode: merge|replace`) |
| GET | `/data/report?type=daily|weekly&date=` | Progress report |

## Notes on data integrity

- Mongoose schemas validate types, enums and ranges; the API returns clear 400/404/409 errors.
- Compound unique indexes prevent duplicate users, syllabus topics, daily records, revisions per stage and subject deadlines.
- Merge imports skip records that already exist using natural keys.
- Study duration is always calculated on the server from start/end time.
- When a topic leaves "Completed", its future revisions are removed; completing it again reschedules them.

## Known limitations

- The official GATE 2027 CSE exam date has not been confirmed at the time of writing; the countdown uses a configurable default (14 Feb 2027) that you can change in Settings.
- The frontend is served separately from the API in development. For a single-origin production deployment, place `frontend/dist` behind the same host and proxy `/api` to Node, and set `CLIENT_URL` accordingly.
- Backup restore replaces/merge-imports records; it does not merge two different user accounts into one.
