import { DashboardStats } from "@/lib/analytics";
import {
  ActivityLog,
  AuthSession,
  Comment,
  Project,
  ProjectStatus,
  Role,
  SafeUser,
  Task,
  TaskPriority,
  TaskStatus,
} from "@/types";

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:8000/api/v1";

export interface AuthResponsePayload extends AuthSession {
  user: SafeUser;
}

export interface PaginatedResponse<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

async function apiRequest<T>(
  path: string,
  options: RequestInit = {},
  token?: string | null
): Promise<T> {
  const headers = new Headers(options.headers);
  if (!headers.has("Content-Type") && options.body) {
    headers.set("Content-Type", "application/json");
  }
  if (token) {
    headers.set("Authorization", `Bearer ${token}`);
  }

  const res = await fetch(`${API_BASE_URL}${path}`, {
    ...options,
    headers,
  });

  if (res.status === 204) {
    return undefined as T;
  }

  let data: unknown = null;
  try {
    data = await res.json();
  } catch {
    data = null;
  }

  if (!res.ok) {
    const detail =
      data && typeof data === "object" && "detail" in data
        ? String((data as { detail: unknown }).detail)
        : `Request failed with status ${res.status}`;
    throw new ApiError(detail, res.status);
  }

  return data as T;
}

export const healthApi = {
  check: () => apiRequest<{ status: string; database: string }>("/health"),
};

export const authApi = {
  login: (email: string, password: string) =>
    apiRequest<AuthResponsePayload>("/auth/login", {
      method: "POST",
      body: JSON.stringify({ email, password }),
    }),
  register: (payload: {
    name: string;
    email: string;
    password: string;
    role: Role;
    title?: string;
  }) =>
    apiRequest<AuthResponsePayload>("/auth/register", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  me: (token: string) => apiRequest<SafeUser>("/auth/me", {}, token),
  updateProfile: (
    token: string,
    payload: {
      name: string;
      title: string;
      currentPassword?: string;
      newPassword?: string;
    }
  ) =>
    apiRequest<SafeUser>(
      "/auth/profile",
      { method: "PATCH", body: JSON.stringify(payload) },
      token
    ),
};

export const usersApi = {
  directory: (token: string) =>
    apiRequest<SafeUser[]>("/users/directory", {}, token),
  list: (token: string, pageSize = 100) =>
    apiRequest<PaginatedResponse<SafeUser>>(
      `/users?page=1&pageSize=${pageSize}`,
      {},
      token
    ),
  create: (
    token: string,
    payload: {
      name: string;
      email: string;
      password: string;
      role: Role;
      title: string;
      isActive?: boolean;
    }
  ) =>
    apiRequest<SafeUser>(
      "/users",
      { method: "POST", body: JSON.stringify(payload) },
      token
    ),
  update: (
    token: string,
    userId: string,
    payload: Partial<{
      name: string;
      email: string;
      role: Role;
      title: string;
      password: string;
      isActive: boolean;
    }>
  ) =>
    apiRequest<SafeUser>(
      `/users/${userId}`,
      { method: "PATCH", body: JSON.stringify(payload) },
      token
    ),
  delete: (token: string, userId: string) =>
    apiRequest<void>(`/users/${userId}`, { method: "DELETE" }, token),
};

export const projectsApi = {
  list: (token: string, pageSize = 100) =>
    apiRequest<PaginatedResponse<Project>>(
      `/projects?page=1&pageSize=${pageSize}`,
      {},
      token
    ),
  get: (token: string, projectId: string) =>
    apiRequest<Project>(`/projects/${projectId}`, {}, token),
  create: (
    token: string,
    payload: {
      code: string;
      name: string;
      description: string;
      status: ProjectStatus;
      projectManagerId: string;
      developerIds: string[];
      startDate: string;
      endDate: string;
    }
  ) =>
    apiRequest<Project>(
      "/projects",
      { method: "POST", body: JSON.stringify(payload) },
      token
    ),
  update: (
    token: string,
    projectId: string,
    payload: Partial<{
      code: string;
      name: string;
      description: string;
      status: ProjectStatus;
      projectManagerId: string;
      developerIds: string[];
      startDate: string;
      endDate: string;
    }>
  ) =>
    apiRequest<Project>(
      `/projects/${projectId}`,
      { method: "PATCH", body: JSON.stringify(payload) },
      token
    ),
  delete: (token: string, projectId: string) =>
    apiRequest<void>(`/projects/${projectId}`, { method: "DELETE" }, token),
};

export const tasksApi = {
  list: (token: string, pageSize = 100) =>
    apiRequest<PaginatedResponse<Task>>(
      `/tasks?page=1&pageSize=${pageSize}`,
      {},
      token
    ),
  get: (token: string, taskId: string) =>
    apiRequest<Task>(`/tasks/${taskId}`, {}, token),
  create: (
    token: string,
    payload: {
      title: string;
      description: string;
      projectId: string;
      assigneeId: string;
      priority: TaskPriority;
      status: TaskStatus;
      startDate: string;
      dueDate: string;
    }
  ) =>
    apiRequest<Task>(
      "/tasks",
      { method: "POST", body: JSON.stringify(payload) },
      token
    ),
  update: (
    token: string,
    taskId: string,
    payload: Partial<{
      title: string;
      description: string;
      projectId: string;
      assigneeId: string;
      priority: TaskPriority;
      status: TaskStatus;
      startDate: string;
      dueDate: string;
    }>
  ) =>
    apiRequest<Task>(
      `/tasks/${taskId}`,
      { method: "PATCH", body: JSON.stringify(payload) },
      token
    ),
  delete: (token: string, taskId: string) =>
    apiRequest<void>(`/tasks/${taskId}`, { method: "DELETE" }, token),
};

export const commentsApi = {
  list: (token: string, taskId: string) =>
    apiRequest<Comment[]>(`/tasks/${taskId}/comments`, {}, token),
  create: (token: string, taskId: string, content: string) =>
    apiRequest<Comment>(
      `/tasks/${taskId}/comments`,
      { method: "POST", body: JSON.stringify({ content }) },
      token
    ),
  listActivity: (token: string, taskId: string) =>
    apiRequest<ActivityLog[]>(`/tasks/${taskId}/activity`, {}, token),
};

export const analyticsApi = {
  dashboard: (token: string) =>
    apiRequest<DashboardStats>("/analytics/dashboard", {}, token),
};
