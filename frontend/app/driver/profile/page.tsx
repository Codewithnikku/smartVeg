"use client";

import { Truck } from "lucide-react";
import { useEffect, useState } from "react";

import { Card, CardHeader, LoadingBlock } from "@/components/ui/primitives";
import { driverService } from "@/services";
import { useAuthStore } from "@/store/auth";
import type { Driver } from "@/types";

export default function DriverProfilePage() {
  const user = useAuthStore((s) => s.user);
  const [driver, setDriver] = useState<Driver | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    driverService
      .me()
      .then(setDriver)
      .catch(() => undefined)
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <LoadingBlock label="Loading profile..." />;

  return (
    <div className="mx-auto max-w-2xl">
      <h1 className="text-2xl font-bold text-ink">Profile</h1>
      <p className="mt-1 text-sm text-muted">Your driver account and assigned vehicle.</p>

      <div className="mt-6 space-y-6">
        <Card>
          <CardHeader title="Account" />
          <dl className="grid gap-4 p-5 sm:grid-cols-2">
            <Field label="Name" value={user?.name} />
            <Field label="Email" value={user?.email} />
            <Field label="Phone" value={user?.phone} />
          </dl>
        </Card>

        <Card>
          <CardHeader title="Vehicle" />
          <div className="flex items-center gap-4 p-5">
            <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary-light text-primary-dark">
              <Truck className="h-5 w-5" />
            </span>
            <div>
              <p className="text-sm font-medium text-ink">
                {driver?.vehicle_registration || "No vehicle assigned"}
              </p>
              <p className="text-xs text-muted">
                {driver?.vehicle_registration
                  ? "Contact your administrator to change your assigned vehicle."
                  : "Ask your market administrator to assign a vehicle to you."}
              </p>
            </div>
          </div>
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
