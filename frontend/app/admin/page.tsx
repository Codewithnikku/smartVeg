"use client";

import {
  AlertCircle,
  Factory,
  FileText,
  Leaf,
  Recycle,
  Scale,
  Store,
  Truck,
} from "lucide-react";
import { useEffect, useState } from "react";

import { CategoryBarChart, RecoveryPieChart, TrendChart } from "@/components/charts";
import { StatCard } from "@/components/dashboard/StatCard";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { Card, CardHeader, EmptyState, LoadingBlock } from "@/components/ui/primitives";
import { formatDateTime, formatKg, formatNumber } from "@/lib/utils";
import { analyticsService, requestService } from "@/services";
import type {
  DashboardStats,
  EnvironmentalImpact,
  WasteAnalytics,
  WasteRequest,
} from "@/types";

export default function AdminDashboard() {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [waste, setWaste] = useState<WasteAnalytics | null>(null);
  const [impact, setImpact] = useState<EnvironmentalImpact | null>(null);
  const [recent, setRecent] = useState<WasteRequest[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      analyticsService.dashboard(),
      analyticsService.waste(14),
      analyticsService.environment(),
      requestService.list({ page_size: 5 }),
    ])
      .then(([statsData, wasteData, impactData, requests]) => {
        setStats(statsData);
        setWaste(wasteData);
        setImpact(impactData);
        setRecent(requests.items);
      })
      .catch(() => undefined)
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <LoadingBlock label="Loading analytics..." />;

  const recoveryData = impact
    ? [
        { name: "Recovered", value: impact.total_recovered_kg },
        { name: "Rejected", value: impact.total_rejected_kg },
      ].filter((d) => d.value > 0)
    : [];

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-ink">Admin Dashboard</h1>
        <p className="mt-1 text-sm text-muted">Manage operations and monitor system.</p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Total Users"
          value={formatNumber(stats?.total_distributors ?? 0)}
          icon={<Store className="h-5 w-5" />}
          tone="green"
        />
        <StatCard
          label="Active Vehicles"
          value={formatNumber(stats?.active_vehicles ?? 0)}
          icon={<Truck className="h-5 w-5" />}
          tone="blue"
        />
        <StatCard
          label="Facilities"
          value={formatNumber(stats?.processing_facilities ?? 0)}
          icon={<Factory className="h-5 w-5" />}
          tone="green"
        />
        <StatCard
          label="Pending Requests"
          value={formatNumber(stats?.pending_requests ?? 0)}
          icon={<AlertCircle className="h-5 w-5" />}
          tone="amber"
        />
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader title="Collection Overview" subtitle="Actual weight collected per day" />
          <div className="p-5">
            {waste && waste.daily.some((d) => d.value > 0) ? (
              <CategoryBarChart
                data={waste.daily.map((d) => ({ category: d.label, weight_kg: d.value }))}
                height={300}
              />
            ) : (
              <EmptyState title="No collection data yet" />
            )}
          </div>
        </Card>

        <Card>
          <CardHeader title="Recovery Impact" subtitle="Accepted vs rejected" />
          <div className="p-5">
            {recoveryData.length > 0 ? (
              <RecoveryPieChart data={recoveryData} height={260} />
            ) : (
              <EmptyState title="No processing data yet" />
            )}
          </div>
        </Card>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader
            title="Recent Requests"
            action={
              <a href="/admin/requests" className="text-sm font-medium text-primary hover:underline">
                View All
              </a>
            }
          />
          {recent.length === 0 ? (
            <EmptyState title="No requests yet" />
          ) : (
            <div className="overflow-x-auto">
              <table className="table-base">
                <thead>
                  <tr>
                    <th>Request</th>
                    <th>Type</th>
                    <th>Weight</th>
                    <th>Status</th>
                    <th>Date</th>
                  </tr>
                </thead>
                <tbody>
                  {recent.map((r) => (
                    <tr key={r.id} className="hover:bg-slate-50">
                      <td className="font-medium text-ink">{r.request_number}</td>
                      <td className="capitalize text-muted">{r.vegetable_type}</td>
                      <td className="text-muted">{formatKg(r.estimated_weight)}</td>
                      <td>
                        <StatusBadge status={r.status} />
                      </td>
                      <td className="text-muted">{formatDateTime(r.created_at)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>

        <Card>
          <CardHeader title="Environmental Impact" subtitle="Derived from recorded weights" />
          <dl className="grid grid-cols-2 gap-4 p-5">
            <Metric label="Waste collected" value={formatKg(impact?.total_collected_kg ?? 0)} icon={<Scale className="h-4 w-4" />} />
            <Metric label="Recovered" value={formatKg(impact?.total_recovered_kg ?? 0)} icon={<Recycle className="h-4 w-4" />} />
            <Metric label="CO₂ saved" value={formatKg(impact?.co2_saved_kg ?? 0)} icon={<Leaf className="h-4 w-4" />} />
            <Metric label="Landfill diversion" value={formatKg(impact?.landfill_diversion_kg ?? 0)} icon={<FileText className="h-4 w-4" />} />
          </dl>
        </Card>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader title="Waste Trend (last 14 days)" subtitle="Sum of actual collected weight" />
          <div className="p-5">
            {waste && waste.daily.some((d) => d.value > 0) ? (
              <TrendChart data={waste.daily} height={280} />
            ) : (
              <EmptyState title="No collection data yet" />
            )}
          </div>
        </Card>

        <Card>
          <CardHeader title="Waste by category" subtitle="Estimated weight per vegetable type" />
          <div className="p-5">
            {waste && waste.by_category.length > 0 ? (
              <CategoryBarChart data={waste.by_category} height={280} />
            ) : (
              <EmptyState title="No requests yet" />
            )}
          </div>
        </Card>
      </div>
    </div>
  );
}

function Metric({
  label,
  value,
  icon,
}: {
  label: string;
  value: string;
  icon?: React.ReactNode;
}) {
  return (
    <div className="rounded-xl border border-slate-100 bg-surface2 p-3">
      <div className="flex items-center gap-2 text-xs font-medium uppercase tracking-wide text-muted">
        {icon && <span className="text-primary">{icon}</span>}
        {label}
      </div>
      <dd className="mt-1 text-lg font-bold text-ink">{value}</dd>
    </div>
  );
}
