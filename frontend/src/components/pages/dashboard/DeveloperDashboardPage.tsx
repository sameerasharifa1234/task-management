"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useApp } from "@/context/AppContext";
import { getVisibleProjects, getVisibleTasks } from "@/lib/permissions";
import { formatShortDate, isTaskOverdue } from "@/lib/analytics";
import { TaskStatus } from "@/types";
import { DashboardOverview } from "@/components/pages/dashboard/DashboardOverview";
import {
  AlertBanner,
  Button,
  Card,
  EmptyState,
  OverdueBadge,
  PriorityBadge,
  TaskStatusBadge,
} from "@/components/ui/Primitives";
import { CheckSquareIcon } from "@/components/ui/Icons";

export default function DeveloperDashboardPage() {
  const { currentUser, projects, tasks, users, dashboardStats, updateTask } =
    useApp();
  const [feedback, setFeedback] = useState<string | null>(null);

  if (!currentUser) return null;

  const myProjects = getVisibleProjects(currentUser, projects);
  const myTasks = getVisibleTasks(currentUser, tasks, projects);
  const activeQueue = myTasks.filter((t) => t.status !== "Completed");

  const handleStatusChange = async (taskId: string, status: TaskStatus) => {
    const res = await updateTask(taskId, { status });
    if (res.ok) {
      setFeedback(`Updated ${taskId} status to ${status}.`);
    }
  };

  return (
    <div className="space-y-6">
      <DashboardOverview
        heading="Developer Dashboard"
        subheading="Your personal task progress, deadlines, and assigned project statistics."
        projects={myProjects}
        tasks={myTasks}
        users={users}
        backendStats={dashboardStats}
        showProjectProgress
        showTeamWorkload={false}
        actionsSlot={
          <Link href="/tasks">
            <Button>
              <CheckSquareIcon className="w-4 h-4" />
              View My Tasks
            </Button>
          </Link>
        }
      />

      <Card className="p-5">
        <div className="mb-4 flex items-center justify-between">
          <div>
            <h3 className="text-base font-semibold text-slate-900">
              My Active Work Queue ({activeQueue.length})
            </h3>
            <p className="text-xs text-slate-500">
              Quickly start work or submit finished tasks for Project Manager review.
            </p>
          </div>
        </div>

        {feedback && (
          <div className="mb-4">
            <AlertBanner
              variant="success"
              message={feedback}
              onDismiss={() => setFeedback(null)}
            />
          </div>
        )}

        {activeQueue.length === 0 ? (
          <EmptyState
            title="No active tasks"
            description="All your assigned tasks are currently completed."
          />
        ) : (
          <div className="divide-y divide-slate-100">
            {activeQueue.map((task) => {
              const proj = myProjects.find((p) => p.id === task.projectId);
              const overdue = isTaskOverdue(task);
              return (
                <div
                  key={task.id}
                  className="flex flex-col gap-3 py-3.5 sm:flex-row sm:items-center sm:justify-between"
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
                      <PriorityBadge priority={task.priority} />
                      <TaskStatusBadge status={task.status} />
                    </div>
                    <p className="mt-1 text-xs text-slate-500">
                      {proj?.name ?? "Project"} • Due{" "}
                      {formatShortDate(task.dueDate)}
                    </p>
                  </div>

                  <div className="flex shrink-0 items-center gap-2">
                    {task.status === "Pending" && (
                      <Button
                        size="sm"
                        variant="secondary"
                        onClick={() => handleStatusChange(task.id, "In Progress")}
                      >
                        Start Task
                      </Button>
                    )}
                    {task.status === "In Progress" && (
                      <Button
                        size="sm"
                        onClick={() => handleStatusChange(task.id, "In Review")}
                      >
                        Submit for Review
                      </Button>
                    )}
                    {task.status === "In Review" && (
                      <span className="text-xs font-medium text-amber-600">
                        Awaiting PM review
                      </span>
                    )}
                    <Link href={`/tasks/${task.id}`}>
                      <Button size="sm" variant="ghost">
                        Details
                      </Button>
                    </Link>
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
