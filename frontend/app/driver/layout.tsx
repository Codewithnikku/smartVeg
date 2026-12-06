"use client";

import { DashboardShell } from "@/components/layout/DashboardShell";
import { ProtectedRoute } from "@/components/layout/ProtectedRoute";

export default function DriverLayout({ children }: { children: React.ReactNode }) {
  return (
    <ProtectedRoute roles={["driver"]}>
      <DashboardShell>{children}</DashboardShell>
    </ProtectedRoute>
  );
}
