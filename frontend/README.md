# Appzeon Project & Task Management — Frontend

Role-based project and task management frontend built with **Next.js (App Router)**, **TypeScript**, and **Tailwind CSS** for **Administrator**, **Project Manager**, and **Developer** roles.

## Tech Stack
- **Framework**: Next.js 16 (App Router) + React 19
- **Language**: TypeScript
- **Styling**: Tailwind CSS v4
- **State & Persistence**: React Context (`src/context/AppContext.tsx`) backed by `localStorage` and seed data (`src/lib/mock-data.ts`), ready to be wired to a FastAPI REST backend (`NEXT_PUBLIC_API_BASE_URL` in `.env.example`).

## Demo Accounts
All demo accounts use password `Password123!` (or one-click Demo Sign In on `/login`):
- **Administrator**: `admin@appzeon.dev`
- **Project Manager**: `priya.pm@appzeon.dev`
- **Developer**: `elena.dev@appzeon.dev`

## Implemented Routes
- `/login` & `/register` — Authentication with form validation and demo role switcher
- `/dashboard/admin` — Organization-wide KPIs, status & priority charts, project completion, and team workload
- `/dashboard/manager` — Assigned project analytics, team overview, and task review approval queue
- `/dashboard/developer` — Personal task statistics, charts, and active work queue
- `/users` — Admin user registration, editing, activation/deactivation, and deletion with search, role filter & pagination
- `/projects` & `/projects/[id]` — Project CRUD (Admin), manager/developer assignment, timelines, search/filter/pagination, and project detail view
- `/tasks` & `/tasks/[id]` — Task CRUD (Admin & PM), search/filter/sort/pagination, overdue flagging, inline status updates, comments thread, and activity audit log
- `/profile` — Account summary and password/profile updates

## Local Development

```bash
cd frontend
npm install
npm run dev
```

Open `http://localhost:3000`.

### Quality Checks

```bash
npx tsc --noEmit
npm run lint
npm run build
```
