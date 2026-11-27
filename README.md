<div align="center">

# 🎓 GATE CSE 2027 Tracker

### *A complete, full-stack preparation system — not a static demo*

Every number on the dashboard is computed from **your own records** stored in MongoDB. No hardcoded statistics. No fake progress.

[![React](https://img.shields.io/badge/React-18-61dafb?logo=react&logoColor=white)](https://react.dev)
[![Node.js](https://img.shields.io/badge/Node.js-20+-339933?logo=node.js&logoColor=white)](https://nodejs.org)
[![MongoDB](https://img.shields.io/badge/MongoDB-Atlas-47a248?logo=mongodb&logoColor=white)](https://mongodb.com/atlas)
[![Tests](https://img.shields.io/badge/tests-13%20passing-brightgreen)](./backend/tests/integration.test.js)
[![Live](https://img.shields.io/badge/live-Vercel-000000?logo=vercel&logoColor=white)](https://tracker-teal-ten-27.vercel.app)

**🌐 Live app:** [https://tracker-teal-ten-27.vercel.app](https://tracker-teal-ten-27.vercel.app)

</div>

---

## ✨ What it does

Track everything that matters for GATE CSE 2027 in one place: study hours, syllabus, PYQs, mocks, mistakes, revisions, goals and analytics — with real authentication and persistent data per user.

```mermaid
flowchart LR
    U["👤 Student<br/>Browser / Installed PWA"] -->|"HTTPS"| F["⚛️ React Frontend<br/>Vercel static"]
    F -->|"/api/*"| A["🚀 Express API<br/>Vercel serverless"]
    A -->|"Mongoose"| D[("🍃 MongoDB Atlas<br/>per-user records")]
    A -->|"JWT Bearer"| U
    D -->|"aggregations"| P["📊 Dashboard & Analytics<br/>computed live"]
    P --> F
```

### 🔄 Data flow of a single study day

```mermaid
flowchart LR
    L["📚 Log a session<br/>or tick a task"] --> API["✅ Validated API<br/>user-scoped"]
    API --> DB[("💾 MongoDB")]
    DB --> S["📈 Study hours · Streak<br/>Accuracy · Syllabus %"]
    DB --> R["⏰ Revisions +1 / +3 / +7 days"]
    DB --> C["🗓️ Calendar day record"]
    S --> DASH["🏠 Dashboard"]
    R --> DASH
    C --> DASH
```

---

## 🧩 Features

| Area | Highlights |
| --- | --- |
| 🔐 **Authentication** | JWT + bcrypt, register/login, persistent sessions, password change |
| 🏠 **Dashboard** | 8 live stat cards, exam countdown, motivation, goals, reminders, weak subjects, weekly consistency |
| ✅ **Daily Tracker** | 7 default tasks + custom tasks (add/edit/delete), auto-saved checkboxes, rest days, full history, date selector |
| 📖 **Study Logs** | Multiple sessions/day, auto duration, question accuracy, notes, filters, subject-wise time |
| 🧠 **Syllabus** | All 12 subjects, 317 seeded topic/subtopic rows, status, understanding level, 6 checkpoints, notes, progress bars |
| 📝 **PYQ Tracker** | Year, question, marks, difficulty, status, mistake category, filters, accuracy & year distribution |
| 📈 **Mock Tests** | Full CRUD, score/accuracy trends, best/average/latest, improvement, strong/weak subjects |
| 📕 **Error Notebook** | Mistake types, correct explanations, resolve/reopen, search and filters |
| ⏰ **Revision Planner** | Auto 1/3/7-day scheduling, manual reschedule, today/overdue/upcoming/completed |
| 🗓️ **Calendar** | Study days, missed days, mock days, revision deadlines, clickable day records |
| 📊 **Analytics** | 8 interactive charts, 7/30/90-day + custom ranges, CSV export |
| 🎯 **Goals** | Daily/weekly targets, weekly PYQ target, per-subject deadlines |
| 💾 **Data management** | JSON backup, CSV per collection, daily/weekly reports, restore with merge/replace + duplicate prevention |
| 🌙 **UI/UX** | Light/dark theme, sidebar, responsive layout, Recharts, Lucide icons, PWA install |

---

## 🛠️ Tech stack

| Layer | Technology |
| --- | --- |
| ⚛️ Frontend | React 18, Vite, Tailwind CSS, Lucide React, Recharts, Day.js, React Router, Axios |
| 🟢 Backend | Node.js, Express.js, Mongoose |
| 🍃 Database | MongoDB (local or Atlas) |
| 🔑 Auth | JWT + bcrypt password hashing |
| 🧪 Tests | Node test runner, Supertest, MongoDB Memory Server |
| 🚀 Deploy | Vercel serverless API + static frontend |

---

## 📁 Project structure

```text
📦 gate-cse-2027-tracker
├── 📂 backend
│   ├── 📂 src
│   │   ├── 📄 app.js                 # Express app + all API routes
│   │   ├── 📄 server.js              # Local entry point
│   │   ├── 📂 config/db.js           # Cached MongoDB connection
│   │   ├── 📂 middleware             # 🔐 JWT auth + error handling
│   │   ├── 📂 models                 # 🧬 Mongoose schemas
│   │   ├── 📂 routes                 # auth, dashboard, days, logs, syllabus,
│   │   │                             # pyqs, mocks, errors, revisions,
│   │   │                             # calendar, analytics, data
│   │   └── 📂 utils                  # Validation, syllabus seed, streak logic
│   └── 📄 tests/integration.test.js  # 🧪 13 end-to-end API tests
├── 📂 frontend
│   ├── 📂 public                     # 🖼️ PWA manifest, icons, service worker
│   └── 📂 src
│       ├── 📂 api                    # Axios client + useFetch hook
│       ├── 📂 components             # Layout + reusable UI kit
│       ├── 📂 context                # Auth + toast providers
│       ├── 📂 pages                  # 11 screens + login
│       └── 📂 utils                  # Dates, formatting, constants
├── 📂 api/index.mjs                  # ☁️ Vercel serverless wrapper
├── 📄 vercel.json                    # ⚙️ Deployment config
├── 📄 .env.example                   # 🔒 Safe, no secrets
└── 📄 README.md                      # 👋 You are here
```

---

## 🚀 Quick start

### 1️⃣ Prerequisites

- Node.js 18+ (20+ recommended) and npm
- MongoDB 6+ locally, or a free MongoDB Atlas cluster

### 2️⃣ Install dependencies

```bash
npm run setup
```

> Installs root, backend and frontend packages in one command.

### 3️⃣ Configure environment

```bash
copy .env.example .env
```

```env
MONGODB_URI=mongodb://127.0.0.1:27017/gate-tracker-2027
JWT_SECRET=a-long-random-secret-of-your-choice
CLIENT_URL=http://localhost:5173
PORT=5000
```

> 🔒 `.env` files are gitignored — only `.env.example` is committed, and it contains no secrets.
> 📅 Default exam date is **14 Feb 2027**; change it in **Settings → Profile & exam** when confirmed.

### 4️⃣ Run both servers

```bash
npm run dev
```

- 🖥️ Frontend → http://localhost:5173
- ⚙️ Backend → http://localhost:5000/api/health

Register an account — the complete syllabus (12 subjects, 317 rows) is seeded automatically at **Not Started**, so progress starts at a real 0%.

### 5️⃣ Production build (local)

```bash
npm run build     # → frontend/dist
npm start         # starts the API
```

---

## 🌐 Live deployment

**Production:** [https://tracker-teal-ten-27.vercel.app](https://tracker-teal-ten-27.vercel.app)

The Express API and React frontend deploy together on Vercel via `api/index.mjs` and `vercel.json`.

### ☁️ Deploy your own copy

1. Fork/import `https://github.com/aloksingh9336/GATE-TRACKER.git` into Vercel.
2. Add environment variables:
   - `MONGODB_URI` — Atlas connection string (localhost won't work from Vercel)
   - `JWT_SECRET` — long random string
   - `CLIENT_URL` — your Vercel domain
   - leave `VITE_API_URL` unset so the frontend uses same-origin `/api`
3. Deploy. The Vercel project domain is your new live URL.

> 💡 The API and frontend share one origin in production, so no CORS setup is needed. Database connections are cached across warm serverless invocations.

---

## 📲 Install it like a desktop app

The site is a **PWA** — open it in its own window without browser tabs.

- **Chrome / Edge:** open the site → click the **Install app** icon in the address bar, or use **⋯ → Cast, save and share → Install page as app**.
- **Windows shortcut (no install needed):** create a shortcut to
  `msedge.exe --app=https://tracker-teal-ten-27.vercel.app`
- **Android:** browser menu → **Add to Home screen**
- **iPhone / iPad:** Safari Share → **Add to Home Screen**

> The app shell is cached for fast/offline opening. **API data is never cached** — every number comes live from the database.

---

## 🧪 Testing

```bash
npm --prefix backend test
```

13 end-to-end API tests against a temporary in-memory MongoDB: authentication, validation, all CRUD, revision scheduling, dashboard/analytics math, calendar, export/import/report, and persistence after a fresh login.

---

## 🔌 API reference

All endpoints are prefixed with `/api`. Protected routes need `Authorization: Bearer <token>`.

| Method | Endpoint | Purpose |
| --- | --- | --- |
| `POST` | `/auth/register`, `/auth/login` | 🔐 Authentication |
| `GET / PUT` | `/auth/me` | 👤 Profile |
| `PUT` | `/auth/password` | 🔑 Change password |
| `GET` | `/dashboard` | 🏠 All dashboard statistics |
| `GET / PUT` | `/days/:date`, `/days?from&to` | ✅ Daily checklist |
| `POST / PUT / DELETE` | `/days/:date/tasks[/:id]` | ➕ Custom tasks |
| `POST` | `/days/reset-defaults` | ♻️ Restore default tasks |
| `GET / POST` | `/logs`, `/logs/summary` | 📖 Study sessions |
| `PUT / DELETE` | `/logs/:id` | ✏️ Edit / delete session |
| `GET / POST` | `/syllabus`, `/syllabus/catalog` | 🧠 Syllabus + catalog |
| `PUT / DELETE` | `/syllabus/:id` | ✏️ Topic (auto-schedules revisions) |
| `GET / PUT / DELETE` | `/syllabus/goals[/:subject]` | 🎯 Subject deadlines |
| `GET / POST` | `/pyqs` | 📝 PYQ records + stats |
| `PUT / DELETE` | `/pyqs/:id` | ✏️ Edit / delete PYQ |
| `GET / POST` | `/mocks` | 📈 Mocks + stats |
| `PUT / DELETE` | `/mocks/:id` | ✏️ Edit / delete mock |
| `GET / POST` | `/errors` | 📕 Error notebook |
| `PUT / DELETE` | `/errors/:id` | ✅ Resolve / edit / delete |
| `GET / POST` | `/revisions` | ⏰ Revision planner |
| `PUT / DELETE` | `/revisions/:id` | 📅 Reschedule / complete / delete |
| `GET` | `/calendar?month=YYYY-MM` | 🗓️ Calendar data |
| `GET` | `/analytics?range=7\|30\|90\|custom` | 📊 Analytics series |
| `GET` | `/data/export?format=json\|csv&type=` | 💾 Backup / CSV |
| `POST` | `/data/import` | ♻️ Restore (`mode: merge\|replace`) |
| `GET` | `/data/report?type=daily\|weekly&date=` | 📄 Progress report |

---

## 🛡️ Data integrity

- ✅ Mongoose validates types, enums and ranges; clear `400 / 404 / 409` errors.
- ✅ Compound unique indexes prevent duplicate users, topics, daily records, revisions and deadlines.
- ✅ Merge imports skip existing records using natural keys.
- ✅ Study duration is always computed **server-side** from start/end time.
- ✅ Completing a topic schedules revisions; un-completing removes them.
- ✅ All queries are scoped to the logged-in user — accounts never see each other's data.

---

## ⚠️ Known limitations

- 📅 The official GATE 2027 CSE date isn't confirmed; countdown defaults to **14 Feb 2027** and is editable in Settings.
- 🔑 No email verification or password-reset flow yet (password change works after login).
- 🌐 Open registration — anyone with the URL can create an account.
- 📦 Atlas free M0 has storage limits; fine for personal use and a small group.
- 💾 Restore imports into one account; it doesn't merge two different users.

---

<div align="center">

**Built for the long run — from today to GATE 2027. 💪**

[🌐 Live App](https://tracker-teal-ten-27.vercel.app) · [📦 GitHub](https://github.com/aloksingh9336/GATE-TRACKER) · [📖 Setup](#-quick-start)

</div>
