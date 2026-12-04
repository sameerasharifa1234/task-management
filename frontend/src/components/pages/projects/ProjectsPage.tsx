"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { useApp } from "@/context/AppContext";
import { formatShortDate } from "@/lib/analytics";
import { canManageProjects, getVisibleProjects } from "@/lib/permissions";
import { validateDateRange, validateRequired } from "@/lib/validation";
import { Project, ProjectStatus } from "@/types";
import {
  AlertBanner,
  Button,
  Card,
  EmptyState,
  FormField,
  inputClassName,
  Modal,
  Pagination,
  ProjectStatusBadge,
} from "@/components/ui/Primitives";
import {
  CalendarIcon,
  EditIcon,
  PlusIcon,
  SearchIcon,
  TrashIcon,
  UsersIcon,
} from "@/components/ui/Icons";

const PAGE_SIZE = 6;

export default function ProjectsPage() {
  const {
    currentUser,
    projects,
    tasks,
    users,
    createProject,
    updateProject,
    deleteProject,
  } = useApp();

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | ProjectStatus>("all");
  const [page, setPage] = useState(1);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingProject, setEditingProject] = useState<Project | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Project | null>(null);

  const [code, setCode] = useState("");
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [status, setStatus] = useState<ProjectStatus>("Active");
  const [projectManagerId, setProjectManagerId] = useState("");
  const [developerIds, setDeveloperIds] = useState<string[]>([]);
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [errors, setErrors] = useState<Record<string, string | null>>({});
  const [banner, setBanner] = useState<{
    variant: "success" | "error";
    message: string;
  } | null>(null);

  const projectManagers = useMemo(
    () => users.filter((u) => u.role === "project_manager" && u.isActive),
    [users]
  );
  const developers = useMemo(
    () => users.filter((u) => u.role === "developer" && u.isActive),
    [users]
  );

  const visibleProjects = useMemo(() => {
    if (!currentUser) return [];
    const scoped = getVisibleProjects(currentUser, projects);
    const query = search.trim().toLowerCase();
    return scoped.filter((proj) => {
      const matchesStatus =
        statusFilter === "all" || proj.status === statusFilter;
      const matchesQuery =
        !query ||
        proj.name.toLowerCase().includes(query) ||
        proj.code.toLowerCase().includes(query) ||
        proj.description.toLowerCase().includes(query);
      return matchesStatus && matchesQuery;
    });
  }, [currentUser, projects, search, statusFilter]);

  if (!currentUser) return null;

  const isAdmin = canManageProjects(currentUser.role);
  const totalPages = Math.max(1, Math.ceil(visibleProjects.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const paginatedProjects = visibleProjects.slice(
    (safePage - 1) * PAGE_SIZE,
    safePage * PAGE_SIZE
  );

  const openCreateModal = () => {
    setEditingProject(null);
    setCode("");
    setName("");
    setDescription("");
    setStatus("Active");
    setProjectManagerId(projectManagers[0]?.id ?? "");
    setDeveloperIds([]);
    setStartDate(new Date().toISOString().slice(0, 10));
    setEndDate("");
    setErrors({});
    setModalOpen(true);
  };

  const openEditModal = (project: Project) => {
    setEditingProject(project);
    setCode(project.code);
    setName(project.name);
    setDescription(project.description);
    setStatus(project.status);
    setProjectManagerId(project.projectManagerId);
    setDeveloperIds(project.developerIds);
    setStartDate(project.startDate);
    setEndDate(project.endDate);
    setErrors({});
    setModalOpen(true);
  };

  const toggleDeveloper = (devId: string) => {
    setDeveloperIds((prev) =>
      prev.includes(devId) ? prev.filter((id) => id !== devId) : [...prev, devId]
    );
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const nextErrors: Record<string, string | null> = {
      code: validateRequired(code, "Project code"),
      name: validateRequired(name, "Project name"),
      description: validateRequired(description, "Description"),
      projectManagerId: validateRequired(projectManagerId, "Project Manager"),
      startDate: validateRequired(startDate, "Start date"),
      endDate:
        validateRequired(endDate, "End date") ??
        validateDateRange(startDate, endDate, "Start date", "End date"),
    };

    if (Object.values(nextErrors).some(Boolean)) {
      setErrors(nextErrors);
      return;
    }

    const res = editingProject
      ? await updateProject(editingProject.id, {
          code,
          name,
          description,
          status,
          projectManagerId,
          developerIds,
          startDate,
          endDate,
        })
      : await createProject({
          code,
          name,
          description,
          status,
          projectManagerId,
          developerIds,
          startDate,
          endDate,
        });

    if (!res.ok) {
      setErrors({ form: res.error ?? "Unable to save project." });
      return;
    }

    setModalOpen(false);
    setBanner({
      variant: "success",
      message: editingProject
        ? `Updated project "${name}".`
        : `Created project "${name}".`,
    });
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    const res = await deleteProject(deleteTarget.id);
    if (!res.ok) {
      setBanner({ variant: "error", message: res.error ?? "Delete failed." });
    } else {
      setBanner({
        variant: "success",
        message: `Deleted project "${deleteTarget.name}".`,
      });
    }
    setDeleteTarget(null);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Projects
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            {isAdmin
              ? "Create projects, assign Project Managers and developers, and track delivery timelines."
              : "View your assigned projects, team rosters, and milestone progress."}
          </p>
        </div>
        {isAdmin && (
          <Button onClick={openCreateModal}>
            <PlusIcon className="w-4 h-4" />
            New Project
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
        <div className="flex flex-col gap-3 border-b border-slate-200 p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative flex-1 sm:max-w-sm">
            <SearchIcon className="pointer-events-none absolute left-3 top-1/2 w-4 h-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Search projects by title, code, or summary..."
              className={`${inputClassName} pl-9`}
            />
          </div>

          <select
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value as "all" | ProjectStatus);
              setPage(1);
            }}
            className={`${inputClassName} sm:w-48`}
            aria-label="Filter projects by status"
          >
            <option value="all">All Statuses</option>
            <option value="Planned">Planned</option>
            <option value="Active">Active</option>
            <option value="On Hold">On Hold</option>
            <option value="Completed">Completed</option>
          </select>
        </div>

        {paginatedProjects.length === 0 ? (
          <div className="p-6">
            <EmptyState
              title="No projects found"
              description="No projects match your current filters or assignment scope."
            />
          </div>
        ) : (
          <div className="grid gap-4 p-4 md:grid-cols-2 lg:grid-cols-3">
            {paginatedProjects.map((project) => {
              const pm = users.find((u) => u.id === project.projectManagerId);
              const projectTasks = tasks.filter(
                (t) => t.projectId === project.id
              );
              const completedTasks = projectTasks.filter(
                (t) => t.status === "Completed"
              ).length;
              const pct =
                projectTasks.length > 0
                  ? Math.round((completedTasks / projectTasks.length) * 100)
                  : 0;

              return (
                <div
                  key={project.id}
                  className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-5 transition-shadow hover:shadow-md"
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <span className="rounded bg-indigo-50 px-2 py-0.5 font-mono text-xs font-semibold text-indigo-700">
                        {project.code}
                      </span>
                      <ProjectStatusBadge status={project.status} />
                    </div>

                    <Link
                      href={`/projects/${project.id}`}
                      className="mt-3 block text-base font-semibold text-slate-900 hover:text-indigo-600"
                    >
                      {project.name}
                    </Link>
                    <p className="mt-1.5 line-clamp-2 text-xs text-slate-500">
                      {project.description}
                    </p>

                    <div className="mt-4 space-y-1.5">
                      <div className="flex items-center justify-between text-xs">
                        <span className="text-slate-500">Task Progress</span>
                        <span className="font-semibold text-slate-800">
                          {completedTasks}/{projectTasks.length} ({pct}%)
                        </span>
                      </div>
                      <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                        <div
                          className="h-full rounded-full bg-indigo-600"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  </div>

                  <div className="mt-4 space-y-2 border-t border-slate-100 pt-3 text-xs text-slate-500">
                    <div className="flex items-center justify-between">
                      <span className="flex items-center gap-1.5">
                        <UsersIcon className="w-3.5 h-3.5" />
                        PM: {pm?.name ?? "Unassigned"}
                      </span>
                      <span>{project.developerIds.length} devs</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="flex items-center gap-1.5">
                        <CalendarIcon className="w-3.5 h-3.5" />
                        {formatShortDate(project.startDate)} –{" "}
                        {formatShortDate(project.endDate)}
                      </span>
                    </div>

                    <div className="flex items-center justify-between pt-2">
                      <Link
                        href={`/projects/${project.id}`}
                        className="font-semibold text-indigo-600 hover:text-indigo-500"
                      >
                        View details →
                      </Link>
                      {isAdmin && (
                        <div className="flex items-center gap-1">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => openEditModal(project)}
                            aria-label={`Edit ${project.name}`}
                          >
                            <EditIcon className="w-3.5 h-3.5" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => setDeleteTarget(project)}
                            aria-label={`Delete ${project.name}`}
                          >
                            <TrashIcon className="w-3.5 h-3.5 text-rose-600" />
                          </Button>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        <Pagination
          currentPage={safePage}
          totalPages={totalPages}
          totalItems={visibleProjects.length}
          pageSize={PAGE_SIZE}
          onPageChange={setPage}
        />
      </Card>

      {/* Create / Edit Project Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingProject ? "Edit Project" : "Create New Project"}
        description="Assign a Project Manager, developer team, and project dates."
        maxWidth="max-w-xl"
      >
        <form onSubmit={handleSave} className="space-y-4" noValidate>
          {errors.form && (
            <AlertBanner variant="error" message={errors.form} />
          )}

          <div className="grid gap-4 sm:grid-cols-3">
            <FormField label="Project code" error={errors.code} required>
              <input
                type="text"
                value={code}
                onChange={(e) => setCode(e.target.value)}
                placeholder="CORE-API"
                className={inputClassName}
              />
            </FormField>

            <div className="sm:col-span-2">
              <FormField label="Project name" error={errors.name} required>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Customer Identity Platform"
                  className={inputClassName}
                />
              </FormField>
            </div>
          </div>

          <FormField label="Description" error={errors.description} required>
            <textarea
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Outline project scope and deliverables..."
              className={inputClassName}
            />
          </FormField>

          <div className="grid gap-4 sm:grid-cols-2">
            <FormField label="Status" required>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as ProjectStatus)}
                className={inputClassName}
              >
                <option value="Planned">Planned</option>
                <option value="Active">Active</option>
                <option value="On Hold">On Hold</option>
                <option value="Completed">Completed</option>
              </select>
            </FormField>

            <FormField
              label="Project Manager"
              error={errors.projectManagerId}
              required
            >
              <select
                value={projectManagerId}
                onChange={(e) => setProjectManagerId(e.target.value)}
                className={inputClassName}
              >
                <option value="">Select manager...</option>
                {projectManagers.map((pm) => (
                  <option key={pm.id} value={pm.id}>
                    {pm.name} ({pm.title})
                  </option>
                ))}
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

            <FormField label="End date" error={errors.endDate} required>
              <input
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className={inputClassName}
              />
            </FormField>
          </div>

          <div className="space-y-2">
            <label className="block text-sm font-medium text-slate-700">
              Assigned Developers ({developerIds.length} selected)
            </label>
            <div className="grid max-h-36 gap-2 overflow-y-auto rounded-lg border border-slate-200 p-3 sm:grid-cols-2">
              {developers.map((dev) => (
                <label
                  key={dev.id}
                  className="flex cursor-pointer items-center gap-2 text-sm text-slate-700"
                >
                  <input
                    type="checkbox"
                    checked={developerIds.includes(dev.id)}
                    onChange={() => toggleDeveloper(dev.id)}
                    className="h-4 w-4 rounded border-slate-300 text-indigo-600"
                  />
                  <span className="truncate">{dev.name}</span>
                </label>
              ))}
            </div>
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
              {editingProject ? "Save Project" : "Create Project"}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Delete Project Modal */}
      <Modal
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        title="Delete Project"
        description="Deleting a project also deletes its associated tasks and activity logs."
        maxWidth="max-w-md"
      >
        <p className="text-sm text-slate-600">
          Are you sure you want to delete{" "}
          <span className="font-semibold text-slate-900">
            {deleteTarget?.name}
          </span>
          ?
        </p>
        <div className="mt-5 flex justify-end gap-2">
          <Button variant="secondary" onClick={() => setDeleteTarget(null)}>
            Cancel
          </Button>
          <Button variant="danger" onClick={handleDelete}>
            Delete Project
          </Button>
        </div>
      </Modal>
    </div>
  );
}
