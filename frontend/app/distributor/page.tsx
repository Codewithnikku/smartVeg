"use client";

import {
  Clock,
  Leaf,
  PlusCircle,
  Recycle,
  Scale,
  Truck,
} from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";

import { TrendChart } from "@/components/charts";
import { StatCard } from "@/components/dashboard/StatCard";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { Button, Card, CardHeader, EmptyState, LoadingBlock } from "@/components/ui/primitives";
import { formatDateTime, formatKg, formatNumber } from "@/lib/utils";
import { analyticsService, requestService } from "@/services";
import type { WasteRequest } from "@/types";

interface DistributorStats {
  total_requests: number;
  total_registered_kg: number;
  pending_requests: number;
  completed_collections: number;
  total_collected_kg: number;
  by_category: { category: string; weight_kg: number; count: number }[];
}

const ACTIVITY_ICONS: Record<string, React.ReactNode> = {
  submitted: <PlusCircle className="h-4 w-4" />,
  verified: <Leaf className="h-4 w-4" />,
  assigned: <Truck className="h-4 w-4" />,
  collected: <Recycle className="h-4 w-4" />,
  processed: <Recycle className="h-4 w-4" />,
  rejected: <Clock className="h-4 w-4" />,
};

export default function DistributorDashboard() {
  const [stats, setStats] = useState<DistributorStats | null>(null);
  const [recent, setRecent] = useState<WasteRequest[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([analyticsService.distributor(), requestService.list({ page_size: 5 })])
      .then(([statsData, requests]) => {
        setStats(statsData);
        setRecent(requests.items);
      })
      .catch(() => undefined)
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <LoadingBlock label="Loading your dashboard..." />;

  const registered = stats?.total_registered_kg ?? 0;
  const collected = stats?.total_collected_kg ?? 0;
  const recoveryRate = registered > 0 ? (collected / registered) * 100 : 0;

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-ink">Dashboard</h1>
        <p className="mt-1 text-sm text-muted">Here&apos;s what&apos;s happening with your waste collection.</p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Total Waste"
          value={formatKg(registered)}
          icon={<Scale className="h-5 w-5" />}
          tone="green"
        />
        <StatCard
          label="Collections"
          value={formatNumber(stats?.completed_collections ?? 0)}
          icon={<Truck className="h-5 w-5" />}
          tone="blue"
        />
        <StatCard
          label="Recovery Rate"
          value={`${formatNumber(recoveryRate, 1)}%`}
          icon={<Recycle className="h-5 w-5" />}
          tone="green"
        />
        <StatCard
          label="Pending"
          value={formatNumber(stats?.pending_requests ?? 0)}
          hint="Submitted, verified or assigned"
          icon={<Clock className="h-5 w-5" />}
          tone="amber"
        />
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-5">
        <Card className="lg:col-span-3">
          <CardHeader
            title="Waste Trend"
            action={
              <select className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm text-ink focus:outline-none focus:ring-2 focus:ring-primary/20">
                <option>This Month</option>
                <option>Last 7 days</option>
                <option>This Year</option>
              </select>
            }
          />
          <div className="p-5">
            {stats && stats.by_category.length > 0 ? (
              <TrendChart
                data={stats.by_category.map((c) => ({ label: c.category, value: c.weight_kg }))}
                height={280}
              />
            ) : (
              <EmptyState title="No collection data yet" description="Register waste to see the trend." />
            )}
          </div>
        </Card>

        <Card className="lg:col-span-2">
          <CardHeader
            title="Recent Activity"
            action={
              <Link href="/distributor/requests" className="text-sm font-medium text-primary hover:underline">
                View All
              </Link>
            }
          />
          {recent.length === 0 ? (
            <EmptyState
              title="No requests yet"
              description="Register your first batch of vegetable waste to get started."
              icon={<Leaf className="h-5 w-5" />}
              action={
                <Link href="/distributor/new">
                  <Button size="sm">Register waste</Button>
                </Link>
              }
            />
          ) : (
            <ul className="divide-y divide-slate-50">
              {recent.map((request) => (
                <li key={request.id} className="flex items-center gap-3 px-5 py-3.5">
                  <span className="flex h-9 w-9 flex-none items-center justify-center rounded-full bg-primary-light text-primary-dark">
                    {ACTIVITY_ICONS[request.status] ?? <Leaf className="h-4 w-4" />}
                  </span>
                  <div className="min-w-0 flex-1">
                    <Link
                      href={`/distributor/requests/${request.id}`}
                      className="block truncate text-sm font-medium text-ink hover:text-primary"
                    >
                      {request.request_number} · {request.vegetable_type}
                    </Link>
                    <p className="text-xs text-muted">{formatDateTime(request.created_at)}</p>
                  </div>
                  <StatusBadge status={request.status} />
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>
    </div>
  );
}
