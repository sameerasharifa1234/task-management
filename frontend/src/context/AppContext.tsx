"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";
import { DashboardStats } from "@/lib/analytics";
import {
  analyticsApi,
  ApiError,
  authApi,
  commentsApi,
  projectsApi,
  tasksApi,
  usersApi,
} from "@/lib/api";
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
  User,
} from "@/types";

const TOKEN_STORAGE_KEY = "appzeon_jwt_token_v1";

interface ActionResult<T = void> {
  ok: boolean;
  error?: string;
  data?: T;
}

interface RegisterInput {
  name: string;
  email: string;
  password: string;
  role: Role;
  title?: string;
}

interface CreateUserInput {
  name: string;
  email: string;
  password: string;
  role: Role;
  title: string;
  isActive?: boolean;
}

interface ProjectInput {
  code: string;
  name: string;
  description: string;
  status: ProjectStatus;
  projectManagerId: string;
  developerIds: string[];
  startDate: string;
  endDate: string;
}

interface TaskInput {
  title: string;
  description: string;
  projectId: string;
  assigneeId: string;
  priority: TaskPriority;
  status: TaskStatus;
  startDate: string;
  dueDate: string;
}

interface AppContextValue {
  isHydrated: boolean;
  currentUser: SafeUser | null;
  session: AuthSession | null;
  users: SafeUser[];
  projects: Project[];
  tasks: Task[];
  comments: Comment[];
  activityLogs: ActivityLog[];
  dashboardStats: DashboardStats | null;
  refreshWorkspace: () => Promise<void>;
  refreshAnalytics: () => Promise<void>;
  fetchProjectById: (projectId: string) => Promise<ActionResult<Project>>;
  fetchTaskById: (taskId: string) => Promise<ActionResult<Task>>;
  loadTaskDiscussion: (taskId: string) => Promise<void>;
  login: (email: string, password: string) => Promise<ActionResult<SafeUser>>;
  demoLogin: (role: Role) => Promise<ActionResult<SafeUser>>;
  register: (input: RegisterInput) => Promise<ActionResult<SafeUser>>;
  logout: () => void;
  updateProfile: (input: {
    name: string;
    title: string;
    currentPassword?: string;
    newPassword?: string;
  }) => Promise<ActionResult>;
  createUser: (input: CreateUserInput) => Promise<ActionResult<SafeUser>>;
  updateUser: (
    userId: string,
    updates: Partial<Omit<User, "id" | "createdAt">>
  ) => Promise<ActionResult>;
  deleteUser: (userId: string) => Promise<ActionResult>;
  createProject: (input: ProjectInput) => Promise<ActionResult<Project>>;
  updateProject: (
    projectId: string,
    updates: Partial<ProjectInput>
  ) => Promise<ActionResult>;
  deleteProject: (projectId: string) => Promise<ActionResult>;
  createTask: (input: TaskInput) => Promise<ActionResult<Task>>;
  updateTask: (
    taskId: string,
    updates: Partial<TaskInput>
  ) => Promise<ActionResult>;
  deleteTask: (taskId: string) => Promise<ActionResult>;
  addComment: (
    taskId: string,
    content: string
  ) => Promise<ActionResult<Comment>>;
}

const AppContext = createContext<AppContextValue | undefined>(undefined);

const DEMO_EMAILS: Record<Role, string> = {
  admin: "admin@appzeon.dev",
  project_manager: "priya.pm@appzeon.dev",
  developer: "elena.dev@appzeon.dev",
};

