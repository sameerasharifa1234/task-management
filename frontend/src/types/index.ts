export type Role = "admin" | "project_manager" | "developer";

export type ProjectStatus = "Planned" | "Active" | "On Hold" | "Completed";

export type TaskPriority = "Low" | "Medium" | "High" | "Critical";

export type TaskStatus = "Pending" | "In Progress" | "In Review" | "Completed";

export type ActivityActionType =
  | "created"
  | "status_change"
  | "assignment_change"
  | "comment_added"
  | "updated";

export interface User {
  id: string;
  name: string;
  email: string;
  password: string;
  role: Role;
  title: string;
  isActive: boolean;
  createdAt: string;
}

export type SafeUser = Omit<User, "password">;

export interface Project {
  id: string;
  code: string;
  name: string;
  description: string;
  status: ProjectStatus;
  projectManagerId: string;
  developerIds: string[];
  startDate: string;
  endDate: string;
  createdAt: string;
  updatedAt: string;
}

export interface Task {
  id: string;
  title: string;
  description: string;
  projectId: string;
  assigneeId: string;
  createdById: string;
  priority: TaskPriority;
  status: TaskStatus;
  startDate: string;
  dueDate: string;
  createdAt: string;
  updatedAt: string;
}

export interface Comment {
  id: string;
  taskId: string;
  authorId: string;
  content: string;
  createdAt: string;
}

export interface ActivityLog {
  id: string;
  taskId: string;
  actorId: string;
  actionType: ActivityActionType;
  details: string;
  createdAt: string;
}

export interface AuthSession {
  token: string;
  userId: string;
  role: Role;
  issuedAt: string;
}
