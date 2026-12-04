# Appzeon Project & Team Management Platform

Full-stack role-based project and task management platform for **Administrator**, **Project Manager**, and **Developer** teams.

## Architecture & Tech Stack
- **Frontend (`frontend/`)**: Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS v4
- **Backend (`backend/`)**: Python 3.12, FastAPI, Clean Architecture (`frameworks`, `adapters`, `application`, `infrastructure`, `shared`, `config`)
- **ORM & Migrations**: SQLAlchemy 2.0 + Alembic
- **Database**: Supabase (PostgreSQL)
- **Authentication**: JWT Bearer tokens + bcrypt password hashing (`passlib`)

---

## Prerequisites
- **Node.js** `>= 20` and **npm**
- **Python** `3.11+` (or `uv`)
- A **Supabase** project (PostgreSQL connection URI)

---

## Environment Setup

### 1. Backend (`backend/.env`)
```bash
cp backend/.env.example backend/.env
```
Update `DATABASE_URL` with your Supabase PostgreSQL **Session Pooler (port 5432)** URI:
```env
DATABASE_URL="postgresql+psycopg://postgres.<project-ref>:<password>@aws-0-<region>.pooler.supabase.com:5432/postgres?sslmode=require"
JWT_SECRET_KEY="your-strong-secret-key"
CORS_ORIGINS="http://localhost:3000,http://127.0.0.1:3000"
```

### 2. Frontend (`frontend/.env.local`)
```bash
cp frontend/.env.example frontend/.env.local
```
Default:
```env
NEXT_PUBLIC_API_BASE_URL=http://localhost:8000/api/v1
```

---

## Installation & Database Setup

### Backend
```bash
cd backend
python -m venv .venv
# Windows: .venv\Scripts\activate  |  Linux/macOS: source .venv/bin/activate
pip install -r requirements.txt

# Apply Alembic schema migrations to Supabase PostgreSQL
alembic upgrade head

# (Optional) Seed initial Admin, Project Manager & Developer login accounts
python -m src.infrastructure.seed
```

### Frontend
```bash
cd frontend
npm install
```

---

## Ports & Services
- **Frontend UI**: `http://localhost:3000`
- **Backend REST API**: `http://localhost:8000/api/v1`
- **Swagger / OpenAPI Docs**: `http://localhost:8000/docs`

### One-Command Run / Stop (Linux/macOS/Git Bash)
```bash
./start.sh
./stop.sh
```

---

## Database Indexing Decisions (`backend/src/adapters/persistence/models.py`)
1. **`users.email` (unique index) & `(role, is_active)`**: Login queries look up users by email on every authentication attempt, while admin user-management filters by role and active status.
2. **`projects.code` (unique), `projects.project_manager_id`, `(project_manager_id, status)`**: Ensures unique project codes and optimizes role-scoped project listing for Project Managers.
3. **`project_developers.developer_id`**: Composite primary key `(project_id, developer_id)` speeds up project-to-developer lookups, and indexing `developer_id` optimizes finding all projects assigned to a given developer.
4. **`tasks.project_id`, `tasks.assignee_id`, `(status, priority)`, `tasks.due_date`**: Task boards filter by assignee/project, status, priority, and sort/scan by `due_date` for overdue calculations.
5. **`comments(task_id, created_at)` & `activity_logs(task_id, created_at)`**: Composite indexes retrieve chronological comment threads and audit logs for a task in a single ordered index scan.

---

## Running Tests & Quality Checks

### Backend (Pytest)
```bash
cd backend
pytest -v
```

### Frontend (TypeScript, ESLint, Production Build)
```bash
cd frontend
npx tsc --noEmit
npm run lint
npm run build
```
