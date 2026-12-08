# SmartVeg

AI-Driven Smart Vegetable Waste Collection and Resource Recovery Management System.

SmartVeg connects vegetable market distributors with collection drivers and
processing facilities so that surplus and spoiled produce is collected, weighed,
transported and converted into compost, biogas or other recovered resources. Every
step of the lifecycle is tracked with timestamps and role-based permissions.

---

## Tech stack

| Layer | Technology |
| --- | --- |
| Frontend | Next.js 14 (App Router), React 18, TypeScript, Tailwind CSS, Framer Motion, Lucide, Recharts, React Leaflet, React Hook Form, Zod, Zustand |
| Backend | Python, FastAPI, Pydantic v2, SQLAlchemy 2.0, Alembic, JWT (python-jose), Argon2 (passlib) |
| Database | MySQL 8.0+ (automatic dev-only SQLite fallback) |
| AI / ML | PyTorch, Torchvision, OpenCV, scikit-learn, Google OR-Tools, NumPy, Pandas |
| Maps | React Leaflet + OpenStreetMap tiles + optional OSRM routing |
| File storage | Cloudinary, with a local-disk fallback |
| Deploy | Git / GitHub, Docker, Docker Compose, Vercel (frontend), Render (backend) |

---

## User roles

| Role | Responsibilities |
| --- | --- |
| **Distributor** | Register, submit waste requests with a photo, view status history. |
| **Collection Driver** | View the optimized route, confirm pickup with actual weight, confirm delivery. |
| **Market Administrator** | Verify/reject requests, manage vehicles & drivers, optimize routes, manage facilities, view analytics, export reports. |
| **Processing Facility Operator** | Receive delivered batches, record accepted/rejected weights, run processing and log output. |

---

## Waste lifecycle

```
Submitted → Verified → Assigned → Collected → Delivered → Processing → Processed
                                 ↘ Rejected / Exception / Failed Pickup
```

Mandatory stages cannot be skipped. Every transition is recorded in the request's
status history with a timestamp and the acting user. Estimated, actual, received,
accepted, rejected and processed weights are stored in **separate** fields and
never overwrite each other.

---

## Project structure

```
SmartVeg/
├── backend/            # FastAPI application
│   ├── app/
│   │   ├── api/routes/ # 68 REST endpoints across 17 routers
│   │   ├── core/       # config, security, dependencies
│   │   ├── models/     # SQLAlchemy models (13+ tables)
│   │   ├── schemas/    # Pydantic v2 schemas
│   │   ├── services/   # business logic (workflow, analytics, serializers…)
│   │   ├── routing/    # OR-Tools CVRP optimizer + OSRM client
│   │   ├── ai/         # PyTorch image classifier (+ labelled demo mode)
│   │   ├── main.py     # app entry point
│   │   └── seed.py     # demonstration data seeder
│   ├── alembic/        # migrations
│   └── tests/          # pytest suite
├── frontend/           # Next.js application
│   ├── app/            # (public) · (auth) · distributor · driver · facility · admin
│   ├── components/     # UI, layout, charts, maps
│   ├── services/       # typed API client
│   ├── store/          # Zustand auth store
│   └── types/          # shared TypeScript types
├── docker-compose.yml  # mysql + backend + frontend
```

---

## Quick start (Docker Compose)

Requires Docker Desktop.

Create a local `.env` in the repository root before starting Compose. Keep it
out of source control and set a unique `JWT_SECRET_KEY`; backend setting names
and defaults are documented in `backend/app/core/config.py`. Compose's database
credentials are for local development only.

```bash
docker compose up --build
```

Compose starts MySQL, waits for it to be healthy, runs Alembic migrations, seeds
demonstration data and launches the API and the frontend.

| Service | URL |
| --- | --- |
| Frontend | http://localhost:3000 |
| API | http://localhost:8000 |
| Swagger UI | http://localhost:8000/docs |
| Health check | http://localhost:8000/health |

---

## Local development

### Backend

```bash
cd backend
python -m venv .venv
.venv\Scripts\activate           # Windows  (source .venv/bin/activate on macOS/Linux)

pip install -r requirements-dev.txt   # lightweight: no torch/ortools, AI runs in demo mode
# or, for the full AI stack:
# pip install -r requirements.txt

alembic upgrade head
python -m app.seed
uvicorn app.main:app --reload
```

