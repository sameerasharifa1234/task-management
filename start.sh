#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
BACKEND_DIR="$ROOT_DIR/backend"
FRONTEND_DIR="$ROOT_DIR/frontend"
PID_DIR="$ROOT_DIR/.pids"

mkdir -p "$PID_DIR"

echo "==> Checking configuration..."

if [[ ! -f "$BACKEND_DIR/.env" ]]; then
  echo "ERROR: Missing $BACKEND_DIR/.env"
  echo "Copy backend/.env.example to backend/.env and set your Supabase DATABASE_URL and JWT_SECRET_KEY."
  exit 1
fi

if grep -q "<project-ref>" "$BACKEND_DIR/.env"; then
  echo "ERROR: backend/.env still contains placeholder <project-ref> in DATABASE_URL."
  echo "Please configure your Supabase PostgreSQL connection string in backend/.env."
  exit 1
fi

if [[ ! -f "$FRONTEND_DIR/.env.local" ]] && [[ -f "$FRONTEND_DIR/.env.example" ]]; then
  cp "$FRONTEND_DIR/.env.example" "$FRONTEND_DIR/.env.local"
  echo "Created frontend/.env.local from frontend/.env.example"
fi

if [[ ! -x "$BACKEND_DIR/.venv/bin/python" ]] && [[ ! -x "$BACKEND_DIR/.venv/Scripts/python.exe" ]]; then
  echo "ERROR: Backend virtual environment not found at backend/.venv."
  echo "Run: cd backend && python -m venv .venv && source .venv/bin/activate && pip install -r requirements.txt"
  exit 1
fi

PYTHON_BIN="$BACKEND_DIR/.venv/bin/python"
if [[ -x "$BACKEND_DIR/.venv/Scripts/python.exe" ]]; then
  PYTHON_BIN="$BACKEND_DIR/.venv/Scripts/python.exe"
fi

if [[ ! -d "$FRONTEND_DIR/node_modules" ]]; then
  echo "ERROR: frontend/node_modules not found. Run: cd frontend && npm install"
  exit 1
fi

cleanup() {
  "$ROOT_DIR/stop.sh" >/dev/null 2>&1 || true
}
trap cleanup INT TERM

echo "==> Running Alembic migrations..."
(cd "$BACKEND_DIR" && "$PYTHON_BIN" -m alembic upgrade head)

echo "==> Starting FastAPI backend on http://localhost:8000 (Swagger: /docs)..."
(cd "$BACKEND_DIR" && "$PYTHON_BIN" -m uvicorn src.main:app --host 0.0.0.0 --port 8000) &
BACKEND_PID=$!
echo "$BACKEND_PID" > "$PID_DIR/backend.pid"

echo "==> Starting Next.js frontend on http://localhost:3000..."
(cd "$FRONTEND_DIR" && npm run dev -- --port 3000) &
FRONTEND_PID=$!
echo "$FRONTEND_PID" > "$PID_DIR/frontend.pid"

echo "==> Services started!"
echo "    Frontend : http://localhost:3000"
echo "    Backend  : http://localhost:8000"
echo "    Swagger  : http://localhost:8000/docs"
echo "    Stop all : ./stop.sh"

wait "$BACKEND_PID" "$FRONTEND_PID"
