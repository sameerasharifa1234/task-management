"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useApp } from "@/context/AppContext";
import { formatShortDate, isTaskOverdue } from "@/lib/analytics";
import { canViewProject, canViewTask } from "@/lib/permissions";
import {
  Button,
  Card,
  EmptyState,
  LoadingScreen,
  OverdueBadge,
  PriorityBadge,
  ProjectStatusBadge,
  RoleBadge,
  TaskStatusBadge,
} from "@/components/ui/Primitives";
import {
  CalendarIcon,
  ChevronLeftIcon,
  ShieldAlertIcon,
} from "@/components/ui/Icons";

export default function ProjectDetailPage() {
  const params = useParams<{ id: string }>();
  const { currentUser, projects, tasks, users, fetchProjectById } = useApp();
  const [loadingProject, setLoadingProject] = useState(false);

  const project = projects.find((p) => p.id === params.id);

  useEffect(() => {
    if (!currentUser || project) return;
    let active = true;
    const load = async () => {
      setLoadingProject(true);
      await fetchProjectById(params.id);
      if (active) setLoadingProject(false);
    };
    void load();
    return () => {
      active = false;
    };
  }, [currentUser, project, params.id, fetchProjectById]);

  if (!currentUser) return null;
  if (loadingProject && !project) {
    return <LoadingScreen label="Loading project details..." />;
  }

  if (!project) {
    return (
      <Card className="p-8 text-center">
        <h1 className="text-lg font-bold text-slate-900">Project Not Found</h1>
        <p className="mt-1 text-sm text-slate-500">
          The requested project does not exist or was deleted.
        </p>
        <div className="mt-4">
          <Link href="/projects">
            <Button variant="secondary">Back to Projects</Button>
          </Link>
        </div>
      </Card>
    );
  }

  if (!canViewProject(currentUser, project)) {
    return (
      <Card className="mx-auto mt-8 max-w-md border-rose-200 p-8 text-center">
        <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-rose-50 text-rose-600">
          <ShieldAlertIcon className="w-6 h-6" />
        </div>
        <h1 className="mt-3 text-lg font-bold text-slate-900">
          Unauthorized Project Access
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          You are not assigned to this project.
        </p>
        <div className="mt-5">
          <Link href="/projects">
            <Button>Return to My Projects</Button>
          </Link>
        </div>
      </Card>
    );
  }

  const pm = users.find((u) => u.id === project.projectManagerId);
  const assignedDevs = users.filter((u) => project.developerIds.includes(u.id));
  const projectTasks = tasks.filter(
    (t) => t.projectId === project.id && canViewTask(currentUser, t, projects)
  );
  const completedCount = projectTasks.filter(
    (t) => t.status === "Completed"
  ).length;
  const pct =
    projectTasks.length > 0
      ? Math.round((completedCount / projectTasks.length) * 100)
      : 0;

  return (
    <div className="space-y-6">
      <div>
        <Link
          href="/projects"
          className="inline-flex items-center gap-1 text-xs font-semibold text-slate-500 hover:text-indigo-600"
        >
          <ChevronLeftIcon className="w-4 h-4" />
          Back to Projects
        </Link>
        <div className="mt-3 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="flex items-center gap-2.5">
              <span className="rounded bg-indigo-50 px-2 py-0.5 font-mono text-xs font-semibold text-indigo-700">
                {project.code}
              </span>
              <ProjectStatusBadge status={project.status} />
            </div>
            <h1 className="mt-2 text-2xl font-bold text-slate-900">
              {project.name}
            </h1>
          </div>

          <Link href="/tasks">
            <Button variant="secondary">Open Task Board</Button>
          </Link>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="p-5 lg:col-span-2">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-500">
            Project Overview
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-slate-700">
            {project.description}
          </p>

          <div className="mt-5 grid gap-4 border-t border-slate-100 pt-4 sm:grid-cols-3">
            <div>
              <p className="text-xs text-slate-500">Timeline</p>
              <p className="mt-1 flex items-center gap-1.5 text-sm font-medium text-slate-900">
                <CalendarIcon className="w-4 h-4 text-slate-400" />
                {formatShortDate(project.startDate)} –{" "}
                {formatShortDate(project.endDate)}
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-500">Visible Tasks</p>
              <p className="mt-1 text-sm font-semibold text-slate-900">
                {completedCount} / {projectTasks.length} completed
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-500">Completion Rate</p>
              <p className="mt-1 text-sm font-semibold text-indigo-600">
                {pct}%
              </p>
            </div>
          </div>
        </Card>

        <Card className="p-5">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-500">
            Assigned Team
          </h2>
          <div className="mt-3 space-y-3">
            <div className="rounded-lg bg-slate-50 p-3">
              <p className="text-xs text-slate-500">Project Manager</p>
              <div className="mt-1 flex items-center justify-between">
                <span className="text-sm font-semibold text-slate-900">
                  {pm?.name ?? "Unassigned"}
                </span>
                {pm && <RoleBadge role={pm.role} />}
              </div>
            </div>

            <div>
              <p className="mb-2 text-xs text-slate-500">
                Developers ({assignedDevs.length})
              </p>
              {assignedDevs.length === 0 ? (
                <p className="text-xs text-slate-400">No developers assigned.</p>
              ) : (
                <ul className="space-y-2">
                  {assignedDevs.map((dev) => (
                    <li
                      key={dev.id}
                      className="flex items-center justify-between text-sm"
                    >
                      <span className="font-medium text-slate-800">
                        {dev.name}
                      </span>
                      <span className="text-xs text-slate-500">{dev.title}</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </Card>
      </div>

      <Card className="p-5">
        <h2 className="mb-4 text-base font-semibold text-slate-900">
          Project Tasks ({projectTasks.length})
        </h2>
        {projectTasks.length === 0 ? (
          <EmptyState
            title="No tasks in this project"
            description="Tasks assigned to you or created for this project will appear here."
          />
        ) : (
          <div className="divide-y divide-slate-100">
            {projectTasks.map((task) => {
              const assignee = users.find((u) => u.id === task.assigneeId);
              const overdue = isTaskOverdue(task);
              return (
                <div
                  key={task.id}
                  className="flex flex-col gap-2 py-3 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-xs font-semibold text-slate-500">
                        {task.id}
                      </span>
                      <Link
                        href={`/tasks/${task.id}`}
                        className="text-sm font-semibold text-slate-900 hover:text-indigo-600"
                      >
                        {task.title}
                      </Link>
                      {overdue && <OverdueBadge />}
                    </div>
                    <p className="mt-0.5 text-xs text-slate-500">
                      Assignee: {assignee?.name ?? "Unassigned"} • Due{" "}
                      {formatShortDate(task.dueDate)}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <PriorityBadge priority={task.priority} />
                    <TaskStatusBadge status={task.status} />
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </Card>
    </div>
  );
}