The backend reads `.env` from the repository root. Create/edit it there if you
need to override the defaults (for example `DATABASE_URL` or
`JWT_SECRET_KEY`).

MySQL is the primary database. If the server is unreachable **and**
`ENVIRONMENT=development`, the app logs a warning and falls back to a local SQLite
file (`smartveg_dev.db`) so the project stays runnable out of the box.

### Frontend

```bash
cd frontend
npm install
copy .env.local.example .env.local   # cp on macOS/Linux
npm run dev
```

Frontend runs at http://localhost:3000 and talks to the API at
`NEXT_PUBLIC_API_BASE_URL` (default `http://localhost:8000/api`).

---

## Environment variables

Backend settings and defaults are defined in
[`backend/app/core/config.py`](backend/app/core/config.py). The frontend's
local-only settings are listed in
[`frontend/.env.local.example`](frontend/.env.local.example); production setup
is documented in [`DEPLOYMENT.md`](DEPLOYMENT.md). Important settings include:

| Variable | Purpose |
| --- | --- |
| `DATABASE_URL` | MySQL connection string |
| `JWT_SECRET_KEY` | Token signing key — **change in production** |
| `CORS_ORIGINS` | Comma-separated allowed frontend origins |
| `STORAGE_BACKEND` | `local` or `cloudinary` |
| `AI_MODEL_PATH` / `AI_DEMO_MODE` | Path to a trained model; demo mode when absent |
| `OSRM_BASE_URL` | Optional routing server; falls back to simulated straight-line routing |
| `NEXT_PUBLIC_API_BASE_URL` | API base URL used by the browser |

---

## Seed data & demo credentials

`python -m app.seed` (also run automatically by Docker Compose) creates
**simulated, clearly-labelled demonstration data**: 25 distributors, 5 drivers,
3 vehicles, 2 facilities, 3 markets and ~59 waste requests spread across the whole
lifecycle, plus batches and processing records.

Password for **all** seeded accounts: `Password123!`

| Role | Email |
| --- | --- |
| Administrator | `admin@smartveg.dev` |
| Facility Operator | `operator1@smartveg.dev`, `operator2@smartveg.dev` |
| Driver | `driver1@smartveg.dev` … `driver5@smartveg.dev` |
| Distributor | `distributor1@smartveg.dev` … `distributor25@smartveg.dev` |

Seeding is idempotent — it exits early if the database already has data.

---

## Testing

Backend (uses an isolated SQLite database, no MySQL needed):

```bash
cd backend
.venv\Scripts\python.exe -m pytest -q
# 17 passed
```

The suite covers authentication, role permissions and the full waste lifecycle
(`tests/test_auth.py`, `tests/test_permissions.py`, `tests/test_workflow.py`).

Frontend build / type check / lint:

```bash
cd frontend
npm run build
npm run lint
```

---

## API overview

Interactive docs are available at http://localhost:8000/docs. The API is grouped
into 17 routers (~68 endpoints) under the `/api` prefix:

`auth` · `users` · `markets` · `distributors` · `waste-requests` · `collections` ·
`vehicles` · `drivers` · `routes` · `facilities` · `processing` · `ai` · `uploads` ·
`analytics` · `notifications` · `audit-logs` · `reports`

Authentication uses JWT access tokens (Bearer) with a refresh token; endpoints are
guarded by role via `require_roles(...)`.

---

## Honest-by-design behaviour

This project deliberately avoids faking capabilities:

- **Dashboard statistics are computed from the database**, never hard-coded.
- **Authentication is real** — Argon2 password hashing and signed JWT tokens.
- **AI classification is labelled.** If no trained model is present the classifier
  runs in clearly-marked demo mode (`is_demo=true` and an explanatory notice);
  demo predictions are never presented as trained-model output.
- **Route optimization** uses OR-Tools CVRP and never exceeds vehicle capacity.
  When routing falls back to straight-line simulation, the response is labelled
  `is_simulated=true`.
- **Workflow transitions** are validated against an explicit state machine; invalid
  transitions are rejected.
- **Weight fields are kept separate** (estimated / actual / received / accepted /
  rejected / processed) so no value silently overwrites another.
#   s m a r t V e g  
 #   s m a r t V e g  
 