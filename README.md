# Illinois Course Planner

A full-stack course planning app for UIUC students. Build multi-semester degree plans, search the course catalog, compare historical GPA and instructor data, and generate conflict-free schedules from real section times.

## Features

- Secure email/password accounts plus instant server-backed guest workspaces
- Persistent plans, semesters, courses, statuses, notes, and selected sections
- Drag-and-drop planning, including moves into empty semesters
- Course search and complete course pages with descriptions, sections, meetings, locations, instructors, and GPA history
- Schedule optimizer with blocked-time preferences and linked lab/discussion selection
- Responsive planner, account dashboard, and mobile navigation
- JWT access/refresh flow and ownership checks on plan mutations
- SQLite database bundled with 389 courses, 2,198 sections, and over 22,000 GPA records

## Stack

- Frontend: React 19, TypeScript, Vite, Tailwind CSS, Zustand, React Query, Framer Motion
- Backend: Flask, SQLite, Flask-JWT-Extended, bcrypt
- Data: UIUC Course Explorer, Wade Fagen's Grade Disparity data, and Rate My Professors

## Local setup

Requires Python 3.10+ and Node.js 20.19+.

```powershell
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt

cd frontend
npm install
```

Start the API from the repository root:

```powershell
.\.venv\Scripts\python.exe run.py
```

Start the website in a second terminal:

```powershell
cd frontend
npm run dev
```

Open `http://localhost:5173`. The Vite server proxies `/api` to Flask at `http://127.0.0.1:5000`.

## Configuration

The backend reads an optional `.env` file:

```dotenv
JWT_SECRET_KEY=replace-with-a-long-random-production-secret
CORS_ORIGINS=https://your-domain.example
HOST=127.0.0.1
PORT=5000
FLASK_DEBUG=false
```

`VITE_API_URL` can point the frontend at a separately hosted API. Leave it unset for local development and same-origin deployments.

## Verification

```powershell
.\.venv\Scripts\python.exe -m unittest discover -s tests -v

cd frontend
npm run lint
npm run build
npm audit
```

## API overview

- `GET /api/health` — service and database health
- `POST /api/auth/register`, `/login`, `/guest`, `/refresh`
- `GET/PUT /api/auth/me`
- `GET /api/courses?q=...` and `GET /api/courses/<subject>/<number>`
- `GET /api/sections/<subject>/<number>`
- CRUD under `/api/plans`
- `POST /api/optimize_schedule`

Course and instructor data is provided for planning assistance and may lag official university records. Always verify registration details in official UIUC systems.
