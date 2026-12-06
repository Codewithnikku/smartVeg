"use client";

import { DashboardShell } from "@/components/layout/DashboardShell";
import { ProtectedRoute } from "@/components/layout/ProtectedRoute";

export default function DistributorLayout({ children }: { children: React.ReactNode }) {
  return (
    <ProtectedRoute roles={["distributor"]}>
      <DashboardShell>{children}</DashboardShell>
    </ProtectedRoute>
  );
}
