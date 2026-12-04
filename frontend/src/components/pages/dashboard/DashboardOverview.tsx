"use client";

import React from "react";
import Link from "next/link";
import {
  computeDashboardStats,
  DashboardStats,
  formatShortDate,
  isTaskOverdue,
} from "@/lib/analytics";
import { Project, SafeUser, Task } from "@/types";
import {
  DonutStatusChart,
  HorizontalBarChart,
  ProjectCompletionChart,
} from "@/components/charts/AnalyticsCharts";
import {
  AlertTriangleIcon,
  CheckCircleIcon,
  CheckSquareIcon,
  ClockIcon,
  FolderKanbanIcon,
} from "@/components/ui/Icons";
import {
  Card,
  EmptyState,
  OverdueBadge,
  PriorityBadge,
  TaskStatusBadge,
} from "@/components/ui/Primitives";

export function DashboardOverview({
  heading,
  subheading,
  projects,
  tasks,
  users,
  backendStats,
  showProjectProgress = true,
  showTeamWorkload = false,
  actionsSlot,
}: {
  heading: string;
  subheading: string;
  projects: Project[];
  tasks: Task[];
  users: SafeUser[];
  backendStats?: DashboardStats | null;
  showProjectProgress?: boolean;
  showTeamWorkload?: boolean;
  actionsSlot?: React.ReactNode;
}) {
  const stats = backendStats ?? computeDashboardStats(projects, tasks, users);

  const kpis = [
    {
      label: "Total Projects",
      value: stats.totalProjects,
      hint: `${stats.activeProjects} active`,
      icon: FolderKanbanIcon,
      tone: "text-indigo-600 bg-indigo-50",
    },
    {
      label: "Total Assigned Tasks",
      value: stats.totalTasks,
      hint: `${stats.inReviewTasks} awaiting review`,
      icon: CheckSquareIcon,
      tone: "text-sky-600 bg-sky-50",
    },
    {
      label: "Pending / In Progress",
      value: `${stats.pendingTasks} / ${stats.inProgressTasks}`,
      hint: "Pending vs active work",
      icon: ClockIcon,
      tone: "text-amber-600 bg-amber-50",
    },
    {
      label: "Completed Tasks",
      value: stats.completedTasks,
      hint: `${stats.completionPercentage}% completion rate`,
      icon: CheckCircleIcon,
      tone: "text-emerald-600 bg-emerald-50",
    },
    {
      label: "Overdue Tasks",
      value: stats.overdueTasks,
      hint: stats.overdueTasks > 0 ? "Needs attention" : "All on schedule",
      icon: AlertTriangleIcon,
      tone:
        stats.overdueTasks > 0
          ? "text-rose-600 bg-rose-50"
          : "text-slate-600 bg-slate-100",
    },
  ];

  const priorityTasks = [...tasks]
    .filter((t) => t.status !== "Completed")
    .sort((a, b) => a.dueDate.localeCompare(b.dueDate))
    .slice(0, 5);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            {heading}
          </h1>
          <p className="mt-1 text-sm text-slate-500">{subheading}</p>
        </div>
        {actionsSlot && <div className="flex flex-wrap gap-2">{actionsSlot}</div>}
      </div>

      {/* KPI Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        {kpis.map((kpi) => {
          const Icon = kpi.icon;
          return (
            <Card key={kpi.label} className="p-4">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-slate-500">
                  {kpi.label}
                </span>
                <span className={`rounded-lg p-2 ${kpi.tone}`}>
                  <Icon className="w-4 h-4" />
                </span>
              </div>
              <p className="mt-2 text-2xl font-bold text-slate-900">
                {kpi.value}
              </p>
              <p className="mt-1 text-xs text-slate-500">{kpi.hint}</p>
            </Card>
          );
        })}
      </div>

      {/* Charts */}
      <div className="grid gap-6 lg:grid-cols-2">
        <DonutStatusChart
          title="Task Status Distribution"
          subtitle="Live status breakdown across visible tasks"
          data={stats.statusDistribution}
          centerValue={`${stats.completionPercentage}%`}
          centerLabel="Completed"
        />

        <HorizontalBarChart
          title="Tasks by Priority"
          subtitle="Workload split across priority levels"
          data={stats.priorityDistribution}
        />
      </div>

      {/* Project Progress + Team Workload */}
      {(showProjectProgress || showTeamWorkload) && (
        <div
          className={`grid gap-6 ${
            showProjectProgress && showTeamWorkload ? "lg:grid-cols-2" : ""
          }`}
        >
          {showProjectProgress && (
            <ProjectCompletionChart
              title="Project Completion Progress"
              subtitle="Completed tasks vs total tasks per project"
              items={stats.projectProgress}
            />
          )}

          {showTeamWorkload && (
            <Card className="p-5">
              <div className="mb-4">
                <h3 className="text-base font-semibold text-slate-900">
                  Team Performance Overview
                </h3>
                <p className="text-xs text-slate-500">
                  Developer task load, completions, and overdue items
                </p>
              </div>
              {stats.teamWorkload.length === 0 ? (
                <p className="text-sm text-slate-400">
                  No developer task assignments recorded yet.
                </p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead>
                      <tr className="border-b border-slate-200 text-xs text-slate-500">
                        <th className="pb-2.5 font-medium">Developer</th>
                        <th className="pb-2.5 text-right font-medium">Assigned</th>
                        <th className="pb-2.5 text-right font-medium">Active</th>
                        <th className="pb-2.5 text-right font-medium">Done</th>
                        <th className="pb-2.5 text-right font-medium">Overdue</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {stats.teamWorkload.map((member) => (
                        <tr key={member.userId}>
                          <td className="py-2.5">
                            <p className="font-medium text-slate-900">
                              {member.name}
                            </p>
                            <p className="text-xs text-slate-500">
                              {member.title}
                            </p>
                          </td>
                          <td className="py-2.5 text-right font-medium">
                            {member.total}
                          </td>
                          <td className="py-2.5 text-right text-blue-600">
                            {member.inProgress}
                          </td>
                          <td className="py-2.5 text-right text-emerald-600">
                            {member.completed}
                          </td>
                          <td className="py-2.5 text-right">
                            <span
                              className={
                                member.overdue > 0
                                  ? "font-semibold text-rose-600"
                                  : "text-slate-400"
                              }
                            >
                              {member.overdue}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </Card>
          )}
        </div>
      )}

      {/* Upcoming & Overdue Tasks */}
      <Card className="p-5">
        <div className="mb-4 flex items-center justify-between">
          <div>
            <h3 className="text-base font-semibold text-slate-900">
              Upcoming & Overdue Deadlines
            </h3>
            <p className="text-xs text-slate-500">
              Next open tasks sorted by due date
            </p>
          </div>
          <Link
            href="/tasks"
            className="text-xs font-semibold text-indigo-600 hover:text-indigo-500"
          >
            View all tasks
          </Link>
        </div>

        {priorityTasks.length === 0 ? (
          <EmptyState
            title="All caught up!"
            description="There are no pending or in-progress tasks remaining."
          />
        ) : (
          <div className="divide-y divide-slate-100">
            {priorityTasks.map((task) => {
              const proj = projects.find((p) => p.id === task.projectId);
              const assignee = users.find((u) => u.id === task.assigneeId);
              const overdue = isTaskOverdue(task);
              return (
                <div
                  key={task.id}
                  className="flex flex-col gap-2 py-3 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-xs font-semibold text-slate-500">
                        {task.id}
                      </span>
                      <Link
                        href={`/tasks/${task.id}`}
                        className="truncate text-sm font-medium text-slate-900 hover:text-indigo-600"
                      >
                        {task.title}
                      </Link>
                      {overdue && <OverdueBadge />}
                    </div>
                    <p className="mt-0.5 text-xs text-slate-500">
                      {proj?.name ?? "Unknown Project"} • Assigned to{" "}
                      {assignee?.name ?? "Unassigned"} • Due{" "}
                      {formatShortDate(task.dueDate)}
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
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
