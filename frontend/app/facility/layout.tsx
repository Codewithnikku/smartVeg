"use client";

import { DashboardShell } from "@/components/layout/DashboardShell";
import { ProtectedRoute } from "@/components/layout/ProtectedRoute";

export default function FacilityLayout({ children }: { children: React.ReactNode }) {
  return (
    <ProtectedRoute roles={["facility_operator"]}>
      <DashboardShell>{children}</DashboardShell>
    </ProtectedRoute>
  );
}
