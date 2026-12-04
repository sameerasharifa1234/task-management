"use client";

import React, { useState } from "react";
import { useApp } from "@/context/AppContext";
import { formatShortDate } from "@/lib/analytics";
import { getVisibleProjects, getVisibleTasks } from "@/lib/permissions";
import { validateMinLength, validateRequired } from "@/lib/validation";
import {
  AlertBanner,
  Button,
  Card,
  FormField,
  inputClassName,
  RoleBadge,
} from "@/components/ui/Primitives";

export default function ProfilePage() {
  const { currentUser, projects, tasks, updateProfile } = useApp();

  const [name, setName] = useState(currentUser?.name ?? "");
  const [title, setTitle] = useState(currentUser?.title ?? "");
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [errors, setErrors] = useState<Record<string, string | null>>({});
  const [feedback, setFeedback] = useState<{
    variant: "success" | "error";
    message: string;
  } | null>(null);

  if (!currentUser) return null;

  const visibleProjects = getVisibleProjects(currentUser, projects);
  const visibleTasks = getVisibleTasks(currentUser, tasks, projects);
  const completedCount = visibleTasks.filter(
    (t) => t.status === "Completed"
  ).length;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);

    const nextErrors: Record<string, string | null> = {
      name: validateRequired(name, "Full name"),
      title: validateRequired(title, "Job title"),
    };

    if (newPassword || currentPassword || confirmPassword) {
      nextErrors.currentPassword = validateRequired(
        currentPassword,
        "Current password"
      );
      nextErrors.newPassword =
        validateRequired(newPassword, "New password") ??
        validateMinLength(newPassword, 8, "New password");
      nextErrors.confirmPassword =
        confirmPassword !== newPassword ? "New passwords do not match." : null;
    }

    if (Object.values(nextErrors).some(Boolean)) {
      setErrors(nextErrors);
      return;
    }

    setErrors({});
    const res = await updateProfile({
      name,
      title,
      currentPassword: newPassword ? currentPassword : undefined,
      newPassword: newPassword ? newPassword : undefined,
    });

    if (!res.ok) {
      setFeedback({
        variant: "error",
        message: res.error ?? "Unable to update profile.",
      });
      return;
    }

    setCurrentPassword("");
    setNewPassword("");
    setConfirmPassword("");
    setFeedback({
      variant: "success",
      message: "Profile updated successfully.",
    });
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">
          My Profile
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          View your account summary, role permissions, and update credentials.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        <Card className="p-6 lg:col-span-4">
          <div className="flex flex-col items-center text-center">
            <div className="flex h-16 w-16 items-center justify-center rounded-full bg-indigo-100 text-xl font-bold text-indigo-700">
              {currentUser.name
                .split(" ")
                .map((p) => p[0])
                .join("")
                .slice(0, 2)
                .toUpperCase()}
            </div>
            <h2 className="mt-3 text-lg font-semibold text-slate-900">
              {currentUser.name}
            </h2>
            <p className="text-sm text-slate-500">{currentUser.title}</p>
            <div className="mt-2">
              <RoleBadge role={currentUser.role} />
            </div>
          </div>

          <dl className="mt-6 space-y-3 border-t border-slate-100 pt-5 text-sm">
            <div className="flex justify-between">
              <dt className="text-slate-500">Email</dt>
              <dd className="font-medium text-slate-900">{currentUser.email}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-slate-500">Joined</dt>
              <dd className="font-medium text-slate-900">
                {formatShortDate(currentUser.createdAt)}
              </dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-slate-500">Visible Projects</dt>
              <dd className="font-medium text-slate-900">
                {visibleProjects.length}
              </dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-slate-500">Tasks Completed</dt>
              <dd className="font-medium text-emerald-600">
                {completedCount} / {visibleTasks.length}
              </dd>
            </div>
          </dl>
        </Card>

        <Card className="p-6 lg:col-span-8">
          <h3 className="text-base font-semibold text-slate-900">
            Account Settings
          </h3>
          <p className="mt-1 text-xs text-slate-500">
            Leave password fields blank if you only want to update your display
            details.
          </p>

          {feedback && (
            <div className="mt-4">
              <AlertBanner
                variant={feedback.variant}
                message={feedback.message}
                onDismiss={() => setFeedback(null)}
              />
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-5 space-y-4" noValidate>
            <div className="grid gap-4 sm:grid-cols-2">
              <FormField label="Full name" error={errors.name} required>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className={inputClassName}
                />
              </FormField>

              <FormField label="Job title" error={errors.title} required>
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className={inputClassName}
                />
              </FormField>
            </div>

            <div className="border-t border-slate-100 pt-4">
              <h4 className="mb-3 text-sm font-semibold text-slate-800">
                Change Password (Optional)
              </h4>
              <div className="grid gap-4 sm:grid-cols-3">
                <FormField
                  label="Current password"
                  error={errors.currentPassword}
                >
                  <input
                    type="password"
                    value={currentPassword}
                    onChange={(e) => setCurrentPassword(e.target.value)}
                    className={inputClassName}
                  />
                </FormField>

                <FormField label="New password" error={errors.newPassword}>
                  <input
                    type="password"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    className={inputClassName}
                  />
                </FormField>

                <FormField
                  label="Confirm password"
                  error={errors.confirmPassword}
                >
                  <input
                    type="password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    className={inputClassName}
                  />
                </FormField>
              </div>
            </div>

            <div className="flex justify-end pt-2">
              <Button type="submit">Save Profile Changes</Button>
            </div>
          </form>
        </Card>
      </div>
    </div>
  );
}
