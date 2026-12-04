"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useApp } from "@/context/AppContext";
import { ROLE_DASHBOARD_PATH } from "@/lib/permissions";
import { isValidEmail, validateRequired } from "@/lib/validation";
import { Role } from "@/types";
import {
  AlertBanner,
  Button,
  Card,
  FormField,
  inputClassName,
  RoleBadge,
} from "@/components/ui/Primitives";
import { ArrowRightIcon } from "@/components/ui/Icons";

const DEMO_ACCOUNTS: Array<{
  role: Role;
  email: string;
  summary: string;
}> = [
  {
    role: "admin",
    email: "admin@appzeon.dev",
    summary: "Manage users, create/delete projects, assign PMs, view org analytics.",
  },
  {
    role: "project_manager",
    email: "priya.pm@appzeon.dev",
    summary: "Manage assigned project tasks, priorities, deadlines & review work.",
  },
  {
    role: "developer",
    email: "elena.dev@appzeon.dev",
    summary: "View assigned tasks, update progress, comment & submit for review.",
  },
];

export default function LoginPage() {
  const { currentUser, isHydrated, login, demoLogin } = useApp();
  const router = useRouter();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fieldErrors, setFieldErrors] = useState<{
    email?: string | null;
    password?: string | null;
  }>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (isHydrated && currentUser) {
      router.replace(ROLE_DASHBOARD_PATH[currentUser.role]);
    }
  }, [isHydrated, currentUser, router]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    const emailErr =
      validateRequired(email, "Email") ??
      (!isValidEmail(email) ? "Enter a valid email address." : null);
    const passwordErr = validateRequired(password, "Password");

    if (emailErr || passwordErr) {
      setFieldErrors({ email: emailErr, password: passwordErr });
      return;
    }

    setFieldErrors({});
    setSubmitting(true);
    const res = await login(email, password);
    setSubmitting(false);

    if (!res.ok || !res.data) {
      setFormError(res.error ?? "Unable to sign in.");
      return;
    }

    router.push(ROLE_DASHBOARD_PATH[res.data.role]);
  };

  const handleDemoSignIn = async (role: Role) => {
    setFormError(null);
    setSubmitting(true);
    const res = await demoLogin(role);
    setSubmitting(false);
    if (!res.ok || !res.data) {
      setFormError(res.error ?? "Demo login failed.");
      return;
    }
    router.push(ROLE_DASHBOARD_PATH[res.data.role]);
  };

  return (
    <div className="flex min-h-screen flex-col justify-center bg-slate-50 px-4 py-10 sm:px-6 lg:px-8">
      <div className="mx-auto w-full max-w-xl">
        <div className="mb-8 text-center">
          <div className="mx-auto mb-3 flex h-11 w-11 items-center justify-center rounded-xl bg-indigo-600 text-lg font-bold text-white shadow-sm">
            A
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            Appzeon Project & Task Platform
          </h1>
          <p className="mt-1.5 text-sm text-slate-500">
            Sign in to access your Admin, Project Manager, or Developer workspace.
          </p>
        </div>

        <div className="space-y-6">
          <Card className="p-6 sm:p-8">
            <h2 className="text-lg font-semibold text-slate-900">Sign in</h2>
            <p className="mt-1 text-sm text-slate-500">
              Enter your account credentials below.
            </p>

            {formError && (
              <div className="mt-4">
                <AlertBanner
                  variant="error"
                  message={formError}
                  onDismiss={() => setFormError(null)}
                />
              </div>
            )}

            <form onSubmit={handleSubmit} className="mt-5 space-y-4" noValidate>
              <FormField label="Email address" error={fieldErrors.email} required>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@appzeon.dev"
                  className={inputClassName}
                  autoComplete="email"
                />
              </FormField>

              <FormField label="Password" error={fieldErrors.password} required>
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  className={inputClassName}
                  autoComplete="current-password"
                />
              </FormField>

              <Button
                type="submit"
                className="w-full"
                size="lg"
                disabled={submitting}
              >
                {submitting ? "Signing in..." : "Sign in to Workspace"}
              </Button>
            </form>

            <p className="mt-5 text-center text-sm text-slate-500">
              Don&apos;t have an account?{" "}
              <Link
                href="/register"
                className="font-semibold text-indigo-600 hover:text-indigo-500"
              >
                Create an account
              </Link>
            </p>
          </Card>

          <div className="rounded-xl border border-slate-800 bg-slate-900 p-6 text-slate-100 shadow-xs">
            <h2 className="text-base font-semibold text-white">
              Quick Role Demo Access
            </h2>
            <p className="mt-1 text-xs text-slate-300">
              Launch any role immediately (demo password:{" "}
              <code className="rounded bg-slate-800 px-1.5 py-0.5 text-indigo-300">
                Password123!
              </code>
              )
            </p>

            <div className="mt-4 space-y-3">
              {DEMO_ACCOUNTS.map((acct) => (
                <button
                  key={acct.role}
                  type="button"
                  onClick={() => handleDemoSignIn(acct.role)}
                  className="group w-full rounded-xl border border-slate-700/80 bg-slate-800/80 p-3.5 text-left transition-colors hover:border-indigo-400 hover:bg-slate-800 cursor-pointer"
                >
                  <div className="flex items-center justify-between gap-2">
                    <RoleBadge role={acct.role} />
                    <ArrowRightIcon className="w-4 h-4 text-slate-400 transition-transform group-hover:translate-x-0.5 group-hover:text-white" />
                  </div>
                  <p className="mt-2 font-mono text-xs text-slate-200">
                    {acct.email}
                  </p>
                  <p className="mt-1 text-xs text-slate-400">{acct.summary}</p>
                </button>
              ))}
            </div>

            <p className="mt-5 text-[11px] text-slate-400">
              All analytics, task transitions, comments, and activity logs update
              live in your browser session.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
