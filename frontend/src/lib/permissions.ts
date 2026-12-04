import { Project, Role, SafeUser, Task, TaskStatus } from "@/types";

export const ROLE_LABELS: Record<Role, string> = {
  admin: "Administrator",
  project_manager: "Project Manager",
  developer: "Developer",
};

export const ROLE_DASHBOARD_PATH: Record<Role, string> = {
  admin: "/dashboard/admin",
  project_manager: "/dashboard/manager",
  developer: "/dashboard/developer",
};

export function canManageUsers(role: Role): boolean {
  return role === "admin";
}

export function canManageProjects(role: Role): boolean {
  return role === "admin";
}

export function canViewProject(user: SafeUser, project: Project): boolean {
  if (user.role === "admin") return true;
  if (user.role === "project_manager") {
    return project.projectManagerId === user.id;
  }
  return project.developerIds.includes(user.id);
}

export function getVisibleProjects(user: SafeUser, projects: Project[]): Project[] {
  return projects.filter((project) => canViewProject(user, project));
}

export function canManageProjectTasks(
  user: SafeUser,
  project: Project | undefined
): boolean {
  if (!project) return false;
  if (user.role === "admin") return true;
  if (user.role === "project_manager") {
    return project.projectManagerId === user.id;
  }
  return false;
}

export function canViewTask(
  user: SafeUser,
  task: Task,
  projects: Project[]
): boolean {
  if (user.role === "admin") return true;
  if (user.role === "developer") {
    return task.assigneeId === user.id;
  }
  const project = projects.find((p) => p.id === task.projectId);
  return project ? project.projectManagerId === user.id : false;
}

export function getVisibleTasks(
  user: SafeUser,
  tasks: Task[],
  projects: Project[]
): Task[] {
  return tasks.filter((task) => canViewTask(user, task, projects));
}

export function canEditTaskDetails(
  user: SafeUser,
  task: Task,
  projects: Project[]
): boolean {
  if (user.role === "admin") return true;
  if (user.role === "project_manager") {
    const project = projects.find((p) => p.id === task.projectId);
    return project ? project.projectManagerId === user.id : false;
  }
  return false;
}

export function canDeleteTask(
  user: SafeUser,
  task: Task,
  projects: Project[]
): boolean {
  return canEditTaskDetails(user, task, projects);
}

export function canCommentOnTask(
  user: SafeUser,
  task: Task,
  projects: Project[]
): boolean {
  return canViewTask(user, task, projects);
}

export function getAllowedStatusTransitions(
  user: SafeUser,
  task: Task,
  projects: Project[]
): TaskStatus[] {
  if (user.role === "admin") {
    return ["Pending", "In Progress", "In Review", "Completed"];
  }

  if (user.role === "project_manager") {
    const project = projects.find((p) => p.id === task.projectId);
    if (!project || project.projectManagerId !== user.id) return [];
    return ["Pending", "In Progress", "In Review", "Completed"];
  }

  // Developer can update progress on their own assigned tasks and submit for review
  if (user.role === "developer" && task.assigneeId === user.id) {
    if (task.status === "Completed") {
      return ["Completed"];
    }
    return ["Pending", "In Progress", "In Review"];
  }

  return [];
}

export function canAccessRoute(role: Role, pathname: string): boolean {
  if (pathname.startsWith("/users")) {
    return role === "admin";
  }
  if (pathname.startsWith("/dashboard/admin")) {
    return role === "admin";
  }
  if (pathname.startsWith("/dashboard/manager")) {
    return role === "project_manager";
  }
  if (pathname.startsWith("/dashboard/developer")) {
    return role === "developer";
  }
  return true;
}
