"use client";

import { useEffect, useState } from "react";

import { Card, CardHeader, LoadingBlock } from "@/components/ui/primitives";
import { useAuthStore } from "@/store/auth";
import { authService } from "@/services";
import type { User } from "@/types";

export default function FacilityProfilePage() {
  const user = useAuthStore((s) => s.user);
  const [profile, setProfile] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    authService
      .me()
      .then(setProfile)
      .catch(() => undefined)
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <LoadingBlock label="Loading profile..." />;

  return (
    <div className="mx-auto max-w-2xl">
      <h1 className="text-2xl font-bold text-ink">Settings</h1>
      <p className="mt-1 text-sm text-muted">Your facility operator account details.</p>

      <div className="mt-6 space-y-6">
        <Card>
          <CardHeader title="Account" />
          <dl className="grid gap-4 p-5 sm:grid-cols-2">
            <Field label="Name" value={profile?.name ?? user?.name} />
            <Field label="Email" value={profile?.email ?? user?.email} />
            <Field label="Phone" value={profile?.phone ?? user?.phone} />
            <Field label="Role" value={profile?.role ?? user?.role} />
          </dl>
        </Card>
      </div>
    </div>
  );
}

function Field({ label, value }: { label: string; value?: string | null }) {
  return (
    <div>
      <dt className="text-xs font-medium uppercase tracking-wide text-muted">{label}</dt>
      <dd className="mt-0.5 text-sm text-ink">{value || "—"}</dd>
    </div>
  );
}
