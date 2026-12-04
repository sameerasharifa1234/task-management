"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useApp } from "@/context/AppContext";
import {
  formatDateTime,
  formatShortDate,
  isTaskOverdue,
} from "@/lib/analytics";
import {
  canCommentOnTask,
  canEditTaskDetails,
  canViewTask,
  getAllowedStatusTransitions,
} from "@/lib/permissions";
import { TaskStatus } from "@/types";
import {
  AlertBanner,
  Button,
  Card,
  EmptyState,
  inputClassName,
  LoadingScreen,
  OverdueBadge,
  PriorityBadge,
  RoleBadge,
  TaskStatusBadge,
} from "@/components/ui/Primitives";
import {
  ActivityIcon,
  ChevronLeftIcon,
  MessageSquareIcon,
  ShieldAlertIcon,
} from "@/components/ui/Icons";

export default function TaskDetailsPage() {
  const params = useParams<{ id: string }>();
  const {
    currentUser,
    projects,
    tasks,
    users,
    comments,
    activityLogs,
    fetchTaskById,
    loadTaskDiscussion,
    updateTask,
    addComment,
  } = useApp();

  const [commentBody, setCommentBody] = useState("");
  const [commentError, setCommentError] = useState<string | null>(null);
  const [statusFeedback, setStatusFeedback] = useState<{
    variant: "success" | "error";
    message: string;
  } | null>(null);
  const [loadingTask, setLoadingTask] = useState(false);

  const task = tasks.find((t) => t.id === params.id);

  useEffect(() => {
    if (!currentUser) return;
    let active = true;
    const load = async () => {
      if (!task) {
        setLoadingTask(true);
        await fetchTaskById(params.id);
        if (active) setLoadingTask(false);
      }
      await loadTaskDiscussion(params.id);
    };
    void load();
    return () => {
      active = false;
    };
  }, [currentUser, task, params.id, fetchTaskById, loadTaskDiscussion]);

  if (!currentUser) return null;
  if (loadingTask && !task) {
    return <LoadingScreen label="Loading task details..." />;
  }

  if (!task) {
    return (
      <Card className="p-8 text-center">
        <h1 className="text-lg font-bold text-slate-900">Task Not Found</h1>
        <p className="mt-1 text-sm text-slate-500">
          The requested task ID does not exist or has been deleted.
        </p>
        <div className="mt-4">
          <Link href="/tasks">
            <Button variant="secondary">Back to Tasks</Button>
          </Link>
        </div>
      </Card>
    );
  }

  if (!canViewTask(currentUser, task, projects)) {
    return (
      <Card className="mx-auto mt-8 max-w-md border-rose-200 p-8 text-center">
        <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-rose-50 text-rose-600">
          <ShieldAlertIcon className="w-6 h-6" />
        </div>
        <h1 className="mt-3 text-lg font-bold text-slate-900">
          403 — Unauthorized Task Access
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          You cannot view or modify another user&apos;s private task.
        </p>
        <div className="mt-5">
          <Link href="/tasks">
            <Button>Return to My Tasks</Button>
          </Link>
        </div>
      </Card>
    );
  }

  const project = projects.find((p) => p.id === task.projectId);
  const assignee = users.find((u) => u.id === task.assigneeId);
  const creator = users.find((u) => u.id === task.createdById);
  const overdue = isTaskOverdue(task);
  const allowedStatuses = getAllowedStatusTransitions(
    currentUser,
    task,
    projects
  );
  const canReassign = canEditTaskDetails(currentUser, task, projects);
  const canComment = canCommentOnTask(currentUser, task, projects);
  const developers = users.filter((u) => u.role === "developer" && u.isActive);

  const taskComments = comments
    .filter((c) => c.taskId === task.id)
    .sort((a, b) => a.createdAt.localeCompare(b.createdAt));

  const taskLogs = activityLogs
    .filter((l) => l.taskId === task.id)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));

  const handleStatusUpdate = async (nextStatus: TaskStatus) => {
    const res = await updateTask(task.id, { status: nextStatus });
    if (!res.ok) {
      setStatusFeedback({
        variant: "error",
        message: res.error ?? "Status update failed.",
      });
    } else {
      setStatusFeedback({
        variant: "success",
        message: `Task status updated to ${nextStatus}.`,
      });
    }
  };

  const handleAssigneeUpdate = async (nextAssigneeId: string) => {
    const res = await updateTask(task.id, { assigneeId: nextAssigneeId });
    if (!res.ok) {
      setStatusFeedback({
        variant: "error",
        message: res.error ?? "Reassignment failed.",
      });
    } else {
      setStatusFeedback({
        variant: "success",
        message: "Task assignee updated and logged in activity history.",
      });
    }
  };

  const handleCommentSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setCommentError(null);
    if (!commentBody.trim()) {
      setCommentError("Please enter a comment or progress update.");
      return;
    }
    const res = await addComment(task.id, commentBody);
    if (!res.ok) {
      setCommentError(res.error ?? "Unable to post comment.");
      return;
    }
    setCommentBody("");
  };

  return (
    <div className="space-y-6">
      <div>
        <Link
          href="/tasks"
          className="inline-flex items-center gap-1 text-xs font-semibold text-slate-500 hover:text-indigo-600"
        >
          <ChevronLeftIcon className="w-4 h-4" />
          Back to Tasks
        </Link>

        <div className="mt-3 flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded bg-slate-200 px-2 py-0.5 font-mono text-xs font-semibold text-slate-800">
                {task.id}
              </span>
              <PriorityBadge priority={task.priority} />
              <TaskStatusBadge status={task.status} />
              {overdue && <OverdueBadge />}
            </div>
            <h1 className="mt-2 text-2xl font-bold text-slate-900">
              {task.title}
            </h1>
          </div>

          {currentUser.role === "developer" &&
            task.status === "In Progress" && (
              <Button onClick={() => handleStatusUpdate("In Review")}>
                Submit Completed Task for Review
              </Button>
            )}

          {(currentUser.role === "project_manager" ||
            currentUser.role === "admin") &&
            task.status === "In Review" && (
              <div className="flex gap-2">
                <Button
                  variant="secondary"
                  onClick={() => handleStatusUpdate("In Progress")}
                >
                  Request Changes
                </Button>
                <Button onClick={() => handleStatusUpdate("Completed")}>
                  Approve & Mark Completed
                </Button>
              </div>
            )}
        </div>
      </div>

      {statusFeedback && (
        <AlertBanner
          variant={statusFeedback.variant}
          message={statusFeedback.message}
          onDismiss={() => setStatusFeedback(null)}
        />
      )}

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Left Column: Description & Comments */}
        <div className="space-y-6 lg:col-span-8">
          <Card className="p-6">
            <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-500">
              Task Description
            </h2>
            <p className="mt-3 whitespace-pre-wrap text-sm leading-relaxed text-slate-700">
              {task.description}
            </p>
          </Card>

          <Card className="p-6">
            <div className="mb-4 flex items-center gap-2">
              <MessageSquareIcon className="w-4 h-4 text-indigo-600" />
              <h2 className="text-base font-semibold text-slate-900">
                Comments & Progress Updates ({taskComments.length})
              </h2>
            </div>

            {taskComments.length === 0 ? (
              <EmptyState
                title="No comments yet"
                description="Post a progress update, blocker, or review question below."
              />
            ) : (
              <div className="space-y-4">
                {taskComments.map((comment) => {
                  const author = users.find((u) => u.id === comment.authorId);
                  return (
                    <div
                      key={comment.id}
                      className="rounded-xl border border-slate-200 bg-slate-50/70 p-4"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-semibold text-slate-900">
                            {author?.name ?? "Unknown User"}
                          </span>
                          {author && <RoleBadge role={author.role} />}
                        </div>
                        <span className="text-xs text-slate-500">
                          {formatDateTime(comment.createdAt)}
                        </span>
                      </div>
                      <p className="mt-2 text-sm text-slate-700">
                        {comment.content}
                      </p>
                    </div>
                  );
                })}
              </div>
            )}

            {canComment && (
              <form onSubmit={handleCommentSubmit} className="mt-5 space-y-3">
                <label className="block text-sm font-medium text-slate-700">
                  Add a comment
                </label>
                <textarea
                  rows={3}
                  value={commentBody}
                  onChange={(e) => setCommentBody(e.target.value)}
                  placeholder="Share progress notes, review feedback, or blockers..."
                  className={inputClassName}
                />
                {commentError && (
                  <p className="text-xs text-rose-600">{commentError}</p>
                )}
                <div className="flex justify-end">
                  <Button type="submit">Post Comment</Button>
                </div>
              </form>
            )}
          </Card>
        </div>

        {/* Right Column: Metadata & Activity History */}
        <div className="space-y-6 lg:col-span-4">
          <Card className="p-5">
            <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-500">
              Task Details
            </h2>

            <div className="mt-4 space-y-4 text-sm">
              <div>
                <label className="block text-xs font-medium text-slate-500">
                  Status
                </label>
                {allowedStatuses.length > 1 ? (
                  <select
                    value={task.status}
                    onChange={(e) =>
                      handleStatusUpdate(e.target.value as TaskStatus)
                    }
                    className={`${inputClassName} mt-1`}
                  >
                    {allowedStatuses.map((st) => (
                      <option key={st} value={st}>
                        {st}
                      </option>
                    ))}
                  </select>
                ) : (
                  <div className="mt-1">
                    <TaskStatusBadge status={task.status} />
                  </div>
                )}
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-500">
                  Assigned Developer
                </label>
                {canReassign ? (
                  <select
                    value={task.assigneeId}
                    onChange={(e) => handleAssigneeUpdate(e.target.value)}
                    className={`${inputClassName} mt-1`}
                  >
                    {developers.map((dev) => (
                      <option key={dev.id} value={dev.id}>
                        {dev.name}
                      </option>
                    ))}
                  </select>
                ) : (
                  <p className="mt-1 font-medium text-slate-900">
                    {assignee?.name ?? "Unassigned"}
                  </p>
                )}
              </div>

              <dl className="space-y-2.5 border-t border-slate-100 pt-3 text-xs">
                <div className="flex justify-between gap-2">
                  <dt className="text-slate-500">Project</dt>
                  <dd className="font-semibold text-slate-900">
                    {project ? (
                      <Link
                        href={`/projects/${project.id}`}
                        className="text-indigo-600 hover:underline"
                      >
                        {project.code} — {project.name}
                      </Link>
                    ) : (
                      "—"
                    )}
                  </dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-slate-500">Created By</dt>
                  <dd className="font-medium text-slate-800">
                    {creator?.name ?? "System"}
                  </dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-slate-500">Start Date</dt>
                  <dd className="font-medium text-slate-800">
                    {formatShortDate(task.startDate)}
                  </dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-slate-500">Due Date</dt>
                  <dd
                    className={`font-semibold ${
                      overdue ? "text-rose-600" : "text-slate-800"
                    }`}
                  >
                    {formatShortDate(task.dueDate)}
                  </dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-slate-500">Created</dt>
                  <dd className="text-slate-700">
                    {formatDateTime(task.createdAt)}
                  </dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-slate-500">Last Updated</dt>
                  <dd className="text-slate-700">
                    {formatDateTime(task.updatedAt)}
                  </dd>
                </div>
              </dl>
            </div>
          </Card>

          <Card className="p-5">
            <div className="mb-4 flex items-center gap-2">
              <ActivityIcon className="w-4 h-4 text-indigo-600" />
              <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-500">
                Activity History
              </h2>
            </div>

            {taskLogs.length === 0 ? (
              <p className="text-xs text-slate-400">
                No activity recorded yet.
              </p>
            ) : (
              <ol className="relative space-y-4 border-l border-slate-200 pl-4">
                {taskLogs.map((log) => {
                  const actor = users.find((u) => u.id === log.actorId);
                  return (
                    <li key={log.id} className="relative">
                      <span className="absolute -left-5.25 top-1.5 h-2.5 w-2.5 rounded-full border-2 border-white bg-indigo-500" />
                      <p className="text-xs font-semibold text-slate-900">
                        {actor?.name ?? "System"}
                      </p>
                      <p className="mt-0.5 text-xs text-slate-600">
                        {log.details}
                      </p>
                      <p className="mt-0.5 text-[11px] text-slate-400">
                        {formatDateTime(log.createdAt)}
                      </p>
                    </li>
                  );
                })}
              </ol>
            )}
          </Card>
        </div>
      </div>
    </div>
  );
}
