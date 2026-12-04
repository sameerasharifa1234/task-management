# Appzeon — Project & Team Management Platform

A full-stack, role-based project and task management platform for **Administrators**, **Project Managers**, and **Developers**. Built with **Next.js (TypeScript + Tailwind CSS)**, **Python FastAPI (Clean Architecture)**, **SQLAlchemy 2.0 + Alembic**, and **Supabase (PostgreSQL)**.

---

## Technology Stack

| Layer | Technology |
| :--- | :--- |
| **Frontend** | Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS v4 |
| **Backend** | Python 3.12, FastAPI, Clean Architecture, Pydantic v2 |
| **ORM & Migrations** | SQLAlchemy 2.0, Alembic |
| **Database** | Supabase (PostgreSQL) |
| **Authentication** | JWT Bearer Tokens (`PyJWT`), bcrypt password hashing (`passlib`) |
| **Testing** | Pytest, FastAPI `TestClient` (`httpx`), TypeScript & ESLint |

---

## Prerequisites

Ensure the following tools are installed before setting up the project:

- **Git**
- **Node.js** `>= 20` and **npm**
- **Python** `3.11+` (or `uv`)
- A **Supabase** project with PostgreSQL enabled

---

## Step-by-Step Setup Instructions

### 1. Clone the Repository
```bash
git clone <your-github-repo-url>
cd Task-management
```

### 2. Configure Environment Variables

#### Backend (`backend/.env`)
Copy the example file and add your **Supabase PostgreSQL Session Pooler (port `5432`)** connection URI:
```bash
cp backend/.env.example backend/.env
```
Edit `backend/.env`:
```env
APP_NAME="Appzeon Task Management API"
ENVIRONMENT=development
DATABASE_URL="postgresql+psycopg://postgres.<project-ref>:<your-password>@aws-0-<region>.pooler.supabase.com:5432/postgres?sslmode=require"
JWT_SECRET_KEY="replace-with-a-strong-random-secret"
JWT_ALGORITHM=HS256
ACCESS_TOKEN_EXPIRE_MINUTES=1440
CORS_ORIGINS="http://localhost:3000,http://127.0.0.1:3000"
AUTO_CREATE_TABLES=false
```

#### Frontend (`frontend/.env.local`)
```bash
cp frontend/.env.example frontend/.env.local
```
Default value:
```env
NEXT_PUBLIC_API_BASE_URL=http://localhost:8000/api/v1
```

### 3. Install Backend Dependencies & Migrate Database

```bash
cd backend
python -m venv .venv
```

Activate the virtual environment:
- **Windows (PowerShell)**:
  ```powershell
  .venv\Scripts\Activate.ps1
  ```
- **Linux / macOS / Git Bash**:
  ```bash
  source .venv/bin/activate
  ```

Install packages, apply Alembic migrations to Supabase, and (optionally) seed demo accounts:
```bash
pip install -r requirements.txt
alembic upgrade head
python -m src.infrastructure.seed
```

### 4. Install Frontend Dependencies

```bash
cd ../frontend
npm install
```

---

## Running & Stopping the Application

### Option A — One-Command Run / Stop (Linux / macOS / Git Bash)
From the repository root (`Task-management/`):
```bash
chmod +x start.sh stop.sh
./start.sh
```
To gracefully stop both backend and frontend services (and clean up `.pids/`):
```bash
./stop.sh
```

### Option B — Manual Start (Windows PowerShell — Two Terminals)

**Terminal 1 (Backend on port `8000`)**:
```powershell
cd backend
.venv\Scripts\python.exe -m uvicorn src.main:app --reload --port 8000
```

**Terminal 2 (Frontend on port `3000`)**:
```powershell
cd frontend
npm run dev
```

---

## Ports & Service URLs

| Service | URL |
| :--- | :--- |
| **Frontend Application** | `http://localhost:3000` |
| **Backend API Base** | `http://localhost:8000/api/v1` |
| **Health Check (DB Ping)** | `http://localhost:8000/api/v1/health` |
| **Swagger / OpenAPI Docs** | `http://localhost:8000/docs` |

### Seeded Demo Accounts (`Password123!`)
- **Administrator**: `admin@appzeon.dev`
- **Project Manager**: `priya.pm@appzeon.dev`
- **Developer**: `elena.dev@appzeon.dev`

---

## User Roles & Permissions

| Capability | Administrator (`admin`) | Project Manager (`project_manager`) | Developer (`developer`) |
| :--- | :---: | :---: | :---: |
| Register & manage users | Yes | No | No |
| Create, edit, delete projects & assign team | Yes | View assigned only | View assigned only |
| Create, edit, delete & assign tasks | Yes (all projects) | Yes (assigned projects) | No |
| Update task progress (`Pending` → `In Progress` → `In Review`) | Yes | Yes | Own tasks only |
| Approve completed tasks (`In Review` → `Completed`) | Yes | Yes (assigned projects) | No |
| Post comments & view activity history | All tasks | Assigned project tasks | Own assigned tasks |
| Dashboard KPIs & charts | Organization-wide | Assigned projects | Personal task stats |

---

## Project Architecture

