"use client";

import React from "react";
import Link from "next/link";
import { useApp } from "@/context/AppContext";
import { DashboardOverview } from "@/components/pages/dashboard/DashboardOverview";
import { Button } from "@/components/ui/Primitives";
import { FolderKanbanIcon, UsersIcon } from "@/components/ui/Icons";

export default function AdminDashboardPage() {
  const { projects, tasks, users, dashboardStats } = useApp();

  return (
    <DashboardOverview
      heading="Administrator Dashboard"
      subheading="Organization-wide project delivery, team performance, and task statistics."
      projects={projects}
      tasks={tasks}
      users={users}
      backendStats={dashboardStats}
      showProjectProgress
      showTeamWorkload
      actionsSlot={
        <>
          <Link href="/users">
            <Button variant="secondary">
              <UsersIcon className="w-4 h-4" />
              Manage Users
            </Button>
          </Link>
          <Link href="/projects">
            <Button>
              <FolderKanbanIcon className="w-4 h-4" />
              Manage Projects
            </Button>
          </Link>
        </>
      }
    />
  );
}