function toErrorMessage(err: unknown, fallback: string): string {
  if (err instanceof ApiError) return err.message;
  if (err instanceof Error) return err.message;
  return fallback;
}

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [isHydrated, setIsHydrated] = useState(false);
  const [currentUser, setCurrentUser] = useState<SafeUser | null>(null);
  const [session, setSession] = useState<AuthSession | null>(null);
  const [users, setUsers] = useState<SafeUser[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [comments, setComments] = useState<Comment[]>([]);
  const [activityLogs, setActivityLogs] = useState<ActivityLog[]>([]);
  const [dashboardStats, setDashboardStats] = useState<DashboardStats | null>(
    null
  );

  const clearAuthState = useCallback(() => {
    if (typeof window !== "undefined") {
      window.localStorage.removeItem(TOKEN_STORAGE_KEY);
    }
    setSession(null);
    setCurrentUser(null);
    setUsers([]);
    setProjects([]);
    setTasks([]);
    setComments([]);
    setActivityLogs([]);
    setDashboardStats(null);
  }, []);

  const hydrateWorkspace = useCallback(
    async (token: string, knownUser?: SafeUser) => {
      const activeUser = knownUser ?? (await authApi.me(token));
      setCurrentUser(activeUser);

      const [userRes, projectRes, taskRes, statsRes] = await Promise.all([
        activeUser.role === "admin"
          ? usersApi.list(token, 100).then((r) => r.items)
          : usersApi.directory(token),
        projectsApi.list(token, 100),
        tasksApi.list(token, 100),
        analyticsApi.dashboard(token),
      ]);

      setUsers(userRes);
      setProjects(projectRes.items);
      setTasks(taskRes.items);
      setDashboardStats(statsRes);
    },
    []
  );

  useEffect(() => {
    let active = true;
    const init = async () => {
      const token =
        typeof window !== "undefined"
          ? window.localStorage.getItem(TOKEN_STORAGE_KEY)
          : null;

      if (!token) {
        if (active) setIsHydrated(true);
        return;
      }

      try {
        const me = await authApi.me(token);
        if (!active) return;
        setSession({
          token,
          userId: me.id,
          role: me.role,
          issuedAt: new Date().toISOString(),
        });
        await hydrateWorkspace(token, me);
      } catch {
        if (active) clearAuthState();
      } finally {
        if (active) setIsHydrated(true);
      }
    };

    init();
    return () => {
      active = false;
    };
  }, [clearAuthState, hydrateWorkspace]);

  const refreshWorkspace = useCallback(async () => {
    if (!session?.token || !currentUser) return;
    await hydrateWorkspace(session.token, currentUser);
  }, [session, currentUser, hydrateWorkspace]);

  const refreshAnalytics = useCallback(async () => {
    if (!session?.token) return;
    try {
      const stats = await analyticsApi.dashboard(session.token);
      setDashboardStats(stats);
    } catch {
      // ignore transient refresh failure
    }
  }, [session]);

  const fetchProjectById = useCallback(
    async (projectId: string): Promise<ActionResult<Project>> => {
      if (!session?.token) return { ok: false, error: "Not authenticated." };
      try {
        const project = await projectsApi.get(session.token, projectId);
        setProjects((prev) =>
          prev.some((p) => p.id === project.id)
            ? prev.map((p) => (p.id === project.id ? project : p))
            : [project, ...prev]
        );
        return { ok: true, data: project };
      } catch (err) {
        return {
          ok: false,
          error: toErrorMessage(err, "Unable to load project."),
        };
      }
    },
    [session]
  );

  const fetchTaskById = useCallback(
    async (taskId: string): Promise<ActionResult<Task>> => {
      if (!session?.token) return { ok: false, error: "Not authenticated." };
      try {
        const task = await tasksApi.get(session.token, taskId);
        setTasks((prev) =>
          prev.some((t) => t.id === task.id)
            ? prev.map((t) => (t.id === task.id ? task : t))
            : [task, ...prev]
        );
        return { ok: true, data: task };
      } catch (err) {
        return {
          ok: false,
          error: toErrorMessage(err, "Unable to load task."),
        };
      }
    },
    [session]
  );

  const loadTaskDiscussion = useCallback(
    async (taskId: string) => {
      if (!session?.token) return;
      try {
        const [taskComments, taskLogs] = await Promise.all([
          commentsApi.list(session.token, taskId),
          commentsApi.listActivity(session.token, taskId),
        ]);
        setComments((prev) => [
          ...prev.filter((c) => c.taskId !== taskId),
          ...taskComments,
        ]);
        setActivityLogs((prev) => [
          ...prev.filter((l) => l.taskId !== taskId),
          ...taskLogs,
        ]);
      } catch {
        // Task-level access error is handled by page permission check
      }
    },
    [session]
  );

  const login = async (
    email: string,
    password: string
  ): Promise<ActionResult<SafeUser>> => {
    try {
      const auth = await authApi.login(email, password);
      window.localStorage.setItem(TOKEN_STORAGE_KEY, auth.token);
      setSession({
        token: auth.token,
        userId: auth.userId,
        role: auth.role,
        issuedAt: auth.issuedAt,
      });
      await hydrateWorkspace(auth.token, auth.user);
      return { ok: true, data: auth.user };
    } catch (err) {
      return { ok: false, error: toErrorMessage(err, "Unable to sign in.") };
    }
  };

  const demoLogin = async (role: Role): Promise<ActionResult<SafeUser>> => {
    return login(DEMO_EMAILS[role], "Password123!");
  };

  const register = async (
    input: RegisterInput
  ): Promise<ActionResult<SafeUser>> => {
    try {
      const auth = await authApi.register(input);
      window.localStorage.setItem(TOKEN_STORAGE_KEY, auth.token);
      setSession({
        token: auth.token,
        userId: auth.userId,
        role: auth.role,
        issuedAt: auth.issuedAt,
      });
      await hydrateWorkspace(auth.token, auth.user);
      return { ok: true, data: auth.user };
    } catch (err) {
      return { ok: false, error: toErrorMessage(err, "Registration failed.") };
    }
  };

  const logout = () => {
    clearAuthState();
  };

  const updateProfile = async (input: {
    name: string;
    title: string;
    currentPassword?: string;
    newPassword?: string;
  }): Promise<ActionResult> => {
    if (!session?.token) return { ok: false, error: "Not authenticated." };
    try {
      const updated = await authApi.updateProfile(session.token, input);
      setCurrentUser(updated);
      setUsers((prev) =>
        prev.map((u) => (u.id === updated.id ? updated : u))
      );
      return { ok: true };
    } catch (err) {
      return {
        ok: false,
        error: toErrorMessage(err, "Unable to update profile."),
      };
    }
  };

  const createUser = async (
    input: CreateUserInput
  ): Promise<ActionResult<SafeUser>> => {
    if (!session?.token) return { ok: false, error: "Not authenticated." };
    try {
      const created = await usersApi.create(session.token, input);
      setUsers((prev) => [created, ...prev]);
      return { ok: true, data: created };
    } catch (err) {
      return { ok: false, error: toErrorMessage(err, "Unable to create user.") };
    }
  };

  const updateUser = async (
    userId: string,
    updates: Partial<Omit<User, "id" | "createdAt">>
  ): Promise<ActionResult> => {
    if (!session?.token) return { ok: false, error: "Not authenticated." };
    try {
      const updated = await usersApi.update(session.token, userId, updates);
      setUsers((prev) => prev.map((u) => (u.id === userId ? updated : u)));
      if (currentUser?.id === userId) {
        setCurrentUser(updated);
      }
      return { ok: true };
    } catch (err) {
      return { ok: false, error: toErrorMessage(err, "Unable to update user.") };
    }
  };

  const deleteUser = async (userId: string): Promise<ActionResult> => {
    if (!session?.token) return { ok: false, error: "Not authenticated." };
    try {
      await usersApi.delete(session.token, userId);
      setUsers((prev) => prev.filter((u) => u.id !== userId));
      return { ok: true };
    } catch (err) {
      return { ok: false, error: toErrorMessage(err, "Unable to delete user.") };
    }
  };

  const createProject = async (
    input: ProjectInput
  ): Promise<ActionResult<Project>> => {
    if (!session?.token) return { ok: false, error: "Not authenticated." };
    try {
      const created = await projectsApi.create(session.token, input);
      setProjects((prev) => [created, ...prev]);
      void refreshAnalytics();
      return { ok: true, data: created };
    } catch (err) {
      return {
        ok: false,
        error: toErrorMessage(err, "Unable to create project."),
      };
    }
  };

  const updateProject = async (
    projectId: string,
    updates: Partial<ProjectInput>
  ): Promise<ActionResult> => {
    if (!session?.token) return { ok: false, error: "Not authenticated." };
    try {
      const updated = await projectsApi.update(session.token, projectId, updates);
      setProjects((prev) =>
        prev.map((p) => (p.id === projectId ? updated : p))
      );
      void refreshAnalytics();
      return { ok: true };
    } catch (err) {
      return {
        ok: false,
        error: toErrorMessage(err, "Unable to update project."),
      };
    }
  };

  const deleteProject = async (projectId: string): Promise<ActionResult> => {
    if (!session?.token) return { ok: false, error: "Not authenticated." };
    try {
      await projectsApi.delete(session.token, projectId);
      const removedTaskIds = new Set(
        tasks.filter((t) => t.projectId === projectId).map((t) => t.id)
      );
      setProjects((prev) => prev.filter((p) => p.id !== projectId));
      setTasks((prev) => prev.filter((t) => t.projectId !== projectId));
      setComments((prev) => prev.filter((c) => !removedTaskIds.has(c.taskId)));
      setActivityLogs((prev) =>
        prev.filter((l) => !removedTaskIds.has(l.taskId))
      );
      void refreshAnalytics();
      return { ok: true };
    } catch (err) {
      return {
        ok: false,
        error: toErrorMessage(err, "Unable to delete project."),
      };
    }
  };

  const createTask = async (input: TaskInput): Promise<ActionResult<Task>> => {
    if (!session?.token) return { ok: false, error: "Not authenticated." };
    try {
      const created = await tasksApi.create(session.token, input);
      setTasks((prev) => [created, ...prev]);
      void refreshAnalytics();
      return { ok: true, data: created };
    } catch (err) {
      return { ok: false, error: toErrorMessage(err, "Unable to create task.") };
    }
  };

  const updateTask = async (
    taskId: string,
    updates: Partial<TaskInput>
  ): Promise<ActionResult> => {
    if (!session?.token) return { ok: false, error: "Not authenticated." };
    try {
      const updated = await tasksApi.update(session.token, taskId, updates);
      setTasks((prev) => prev.map((t) => (t.id === taskId ? updated : t)));
      await Promise.all([loadTaskDiscussion(taskId), refreshAnalytics()]);
      return { ok: true };
    } catch (err) {
      return { ok: false, error: toErrorMessage(err, "Unable to update task.") };
    }
  };

  const deleteTask = async (taskId: string): Promise<ActionResult> => {
    if (!session?.token) return { ok: false, error: "Not authenticated." };
    try {
      await tasksApi.delete(session.token, taskId);
      setTasks((prev) => prev.filter((t) => t.id !== taskId));
      setComments((prev) => prev.filter((c) => c.taskId !== taskId));
      setActivityLogs((prev) => prev.filter((l) => l.taskId !== taskId));
      void refreshAnalytics();
      return { ok: true };
    } catch (err) {
      return { ok: false, error: toErrorMessage(err, "Unable to delete task.") };
    }
  };

  const addComment = async (
    taskId: string,
    content: string
  ): Promise<ActionResult<Comment>> => {
    if (!session?.token) return { ok: false, error: "Not authenticated." };
    try {
      const created = await commentsApi.create(session.token, taskId, content);
      setComments((prev) => [...prev, created]);
      await loadTaskDiscussion(taskId);
      return { ok: true, data: created };
    } catch (err) {
      return {
        ok: false,
        error: toErrorMessage(err, "Unable to post comment."),
      };
    }
  };

  return (
    <AppContext.Provider
      value={{
        isHydrated,
        currentUser,
        session,
        users,
        projects,
        tasks,
        comments,
        activityLogs,
        dashboardStats,
        refreshWorkspace,
        refreshAnalytics,
        fetchProjectById,
        fetchTaskById,
        loadTaskDiscussion,
        login,
        demoLogin,
        register,
        logout,
        updateProfile,
        createUser,
        updateUser,
        deleteUser,
        createProject,
        updateProject,
        deleteProject,
        createTask,
        updateTask,
        deleteTask,
        addComment,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) {
    throw new Error("useApp must be used inside AppProvider");
  }
  return ctx;
}
