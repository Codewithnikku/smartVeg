"use client";

import { CheckCircle2, MapPin, PackageCheck, Truck, Weight } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";

import { StatCard } from "@/components/dashboard/StatCard";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { Button, Card, CardHeader, EmptyState, LoadingBlock } from "@/components/ui/primitives";
import { formatKg, formatNumber } from "@/lib/utils";
import { collectionService, driverService, requestService } from "@/services";
import type { Collection, Driver, WasteRequest } from "@/types";

export default function DriverDashboard() {
  const [driver, setDriver] = useState<Driver | null>(null);
  const [requests, setRequests] = useState<WasteRequest[]>([]);
  const [collections, setCollections] = useState<Collection[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");

  useEffect(() => {
    Promise.all([
      driverService.me(),
      requestService.list({ page_size: 100 }),
      collectionService.list({ page_size: 100 }),
    ])
      .then(([driverData, requestData, collectionData]) => {
        setDriver(driverData);
        setRequests(requestData.items);
        setCollections(collectionData.items);
      })
      .catch((error: unknown) => {
        setLoadError(error instanceof Error ? error.message : "Unable to load your assignments.");
      })
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <LoadingBlock label="Loading your assignments..." />;

  const pendingPickup = collections.filter((c) => c.status === "pending");
  const delivered = collections.filter((c) => c.status === "delivered");
  const totalCollected = collections.reduce((sum, c) => sum + (c.actual_weight ?? 0), 0);

  return (
    <div>
      <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-ink">Driver Dashboard</h1>
          <p className="mt-1 text-sm text-muted">
            {driver?.vehicle_registration
              ? `Assigned to vehicle ${driver.vehicle_registration}`
              : "No vehicle assigned yet — contact your administrator."}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link href="/driver/assigned">
            <Button variant="secondary">
              <Truck className="h-4 w-4" /> Assigned pickups
            </Button>
          </Link>
          <Link href="/driver/route">
            <Button>
              <MapPin className="h-4 w-4" /> Open my route
            </Button>
          </Link>
        </div>
      </div>

      {loadError && (
        <Card className="mb-6 border-red-200">
          <p className="p-5 text-sm text-red-700">{loadError}</p>
        </Card>
      )}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Assigned stops"
          value={formatNumber(requests.length)}
          icon={<Truck className="h-5 w-5" />}
          tone="blue"
        />
        <StatCard
          label="Pending pickups"
          value={formatNumber(pendingPickup.length)}
          icon={<Weight className="h-5 w-5" />}
          tone="amber"
        />
        <StatCard
          label="Delivered"
          value={formatNumber(delivered.length)}
          icon={<CheckCircle2 className="h-5 w-5" />}
          tone="green"
        />
        <StatCard
          label="Weight collected"
          value={formatKg(totalCollected)}
          icon={<PackageCheck className="h-5 w-5" />}
          tone="green"
        />
      </div>

      <Card className="mt-6">
        <CardHeader
          title="Stops to collect"
          subtitle="Requests assigned to your vehicle"
          action={
            <Link href="/driver/assigned" className="text-sm font-medium text-primary hover:underline">
              View all assignments
            </Link>
          }
        />
        {requests.length === 0 ? (
          <EmptyState
            title="No stops assigned"
            description="You will see pickup stops here once an administrator assigns a batch to your vehicle."
          />
        ) : (
          <div className="divide-y divide-slate-50">
            {requests.slice(0, 6).map((request) => (
              <div key={request.id} className="flex items-center justify-between gap-4 px-5 py-3.5">
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-ink">
                    {request.vegetable_type}
                    <span className="ml-2 text-xs text-muted">{request.request_number}</span>
                  </p>
                  <p className="text-xs text-muted">
                    {request.stall_number ? `Stall ${request.stall_number} · ` : ""}
                    {formatKg(request.estimated_weight)}
                  </p>
                </div>
                <StatusBadge status={request.status} />
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
}
