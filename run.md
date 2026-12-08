# SmartVeg: Step-by-Step Run Guide

This guide uses Windows PowerShell commands. The project has a Next.js frontend and a FastAPI backend.

## 1. Prerequisites

Install one of the following setups:

- **Docker method:** Docker Desktop
- **Local method:** Python 3.11+, Node.js 20+, and npm

Open PowerShell in the project root:

```powershell
cd E:\SmartVeg
```

## 2. Choose an Environment

### Option A: Run with Docker (Recommended)

1. Create a local environment file in the repository root if one does not exist:

```powershell
if (-not (Test-Path .env)) { New-Item -Path .env -ItemType File }
```

Keep `.env` out of source control. Add a unique `JWT_SECRET_KEY` for any shared
environment; backend settings and defaults are in
`backend\app\core\config.py`.

2. Build and start all services:

```powershell
docker compose up --build
```

Docker Compose starts MySQL, runs database migrations, seeds demo data, starts the backend, and starts the frontend.

3. Open the application:

| Service               | Address                      |
| --------------------- | ---------------------------- |
| Frontend              | http://localhost:3000        |
| Backend API           | http://localhost:8000        |
| Swagger documentation | http://localhost:8000/docs   |
| Health check          | http://localhost:8000/health |

4. Stop the services:

```powershell
docker compose down
```

To remove database and uploaded-file data as well:

```powershell
docker compose down -v
```

### Option B: Run Locally

#### 3. Configure the Backend

1. Open a terminal in the project root and enter the backend folder:

```powershell
cd E:\SmartVeg\backend
```

2. Create a virtual environment:

```powershell
python -m venv .venv
```

3. Activate the virtual environment:

```powershell
.venv\Scripts\Activate.ps1
```

If PowerShell blocks script execution, run this once:

```powershell
Set-ExecutionPolicy -Scope Process -ExecutionPolicy Bypass
.venv\Scripts\Activate.ps1
```

4. Install backend dependencies:

For the lightweight development setup:

```powershell
python -m pip install --upgrade pip
pip install -r requirements-dev.txt
```

For the full AI and route-optimization dependencies:

```powershell
pip install -r requirements.txt
```

5. Ensure the repository-root `.env` exists:

```powershell
if (-not (Test-Path ..\.env)) { New-Item -Path ..\.env -ItemType File }
```

The backend reads settings from this repository-root file. Keep any existing
settings and add or update only the values you need.

For SQLite without MySQL, open `..\.env` from the backend folder and set:

```env
ENVIRONMENT=development
DATABASE_URL=sqlite:///./smartveg_dev.db
```

For MySQL, set `DATABASE_URL` in the repository-root `.env` to your local MySQL
connection string.

6. Prepare the database:

```powershell
alembic upgrade head
python -m app.seed
```

7. Start the backend:

```powershell
uvicorn app.main:app --reload
```

Keep this terminal open. The API will be available at http://localhost:8000.

#### 4. Configure and Start the Frontend

1. Open a second PowerShell terminal.
2. Enter the frontend folder:

```powershell
cd E:\SmartVeg\frontend
```

3. Install frontend dependencies:

```powershell
npm install
```

4. Create the local frontend environment file:

```powershell
Copy-Item .env.local.example .env.local
```

Skip this command if `.env.local` already exists.

5. Start the frontend development server:

```powershell
npm run dev
```

Open http://localhost:3000 in a browser.

## 5. Demo Login Credentials

The seed command creates demonstration accounts. Every seeded account uses:

```text
Password123!
```

Common accounts:

| Role              | Email                     |
| ----------------- | ------------------------- |
| Administrator     | admin@smartveg.dev        |
| Facility Operator | operator1@smartveg.dev    |
| Driver            | driver1@smartveg.dev      |
| Distributor       | distributor1@smartveg.dev |

Additional seeded accounts are listed in `README.md`.

## 6. Verify the Installation

Open these URLs:

- Frontend: http://localhost:3000
- Backend health: http://localhost:8000/health
- API documentation: http://localhost:8000/docs

Stop local processes with `Ctrl+C` in each terminal.

## 7. Optional Tests and Build Checks

Backend tests:

```powershell
cd E:\SmartVeg\backend
.venv\Scripts\python.exe -m pytest -q
```

Frontend lint:

```powershell
cd E:\SmartVeg\frontend
npm run lint
```

Frontend production build:

```powershell
npm run build
npm start
```
