"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useApp } from "@/context/AppContext";
import { ROLE_DASHBOARD_PATH } from "@/lib/permissions";
import {
  isValidEmail,
  validateMinLength,
  validateRequired,
} from "@/lib/validation";
import { Role } from "@/types";
import {
  AlertBanner,
  Button,
  Card,
  FormField,
  inputClassName,
} from "@/components/ui/Primitives";

export default function RegisterPage() {
  const { currentUser, isHydrated, register } = useApp();
  const router = useRouter();

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [title, setTitle] = useState("");
  const [role, setRole] = useState<Role>("developer");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [errors, setErrors] = useState<Record<string, string | null>>({});
  const [formError, setFormError] = useState<string | null>(null);

  useEffect(() => {
    if (isHydrated && currentUser) {
      router.replace(ROLE_DASHBOARD_PATH[currentUser.role]);
    }
  }, [isHydrated, currentUser, router]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    const nextErrors: Record<string, string | null> = {
      name: validateRequired(name, "Full name"),
      email:
        validateRequired(email, "Email") ??
        (!isValidEmail(email) ? "Enter a valid email address." : null),
      password:
        validateRequired(password, "Password") ??
        validateMinLength(password, 8, "Password"),
      confirmPassword:
        confirmPassword !== password ? "Passwords do not match." : null,
    };

    if (Object.values(nextErrors).some(Boolean)) {
      setErrors(nextErrors);
      return;
    }

    setErrors({});
    const res = await register({ name, email, password, role, title });
    if (!res.ok || !res.data) {
      setFormError(res.error ?? "Registration failed.");
      return;
    }
    router.push(ROLE_DASHBOARD_PATH[res.data.role]);
  };

  return (
    <div className="flex min-h-screen flex-col justify-center bg-slate-50 px-4 py-10 sm:px-6">
      <div className="mx-auto w-full max-w-md">
        <div className="mb-6 text-center">
          <div className="mx-auto mb-3 flex h-11 w-11 items-center justify-center rounded-xl bg-indigo-600 text-lg font-bold text-white shadow-sm">
            A
          </div>
          <h1 className="text-2xl font-bold text-slate-900">
            Create your account
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Join the Appzeon Project & Task Management Platform.
          </p>
        </div>

        <Card className="p-6 sm:p-8">
          {formError && (
            <div className="mb-4">
              <AlertBanner
                variant="error"
                message={formError}
                onDismiss={() => setFormError(null)}
              />
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4" noValidate>
            <FormField label="Full name" error={errors.name} required>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Jane Doe"
                className={inputClassName}
              />
            </FormField>

            <FormField label="Work email" error={errors.email} required>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="jane@appzeon.dev"
                className={inputClassName}
              />
            </FormField>

            <div className="grid gap-4 sm:grid-cols-2">
              <FormField label="Role" required>
                <select
                  value={role}
                  onChange={(e) => setRole(e.target.value as Role)}
                  className={inputClassName}
                >
                  <option value="developer">Developer</option>
                  <option value="project_manager">Project Manager</option>
                  <option value="admin">Administrator</option>
                </select>
              </FormField>

              <FormField label="Job title">
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. Full Stack Engineer"
                  className={inputClassName}
                />
              </FormField>
            </div>

            <FormField label="Password" error={errors.password} required>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Minimum 8 characters"
                className={inputClassName}
              />
            </FormField>

            <FormField
              label="Confirm password"
              error={errors.confirmPassword}
              required
            >
              <input
                type="password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Re-enter password"
                className={inputClassName}
              />
            </FormField>

            <Button type="submit" className="w-full" size="lg">
              Register & Enter Workspace
            </Button>
          </form>

          <p className="mt-5 text-center text-sm text-slate-500">
            Already registered?{" "}
            <Link
              href="/login"
              className="font-semibold text-indigo-600 hover:text-indigo-500"
            >
              Sign in
            </Link>
          </p>
        </Card>
      </div>
    </div>
  );
}
