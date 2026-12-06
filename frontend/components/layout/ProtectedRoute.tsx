"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";

import { LoadingBlock } from "@/components/ui/primitives";
import { ROLE_HOME } from "@/lib/roles";
import { useAuthStore } from "@/store/auth";
import type { UserRole } from "@/types";

export function ProtectedRoute({
  roles,
  children,
}: {
  roles: UserRole[];
  children: React.ReactNode;
}) {
  const router = useRouter();
  const { user, initialized, fetchMe } = useAuthStore();

  useEffect(() => {
    if (!initialized) {
      fetchMe();
    }
  }, [initialized, fetchMe]);

  useEffect(() => {
    if (initialized && !user) {
      router.replace("/login");
    } else if (initialized && user && !roles.includes(user.role)) {
      router.replace(ROLE_HOME[user.role]);
    }
  }, [initialized, user, roles, router]);

  if (!initialized || !user || !roles.includes(user.role)) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-surface">
        <LoadingBlock label="Checking your access..." />
      </div>
    );
  }

  return <>{children}</>;
}