```text
Task-management/
├── start.sh / stop.sh                     # One-command start & graceful shutdown scripts
├── README.md
├── frontend/                              # Next.js + TypeScript + Tailwind CSS
│   ├── src/
│   │   ├── app/                           # Thin App Router routes + globals.css
│   │   ├── components/pages/              # Role dashboards, users, projects, tasks & profile pages
│   │   ├── components/layout/             # AppShell (fixed sidebar, mobile drawer, route guard)
│   │   ├── components/charts/             # SVG Donut, Horizontal Bar & Project Completion charts
│   │   ├── components/ui/                 # Reusable UI primitives & SVG icons
│   │   ├── context/AppContext.tsx         # Auth session & REST API state management
│   │   └── lib/                           # api.ts, permissions.ts, analytics.ts, validation.ts
│   └── .env.example
└── backend/                               # Python FastAPI Clean Architecture
    ├── alembic/                           # Database schema migrations
    ├── tests/                             # Automated Pytest suite
    ├── src/
    │   ├── main.py                        # FastAPI app factory, CORS, lifespan & exception handlers
    │   ├── frameworks/                    # routes.py, deps.py (DI + RBAC), middleware/
    │   ├── adapters/controllers/          # HTTP route handlers
    │   ├── adapters/persistence/          # SQLAlchemy ORM models, mappers & repositories
    │   ├── application/domain/entities/   # Pure domain entities & enums
    │   ├── application/interfaces/        # Repository & security ports
    │   ├── application/usecases/          # Business logic, RBAC & IDOR enforcement
    │   ├── infrastructure/                # Supabase/PostgreSQL session, JWT, bcrypt & seed CLI
    │   ├── shared/                        # Pydantic DTOs, typed exceptions & logger
    │   └── config/settings.py             # pydantic-settings (.env loader & DB URL normalizer)
    ├── alembic.ini
    ├── .env.example
    └── requirements.txt
```

---

## Database Indexing Decisions

Defined in [models.py](backend/src/adapters/persistence/models.py) and [0001_initial_schema.py](backend/alembic/versions/0001_initial_schema.py):

1. **`users`**:
   - Unique index on `email` for fast login lookups and uniqueness enforcement.
   - Composite index `ix_users_role_active (role, is_active)` and index on `role` for admin filtering and role-based user directory queries.
2. **`projects`**:
   - Unique index on `code` to prevent duplicate project identifiers.
   - Indexes on `project_manager_id`, `status`, and composite `ix_projects_pm_status (project_manager_id, status)` to accelerate PM-scoped project queries.
3. **`project_developers`**:
   - Composite primary key `(project_id, developer_id)` plus index `ix_project_developers_dev_id (developer_id)` for fast reverse lookups of projects assigned to a developer.
4. **`tasks`**:
   - Indexes on `project_id` and `assignee_id` for project/developer task scoping and IDOR ownership verification.
   - Composite index `ix_tasks_status_priority (status, priority)` for combined task-board filters.
   - Index `ix_tasks_due_date (due_date)` for due-date sorting and overdue task queries.
5. **`comments` & `activity_logs`**:
   - Composite indexes `ix_comments_task_created (task_id, created_at)` and `ix_activity_logs_task_created (task_id, created_at)` for ordered single-scan retrieval of task threads and audit timelines.

---

## API Documentation & Swagger

Interactive OpenAPI documentation is automatically generated by FastAPI (configured in [main.py](backend/src/main.py)):

- **Swagger UI**: `http://localhost:8000/docs`
- **ReDoc**: `http://localhost:8000/redoc`
- **OpenAPI JSON Schema**: `http://localhost:8000/openapi.json`

To test protected endpoints in Swagger UI, call `POST /api/v1/auth/login`, copy the `"token"` from the response, click **Authorize** at the top-right of `/docs`, and paste the JWT token.

### REST API Endpoints (`/api/v1`)

| Group | Method & Path | Access |
| :--- | :--- | :--- |
| **Health** | `GET /api/v1/health` | Public |
| **Auth** | `POST /api/v1/auth/register`, `POST /api/v1/auth/login` | Public |
| **Profile** | `GET /api/v1/auth/me`, `PATCH /api/v1/auth/profile` | Authenticated |
| **Users** | `GET /api/v1/users/directory` | Authenticated |
| **Users (Admin)** | `GET / POST /api/v1/users`, `PATCH / DELETE /api/v1/users/{user_id}` | Admin only |
| **Projects** | `GET /api/v1/projects`, `GET /api/v1/projects/{project_id}` | Role-scoped |
| **Projects (Admin)** | `POST /api/v1/projects`, `PATCH / DELETE /api/v1/projects/{project_id}` | Admin only |
| **Tasks** | `GET /api/v1/tasks`, `GET /api/v1/tasks/{task_id}`, `PATCH /api/v1/tasks/{task_id}` | Role-scoped + IDOR protected |
| **Tasks (PM/Admin)** | `POST /api/v1/tasks`, `DELETE /api/v1/tasks/{task_id}` | Admin & assigned PM |
| **Comments & Activity** | `GET / POST /api/v1/tasks/{task_id}/comments`, `GET /api/v1/tasks/{task_id}/activity` | Scoped to task viewers |
| **Analytics** | `GET /api/v1/analytics/dashboard` | Role-scoped |

---

## Testing & Verification

### Backend Automated Tests (`Pytest`)
```bash
cd backend
pytest -v
```

### Frontend Typecheck, Lint & Production Build
```bash
cd frontend
npx tsc --noEmit
npm run lint
npm run build
```
