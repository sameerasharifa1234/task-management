"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { useApp } from "@/context/AppContext";
import { formatShortDate, isTaskOverdue } from "@/lib/analytics";
import {
  canDeleteTask,
  canEditTaskDetails,
  canManageProjectTasks,
  getAllowedStatusTransitions,
  getVisibleProjects,
  getVisibleTasks,
} from "@/lib/permissions";
import { validateDateRange, validateRequired } from "@/lib/validation";
import { Task, TaskPriority, TaskStatus } from "@/types";
import {
  AlertBanner,
  Button,
  Card,
  EmptyState,
  FormField,
  inputClassName,
  Modal,
  OverdueBadge,
  Pagination,
  PriorityBadge,
  TaskStatusBadge,
} from "@/components/ui/Primitives";
import {
  ArrowUpDownIcon,
  EditIcon,
  PlusIcon,
  SearchIcon,
  TrashIcon,
} from "@/components/ui/Icons";

const PAGE_SIZE = 6;

export default function TasksPage() {
  const {
    currentUser,
    projects,
    tasks,
    users,
    createTask,
    updateTask,
    deleteTask,
  } = useApp();

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | TaskStatus>("all");
  const [priorityFilter, setPriorityFilter] = useState<"all" | TaskPriority>(
    "all"
  );
  const [overdueOnly, setOverdueOnly] = useState(false);
  const [sortOrder, setSortOrder] = useState<"asc" | "desc">("asc");
  const [page, setPage] = useState(1);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<Task | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Task | null>(null);

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [projectId, setProjectId] = useState("");
  const [assigneeId, setAssigneeId] = useState("");
  const [priority, setPriority] = useState<TaskPriority>("Medium");
  const [status, setStatus] = useState<TaskStatus>("Pending");
  const [startDate, setStartDate] = useState("");
  const [dueDate, setDueDate] = useState("");
  const [errors, setErrors] = useState<Record<string, string | null>>({});
  const [banner, setBanner] = useState<{
    variant: "success" | "error";
    message: string;
  } | null>(null);

  const manageableProjects = useMemo(() => {
    if (!currentUser) return [];
    return getVisibleProjects(currentUser, projects).filter((proj) =>
      canManageProjectTasks(currentUser, proj)
    );
  }, [currentUser, projects]);

  const activeDevelopers = useMemo(
    () => users.filter((u) => u.role === "developer" && u.isActive),
    [users]
  );

  const filteredTasks = useMemo(() => {
    if (!currentUser) return [];
    const scoped = getVisibleTasks(currentUser, tasks, projects);
    const query = search.trim().toLowerCase();

    const filtered = scoped.filter((task) => {
      const matchesQuery =
        !query ||
        task.title.toLowerCase().includes(query) ||
        task.id.toLowerCase().includes(query);
      const matchesStatus =
        statusFilter === "all" || task.status === statusFilter;
      const matchesPriority =
        priorityFilter === "all" || task.priority === priorityFilter;
      const matchesOverdue = !overdueOnly || isTaskOverdue(task);
      return (
        matchesQuery && matchesStatus && matchesPriority && matchesOverdue
      );
    });

    return filtered.sort((a, b) =>
      sortOrder === "asc"
        ? a.dueDate.localeCompare(b.dueDate)
        : b.dueDate.localeCompare(a.dueDate)
    );
  }, [
    currentUser,
    tasks,
    projects,
    search,
    statusFilter,
    priorityFilter,
    overdueOnly,
    sortOrder,
  ]);

  if (!currentUser) return null;

  const totalPages = Math.max(1, Math.ceil(filteredTasks.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const paginatedTasks = filteredTasks.slice(
    (safePage - 1) * PAGE_SIZE,
    safePage * PAGE_SIZE
  );

  const projectForForm = projects.find((p) => p.id === projectId);
  const selectableDevelopers =
    projectForForm && projectForForm.developerIds.length > 0
      ? activeDevelopers.filter((d) =>
          projectForForm.developerIds.includes(d.id)
        )
      : activeDevelopers;

  const openCreateModal = () => {
    const defaultProj = manageableProjects[0];
    const defaultDevs =
      defaultProj && defaultProj.developerIds.length > 0
        ? activeDevelopers.filter((d) =>
            defaultProj.developerIds.includes(d.id)
          )
        : activeDevelopers;

    setEditingTask(null);
    setTitle("");
    setDescription("");
    setProjectId(defaultProj?.id ?? "");
    setAssigneeId(defaultDevs[0]?.id ?? "");
    setPriority("Medium");
    setStatus("Pending");
    setStartDate(new Date().toISOString().slice(0, 10));
    setDueDate("");
    setErrors({});
    setModalOpen(true);
  };

  const openEditModal = (task: Task) => {
    setEditingTask(task);
    setTitle(task.title);
    setDescription(task.description);
    setProjectId(task.projectId);
    setAssigneeId(task.assigneeId);
    setPriority(task.priority);
    setStatus(task.status);
    setStartDate(task.startDate);
    setDueDate(task.dueDate);
    setErrors({});
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const nextErrors: Record<string, string | null> = {
      title: validateRequired(title, "Task title"),
      description: validateRequired(description, "Description"),
      projectId: validateRequired(projectId, "Project"),
      assigneeId: validateRequired(assigneeId, "Assigned developer"),
      startDate: validateRequired(startDate, "Start date"),
      dueDate:
        validateRequired(dueDate, "Due date") ??
        validateDateRange(startDate, dueDate, "Start date", "Due date"),
    };

    if (Object.values(nextErrors).some(Boolean)) {
      setErrors(nextErrors);
      return;
    }

    const res = editingTask
      ? await updateTask(editingTask.id, {
          title,
          description,
          projectId,
          assigneeId,
          priority,
          status,
          startDate,
          dueDate,
        })
      : await createTask({
          title,
          description,
          projectId,
          assigneeId,
          priority,
          status,
          startDate,
          dueDate,
        });

    if (!res.ok) {
      setErrors({ form: res.error ?? "Unable to save task." });
      return;
    }

    setModalOpen(false);
    setBanner({
      variant: "success",
      message: editingTask
        ? `Updated ${editingTask.id}.`
        : `Created task "${title}".`,
    });
  };

  const handleInlineStatusChange = async (
    taskId: string,
    nextStatus: TaskStatus
  ) => {
    const res = await updateTask(taskId, { status: nextStatus });
    if (!res.ok) {
      setBanner({
        variant: "error",
        message: res.error ?? "Unable to update task status.",
      });
    } else {
      setBanner({
        variant: "success",
        message: `Updated ${taskId} to ${nextStatus}.`,
      });
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    const res = await deleteTask(deleteTarget.id);
    if (!res.ok) {
      setBanner({
        variant: "error",
        message: res.error ?? "Unable to delete task.",
      });
    } else {
      setBanner({
        variant: "success",
        message: `Deleted task ${deleteTarget.id}.`,
      });
    }
    setDeleteTarget(null);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Tasks
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            {currentUser.role === "developer"
              ? "View your assigned tasks, update progress, and submit work for review."
              : "Create, assign, prioritize, and track task progress across projects."}
          </p>
        </div>

        {manageableProjects.length > 0 && (
          <Button onClick={openCreateModal}>
            <PlusIcon className="w-4 h-4" />
            Create Task
          </Button>
        )}
      </div>

      {banner && (
        <AlertBanner
          variant={banner.variant}
          message={banner.message}
          onDismiss={() => setBanner(null)}
        />
      )}

      <Card>
        <div className="grid gap-3 border-b border-slate-200 p-4 md:grid-cols-12 md:items-center">
          <div className="relative md:col-span-4">
            <SearchIcon className="pointer-events-none absolute left-3 top-1/2 w-4 h-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Search tasks by title or ID..."
              className={`${inputClassName} pl-9`}
            />
          </div>

          <div className="md:col-span-2">
            <select
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value as "all" | TaskStatus);
                setPage(1);
              }}
              className={inputClassName}
              aria-label="Filter by status"
            >
              <option value="all">All Statuses</option>
              <option value="Pending">Pending</option>
              <option value="In Progress">In Progress</option>
              <option value="In Review">In Review</option>
              <option value="Completed">Completed</option>
            </select>
          </div>

          <div className="md:col-span-2">
            <select
              value={priorityFilter}
              onChange={(e) => {
                setPriorityFilter(e.target.value as "all" | TaskPriority);
                setPage(1);
              }}
              className={inputClassName}
              aria-label="Filter by priority"
            >
              <option value="all">All Priorities</option>
              <option value="Low">Low</option>
              <option value="Medium">Medium</option>
              <option value="High">High</option>
              <option value="Critical">Critical</option>
            </select>
          </div>

          <div className="flex items-center justify-between gap-2 md:col-span-4 md:justify-end">
            <label className="flex cursor-pointer items-center gap-1.5 text-xs font-medium text-slate-700">
              <input
                type="checkbox"
                checked={overdueOnly}
                onChange={(e) => {
                  setOverdueOnly(e.target.checked);
                  setPage(1);
                }}
                className="h-4 w-4 rounded border-slate-300 text-rose-600"
              />
              Overdue only
            </label>

            <Button
              variant="secondary"
              size="sm"
              onClick={() =>
                setSortOrder((prev) => (prev === "asc" ? "desc" : "asc"))
              }
            >
              <ArrowUpDownIcon className="w-3.5 h-3.5" />
              Due Date ({sortOrder === "asc" ? "Earliest" : "Latest"})
            </Button>
          </div>
        </div>

        {paginatedTasks.length === 0 ? (
          <div className="p-6">
            <EmptyState
              title="No matching tasks"
              description="Adjust your search, status, or priority filters to see tasks."
            />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                <tr>
                  <th className="px-4 py-3 font-medium">Task</th>
                  <th className="px-4 py-3 font-medium">Project</th>
                  <th className="px-4 py-3 font-medium">Assignee</th>
                  <th className="px-4 py-3 font-medium">Priority</th>
                  <th className="px-4 py-3 font-medium">Status</th>
                  <th className="px-4 py-3 font-medium">Due Date</th>
                  <th className="px-4 py-3 text-right font-medium">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {paginatedTasks.map((task) => {
                  const project = projects.find((p) => p.id === task.projectId);
                  const assignee = users.find((u) => u.id === task.assigneeId);
                  const overdue = isTaskOverdue(task);
                  const allowedTransitions = getAllowedStatusTransitions(
                    currentUser,
                    task,
                    projects
                  );
                  const canEdit = canEditTaskDetails(
                    currentUser,
                    task,
                    projects
                  );
                  const canRemove = canDeleteTask(currentUser, task, projects);

                  return (
                    <tr
                      key={task.id}
                      className={
                        overdue
                          ? "bg-rose-50/40 hover:bg-rose-50/70"
                          : "hover:bg-slate-50/70"
                      }
                    >
                      <td className="px-4 py-3.5">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-mono text-xs font-semibold text-slate-500">
                            {task.id}
                          </span>
                          <Link
                            href={`/tasks/${task.id}`}
                            className="font-semibold text-slate-900 hover:text-indigo-600"
                          >
                            {task.title}
                          </Link>
                          {overdue && <OverdueBadge />}
                        </div>
                      </td>
                      <td className="px-4 py-3.5 text-xs font-medium text-slate-600">
                        {project ? (
                          <Link
                            href={`/projects/${project.id}`}
                            className="hover:text-indigo-600"
                          >
                            {project.code}
                          </Link>
                        ) : (
                          "—"
                        )}
                      </td>
                      <td className="px-4 py-3.5 text-xs text-slate-700">
                        {assignee?.name ?? "Unassigned"}
                      </td>
                      <td className="px-4 py-3.5">
                        <PriorityBadge priority={task.priority} />
                      </td>
                      <td className="px-4 py-3.5">
                        {allowedTransitions.length > 1 ? (
                          <select
                            value={task.status}
                            onChange={(e) =>
                              handleInlineStatusChange(
                                task.id,
                                e.target.value as TaskStatus
                              )
                            }
                            aria-label={`Change status for ${task.id}`}
                            className="rounded-lg border border-slate-300 bg-white px-2 py-1 text-xs font-medium text-slate-800 focus:border-indigo-500 focus:outline-none"
                          >
                            {allowedTransitions.map((st) => (
                              <option key={st} value={st}>
                                {st}
                              </option>
                            ))}
                          </select>
                        ) : (
                          <TaskStatusBadge status={task.status} />
                        )}
                      </td>
                      <td className="px-4 py-3.5 text-xs">
                        <span
                          className={
                            overdue
                              ? "font-semibold text-rose-600"
                              : "text-slate-600"
                          }
                        >
                          {formatShortDate(task.dueDate)}
                        </span>
                      </td>
                      <td className="px-4 py-3.5 text-right">
                        <div className="inline-flex items-center gap-1">
                          <Link href={`/tasks/${task.id}`}>
                            <Button variant="ghost" size="sm">
                              View
                            </Button>
                          </Link>
                          {canEdit && (
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => openEditModal(task)}
                              aria-label={`Edit ${task.id}`}
                            >
                              <EditIcon className="w-4 h-4" />
                            </Button>
                          )}
                          {canRemove && (
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => setDeleteTarget(task)}
                              aria-label={`Delete ${task.id}`}
                            >
                              <TrashIcon className="w-4 h-4 text-rose-600" />
                            </Button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        <Pagination
          currentPage={safePage}
          totalPages={totalPages}
          totalItems={filteredTasks.length}
          pageSize={PAGE_SIZE}
          onPageChange={setPage}
        />
      </Card>

      {/* Create / Edit Task Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingTask ? `Edit Task (${editingTask.id})` : "Create New Task"}
        description="Set priority, assign a developer, and schedule task deadlines."
        maxWidth="max-w-xl"
      >
        <form onSubmit={handleSave} className="space-y-4" noValidate>
          {errors.form && (
            <AlertBanner variant="error" message={errors.form} />
          )}

          <FormField label="Task title" error={errors.title} required>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Implement role permission middleware"
              className={inputClassName}
            />
          </FormField>

          <FormField label="Description" error={errors.description} required>
            <textarea
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Acceptance criteria and implementation notes..."
              className={inputClassName}
            />
          </FormField>

          <div className="grid gap-4 sm:grid-cols-2">
            <FormField label="Project" error={errors.projectId} required>
              <select
                value={projectId}
                onChange={(e) => setProjectId(e.target.value)}
                className={inputClassName}
              >
                <option value="">Select project...</option>
                {manageableProjects.map((proj) => (
                  <option key={proj.id} value={proj.id}>
                    {proj.code} — {proj.name}
                  </option>
                ))}
              </select>
            </FormField>

            <FormField
              label="Assigned developer"
              error={errors.assigneeId}
              required
            >
              <select
                value={assigneeId}
                onChange={(e) => setAssigneeId(e.target.value)}
                className={inputClassName}
              >
                <option value="">Select developer...</option>
                {selectableDevelopers.map((dev) => (
                  <option key={dev.id} value={dev.id}>
                    {dev.name}
                  </option>
                ))}
              </select>
            </FormField>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <FormField label="Priority" required>
              <select
                value={priority}
                onChange={(e) => setPriority(e.target.value as TaskPriority)}
                className={inputClassName}
              >
                <option value="Low">Low</option>
                <option value="Medium">Medium</option>
                <option value="High">High</option>
                <option value="Critical">Critical</option>
              </select>
            </FormField>

            <FormField label="Status" required>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as TaskStatus)}
                className={inputClassName}
              >
                <option value="Pending">Pending</option>
                <option value="In Progress">In Progress</option>
                <option value="In Review">In Review</option>
                <option value="Completed">Completed</option>
              </select>
            </FormField>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <FormField label="Start date" error={errors.startDate} required>
              <input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className={inputClassName}
              />
            </FormField>

            <FormField label="Due date" error={errors.dueDate} required>
              <input
                type="date"
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
                className={inputClassName}
              />
            </FormField>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button
              type="button"
              variant="secondary"
              onClick={() => setModalOpen(false)}
            >
              Cancel
            </Button>
            <Button type="submit">
              {editingTask ? "Save Changes" : "Create Task"}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Delete Task Confirmation Modal */}
      <Modal
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        title="Delete Task"
        description="This removes the task along with its comments and activity log."
        maxWidth="max-w-md"
      >
        <p className="text-sm text-slate-600">
          Are you sure you want to delete{" "}
          <span className="font-semibold text-slate-900">
            {deleteTarget?.id}: {deleteTarget?.title}
          </span>
          ?
        </p>
        <div className="mt-5 flex justify-end gap-2">
          <Button variant="secondary" onClick={() => setDeleteTarget(null)}>
            Cancel
          </Button>
          <Button variant="danger" onClick={handleConfirmDelete}>
            Delete Task
          </Button>
        </div>
      </Modal>
    </div>
  );
}
