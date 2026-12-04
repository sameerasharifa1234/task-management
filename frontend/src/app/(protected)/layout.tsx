import React, { Suspense } from "react";
import { AppShell } from "@/components/layout/AppShell";
import { LoadingScreen } from "@/components/ui/Primitives";

export default function ProtectedLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <Suspense fallback={<LoadingScreen label="Loading workspace..." />}>
      <AppShell>{children}</AppShell>
    </Suspense>
  );
}
