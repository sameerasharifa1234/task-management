"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useApp } from "@/context/AppContext";
import { ROLE_DASHBOARD_PATH } from "@/lib/permissions";
import { LoadingScreen } from "@/components/ui/Primitives";

export default function DashboardRedirectPage() {
  const { currentUser, isHydrated } = useApp();
  const router = useRouter();

  useEffect(() => {
    if (!isHydrated || !currentUser) return;
    router.replace(ROLE_DASHBOARD_PATH[currentUser.role]);
  }, [isHydrated, currentUser, router]);

  return <LoadingScreen label="Opening your dashboard..." />;
}
