"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useApp } from "@/context/AppContext";
import { healthApi } from "@/lib/api";
import {
  canAccessRoute,
  canManageUsers,
  ROLE_DASHBOARD_PATH,
} from "@/lib/permissions";
import {
  CheckSquareIcon,
  CloseIcon,
  FolderKanbanIcon,
  LayoutDashboardIcon,
  LogOutIcon,
  MenuIcon,
  ShieldAlertIcon,
  UserCircleIcon,
  UsersIcon,
} from "@/components/ui/Icons";
import { Button, LoadingScreen, RoleBadge } from "@/components/ui/Primitives";

export function AppShell({ children }: { children: React.ReactNode }) {
  const { currentUser, isHydrated, logout } = useApp();
  const pathname = usePathname();
  const router = useRouter();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [dbConnected, setDbConnected] = useState<boolean | null>(null);

  useEffect(() => {
    if (isHydrated && !currentUser) {
      router.replace("/login");
    }
  }, [isHydrated, currentUser, router]);

  useEffect(() => {
    let active = true;
    healthApi
      .check()
      .then((res) => {
        if (active) setDbConnected(res.database === "connected");
      })
      .catch(() => {
        if (active) setDbConnected(false);
      });
    return () => {
      active = false;
    };
  }, []);

  if (!isHydrated) {
    return <LoadingScreen label="Initializing Appzeon workspace..." />;
  }

  if (!currentUser) {
    return <LoadingScreen label="Redirecting to login..." />;
  }

  const dashboardHref = ROLE_DASHBOARD_PATH[currentUser.role];
  const hasRouteAccess = canAccessRoute(currentUser.role, pathname);

  const navItems = [
    {
      label: "Dashboard",
      href: dashboardHref,
      icon: LayoutDashboardIcon,
      matchPrefix: "/dashboard",
      visible: true,
    },
    {
      label: "Projects",
      href: "/projects",
      icon: FolderKanbanIcon,
      matchPrefix: "/projects",
      visible: true,
    },
    {
      label: "Tasks",
      href: "/tasks",
      icon: CheckSquareIcon,
      matchPrefix: "/tasks",
      visible: true,
    },
    {
      label: "Users",
      href: "/users",
      icon: UsersIcon,
      matchPrefix: "/users",
      visible: canManageUsers(currentUser.role),
    },
    {
      label: "Profile",
      href: "/profile",
      icon: UserCircleIcon,
      matchPrefix: "/profile",
      visible: true,
    },
  ].filter((item) => item.visible);

  const initials = currentUser.name
    .split(" ")
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  const handleLogout = () => {
    logout();
    router.push("/login");
  };

  const SidebarContent = (
    <div className="flex h-full flex-col justify-between overflow-hidden bg-slate-900 text-slate-100">
      <div className="flex min-h-0 flex-1 flex-col">
        <div className="flex shrink-0 items-center justify-between border-b border-slate-800 px-5 py-4">
          <Link
            href={dashboardHref}
            className="flex items-center gap-2.5"
            onClick={() => setMobileMenuOpen(false)}
          >
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-500 text-sm font-bold text-white">
              A
            </div>
            <div>
              <p className="text-sm font-bold tracking-tight text-white">
                Appzeon Tasks
              </p>
              <p className="text-[11px] text-slate-400">Team Workspace</p>
            </div>
          </Link>
          <button
            type="button"
            onClick={() => setMobileMenuOpen(false)}
            className="rounded-lg p-1 text-slate-400 hover:bg-slate-800 hover:text-white lg:hidden cursor-pointer"
            aria-label="Close navigation"
          >
            <CloseIcon className="w-5 h-5" />
          </button>
        </div>

        <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = pathname.startsWith(item.matchPrefix);
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileMenuOpen(false)}
                className={`app-sidebar-link ${
                  active
                    ? "app-sidebar-link-active"
                    : "app-sidebar-link-idle"
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>
      </div>

      <div className="shrink-0 space-y-3 border-t border-slate-800 p-4">
        <div className="flex items-center gap-3 rounded-lg bg-slate-800/70 px-3 py-2.5">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-indigo-500/20 text-xs font-bold text-indigo-300">
            {initials}
          </div>
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold text-white">
              {currentUser.name}
            </p>
            <p className="truncate text-xs text-slate-400">
              {currentUser.title}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={handleLogout}
          className="flex w-full items-center justify-center gap-1.5 rounded-lg bg-slate-800 px-3 py-2 text-xs font-medium text-slate-200 hover:bg-rose-600 hover:text-white cursor-pointer"
        >
          <LogOutIcon className="w-3.5 h-3.5" />
          Sign Out
        </button>
      </div>
    </div>
  );

  return (
    <div className="flex h-screen overflow-hidden bg-slate-50 text-slate-900">
      {/* Desktop Sidebar */}
      <aside className="hidden h-full w-64 shrink-0 lg:block">
        {SidebarContent}
      </aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-slate-900/60"
            onClick={() => setMobileMenuOpen(false)}
          />
          <div className="relative z-10 h-full w-64 max-w-[80vw]">
            {SidebarContent}
          </div>
        </div>
      )}

      {/* Main Content */}
      <div className="flex min-w-0 flex-1 flex-col overflow-y-auto">
        <header className="sticky top-0 z-30 flex items-center justify-between border-b border-slate-200 bg-white/95 px-4 py-3 backdrop-blur-xs sm:px-6">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="rounded-lg p-1.5 text-slate-600 hover:bg-slate-100 lg:hidden cursor-pointer"
              aria-label="Open menu"
            >
              <MenuIcon className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2.5">
              <span className="text-sm font-semibold text-slate-800">
                Project & Task Workspace
              </span>
              <RoleBadge role={currentUser.role} />
            </div>
          </div>

          <div className="flex items-center gap-3">
            {dbConnected !== null && (
              <span
                className={`hidden items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-medium md:inline-flex ${
                  dbConnected
                    ? "bg-emerald-50 text-emerald-700"
                    : "bg-rose-50 text-rose-700"
                }`}
              >
                <span
                  className={`h-1.5 w-1.5 rounded-full ${
                    dbConnected ? "bg-emerald-500" : "bg-rose-500"
                  }`}
                />
                {dbConnected ? "API & DB Connected" : "API Offline"}
              </span>
            )}
            <Link
              href="/profile"
              className="hidden text-xs font-medium text-slate-500 hover:text-indigo-600 sm:inline"
            >
              {currentUser.email}
            </Link>
            <Button
              variant="secondary"
              size="sm"
              onClick={handleLogout}
              className="hidden sm:inline-flex"
            >
              <LogOutIcon className="w-3.5 h-3.5" />
              Logout
            </Button>
          </div>
        </header>

        <main className="flex-1 px-4 py-6 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-7xl">
            {hasRouteAccess ? (
              children
            ) : (
              <div className="mx-auto mt-12 max-w-md rounded-2xl border border-rose-200 bg-white p-8 text-center shadow-xs">
                <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-rose-50 text-rose-600">
                  <ShieldAlertIcon className="w-6 h-6" />
                </div>
                <h1 className="mt-4 text-lg font-bold text-slate-900">
                  403 — Access Restricted
                </h1>
                <p className="mt-2 text-sm text-slate-500">
                  Your current role does not have permission to view this page.
                </p>
                <div className="mt-6">
                  <Button onClick={() => router.push(dashboardHref)}>
                    Return to My Dashboard
                  </Button>
                </div>
              </div>
            )}
          </div>
        </main>
      </div>
    </div>
  );
}
