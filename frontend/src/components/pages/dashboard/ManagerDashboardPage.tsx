"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useApp } from "@/context/AppContext";
import { getVisibleProjects, getVisibleTasks } from "@/lib/permissions";
import { formatShortDate } from "@/lib/analytics";
import { DashboardOverview } from "@/components/pages/dashboard/DashboardOverview";
import {
  AlertBanner,
  Button,
  Card,
  EmptyState,
  PriorityBadge,
  TaskStatusBadge,
} from "@/components/ui/Primitives";
import { CheckSquareIcon } from "@/components/ui/Icons";

export default function ProjectManagerDashboardPage() {
  const { currentUser, projects, tasks, users, dashboardStats, updateTask } =
    useApp();
  const [feedback, setFeedback] = useState<string | null>(null);

  if (!currentUser) return null;

  const myProjects = getVisibleProjects(currentUser, projects);
  const myTasks = getVisibleTasks(currentUser, tasks, projects);
  const reviewQueue = myTasks.filter((t) => t.status === "In Review");

  const handleReviewDecision = async (
    taskId: string,
    nextStatus: "Completed" | "In Progress"
  ) => {
    const res = await updateTask(taskId, { status: nextStatus });
    if (res.ok) {
      setFeedback(
        nextStatus === "Completed"
          ? `Approved ${taskId} and marked Completed.`
          : `Sent ${taskId} back to In Progress.`
      );
    }
  };

  return (
    <div className="space-y-6">
      <DashboardOverview
        heading="Project Manager Dashboard"
        subheading="Track assigned projects, developer workload, and completed tasks awaiting review."
        projects={myProjects}
        tasks={myTasks}
        users={users}
        backendStats={dashboardStats}
        showProjectProgress
        showTeamWorkload
        actionsSlot={
          <Link href="/tasks">
            <Button>
              <CheckSquareIcon className="w-4 h-4" />
              Manage Tasks
            </Button>
          </Link>
        }
      />

      <Card className="p-5">
        <div className="mb-4 flex items-center justify-between">
          <div>
            <h3 className="text-base font-semibold text-slate-900">
              Tasks Awaiting Your Review ({reviewQueue.length})
            </h3>
            <p className="text-xs text-slate-500">
              Review developer submissions and approve completion or request changes.
            </p>
          </div>
          <Link
            href="/tasks"
            className="text-xs font-semibold text-indigo-600 hover:text-indigo-500"
          >
            Go to Task Board
          </Link>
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

        {reviewQueue.length === 0 ? (
          <EmptyState
            title="No tasks pending review"
            description="Developer submissions marked In Review will appear here."
          />
        ) : (
          <div className="divide-y divide-slate-100">
            {reviewQueue.map((task) => {
              const proj = myProjects.find((p) => p.id === task.projectId);
              const dev = users.find((u) => u.id === task.assigneeId);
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
                      <PriorityBadge priority={task.priority} />
                      <TaskStatusBadge status={task.status} />
                    </div>
                    <p className="mt-1 text-xs text-slate-500">
                      {proj?.name ?? "Project"} • Submitted by{" "}
                      {dev?.name ?? "Developer"} • Due{" "}
                      {formatShortDate(task.dueDate)}
                    </p>
                  </div>

                  <div className="flex shrink-0 items-center gap-2">
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() => handleReviewDecision(task.id, "In Progress")}
                    >
                      Request Changes
                    </Button>
                    <Button
                      size="sm"
                      onClick={() => handleReviewDecision(task.id, "Completed")}
                    >
                      Approve & Complete
                    </Button>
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
