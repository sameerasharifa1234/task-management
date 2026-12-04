import { ActivityLog, Comment, Project, Task, User } from "@/types";

// Auth accounts kept for Login / Register and role demo access
export const SEED_USERS: User[] = [
  {
    id: "usr-admin-1",
    name: "Aarav Mehta",
    email: "admin@appzeon.dev",
    password: "Password123!",
    role: "admin",
    title: "Platform Administrator",
    isActive: true,
    createdAt: "2026-09-01T09:00:00Z",
  },
  {
    id: "usr-pm-1",
    name: "Priya Nair",
    email: "priya.pm@appzeon.dev",
    password: "Password123!",
    role: "project_manager",
    title: "Senior Project Manager",
    isActive: true,
    createdAt: "2026-09-04T10:30:00Z",
  },
  {
    id: "usr-dev-1",
    name: "Elena Rostova",
    email: "elena.dev@appzeon.dev",
    password: "Password123!",
    role: "developer",
    title: "Full Stack Developer",
    isActive: true,
    createdAt: "2026-09-10T08:45:00Z",
  },
];

export const SEED_PROJECTS: Project[] = [];

export const SEED_TASKS: Task[] = [];

export const SEED_COMMENTS: Comment[] = [];

export const SEED_ACTIVITY_LOGS: ActivityLog[] = [];
