import { Project, SafeUser, Task, TaskPriority, TaskStatus } from "@/types";

export interface ChartDatum {
  key: string;
  label: string;
  value: number;
  color: string;
}

export interface ProjectProgressDatum {
  projectId: string;
  code: string;
  name: string;
  total: number;
  completed: number;
  overdue: number;
  percentage: number;
}

export interface TeamWorkloadDatum {
  userId: string;
  name: string;
  title: string;
  total: number;
  completed: number;
  inProgress: number;
  overdue: number;
}

export interface DashboardStats {
  totalProjects: number;
  activeProjects: number;
  totalTasks: number;
  pendingTasks: number;
  inProgressTasks: number;
  inReviewTasks: number;
  completedTasks: number;
  overdueTasks: number;
  completionPercentage: number;
  statusDistribution: ChartDatum[];
  priorityDistribution: ChartDatum[];
  projectProgress: ProjectProgressDatum[];
  teamWorkload: TeamWorkloadDatum[];
}

export function getTodayIsoDate(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function isTaskOverdue(task: Task, todayIso = getTodayIsoDate()): boolean {
  if (task.status === "Completed") return false;
  return task.dueDate < todayIso;
}

export function formatShortDate(dateValue: string): string {
  if (!dateValue) return "—";
  const parsed = new Date(dateValue.includes("T") ? dateValue : `${dateValue}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) return dateValue;
  return parsed.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

export function formatDateTime(isoString: string): string {
  if (!isoString) return "—";
  const parsed = new Date(isoString);
  if (Number.isNaN(parsed.getTime())) return isoString;
  return parsed.toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

const STATUS_COLORS: Record<TaskStatus, string> = {
  Pending: "#94a3b8",
  "In Progress": "#3b82f6",
  "In Review": "#f59e0b",
  Completed: "#10b981",
};

const PRIORITY_COLORS: Record<TaskPriority, string> = {
  Low: "#64748b",
  Medium: "#0ea5e9",
  High: "#f97316",
  Critical: "#ef4444",
};

export function computeDashboardStats(
  projects: Project[],
  tasks: Task[],
  users: SafeUser[]
): DashboardStats {
  const todayIso = getTodayIsoDate();

  const pendingTasks = tasks.filter((t) => t.status === "Pending").length;
  const inProgressTasks = tasks.filter((t) => t.status === "In Progress").length;
  const inReviewTasks = tasks.filter((t) => t.status === "In Review").length;
  const completedTasks = tasks.filter((t) => t.status === "Completed").length;
  const overdueTasks = tasks.filter((t) => isTaskOverdue(t, todayIso)).length;

  const totalTasks = tasks.length;
  const completionPercentage =
    totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;

  const statuses: TaskStatus[] = ["Pending", "In Progress", "In Review", "Completed"];
  const statusDistribution: ChartDatum[] = statuses.map((status) => ({
    key: status,
    label: status,
    value: tasks.filter((t) => t.status === status).length,
    color: STATUS_COLORS[status],
  }));

  const priorities: TaskPriority[] = ["Low", "Medium", "High", "Critical"];
  const priorityDistribution: ChartDatum[] = priorities.map((priority) => ({
    key: priority,
    label: priority,
    value: tasks.filter((t) => t.priority === priority).length,
    color: PRIORITY_COLORS[priority],
  }));

  const projectProgress: ProjectProgressDatum[] = projects.map((project) => {
    const projectTasks = tasks.filter((t) => t.projectId === project.id);
    const done = projectTasks.filter((t) => t.status === "Completed").length;
    const overdue = projectTasks.filter((t) => isTaskOverdue(t, todayIso)).length;
    const total = projectTasks.length;
    return {
      projectId: project.id,
      code: project.code,
      name: project.name,
      total,
      completed: done,
      overdue,
      percentage: total > 0 ? Math.round((done / total) * 100) : 0,
    };
  });

  const developers = users.filter((u) => u.role === "developer");
  const teamWorkload: TeamWorkloadDatum[] = developers
    .map((dev) => {
      const devTasks = tasks.filter((t) => t.assigneeId === dev.id);
      return {
        userId: dev.id,
        name: dev.name,
        title: dev.title,
        total: devTasks.length,
        completed: devTasks.filter((t) => t.status === "Completed").length,
        inProgress: devTasks.filter(
          (t) => t.status === "In Progress" || t.status === "In Review"
        ).length,
        overdue: devTasks.filter((t) => isTaskOverdue(t, todayIso)).length,
      };
    })
    .filter((entry) => entry.total > 0);

  return {
    totalProjects: projects.length,
    activeProjects: projects.filter((p) => p.status === "Active").length,
    totalTasks,
    pendingTasks,
    inProgressTasks,
    inReviewTasks,
    completedTasks,
    overdueTasks,
    completionPercentage,
    statusDistribution,
    priorityDistribution,
    projectProgress,
    teamWorkload,
  };
}
