"use client";

import { useEffect, useState } from "react";

import { CategoryBarChart, RecoveryPieChart, TrendChart } from "@/components/charts";
import { StatCard } from "@/components/dashboard/StatCard";
import { Card, CardHeader, EmptyState, LoadingBlock } from "@/components/ui/primitives";
import { formatKg } from "@/lib/utils";
import { analyticsService } from "@/services";
import type { EnvironmentalImpact, WasteAnalytics } from "@/types";

export default function AdminAnalyticsPage() {
  const [waste, setWaste] = useState<WasteAnalytics | null>(null);
  const [impact, setImpact] = useState<EnvironmentalImpact | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    Promise.all([analyticsService.waste(14), analyticsService.environment()])
      .then(([wasteData, impactData]) => {
        setWaste(wasteData);
        setImpact(impactData);
      })
      .catch((cause: unknown) => {
        setError(cause instanceof Error ? cause.message : "Unable to load analytics");
      })
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <LoadingBlock label="Loading analytics..." />;

  const categoryData =
    waste?.by_category.map(({ category, weight_kg }) => ({
      name: category.replaceAll("_", " "),
      value: weight_kg,
    })) ?? [];
  const recoveryData = [
    { name: "Recovered", value: impact?.total_recovered_kg ?? 0 },
    { name: "Rejected", value: impact?.total_rejected_kg ?? 0 },
  ].filter((item) => item.value > 0);
  const categoryTotal = categoryData.reduce((total, item) => total + item.value, 0);

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-ink">Analytics &amp; Reports</h1>
        <p className="mt-1 text-sm text-muted">
          Overview of vegetable waste, recovery and environmental impact.
        </p>
      </div>

      {error && (
        <div className="mb-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-5">
        <Card className="lg:col-span-3">
          <CardHeader
            title="Waste by Category"
            subtitle="Estimated request weight by vegetable type"
          />
          <div className="p-5">
            {categoryData.length > 0 ? (
              <RecoveryPieChart
                data={categoryData}
                height={300}
                centerLabel={formatKg(categoryTotal)}
              />
            ) : (
              <EmptyState title="No waste category data yet" />
            )}
          </div>
        </Card>

        <Card className="lg:col-span-2">
          <CardHeader title="Recovery Impact" subtitle="Recovered versus rejected material" />
          <div className="p-5">
            {recoveryData.length > 0 ? (
              <RecoveryPieChart
                data={recoveryData}
                height={210}
                centerLabel={formatKg(impact?.total_recovered_kg ?? 0)}
              />
            ) : (
              <EmptyState title="No processing data yet" />
            )}
            <div className="mt-4 grid grid-cols-2 gap-3">
              <StatCard
                label="Recovered"
                value={formatKg(impact?.total_recovered_kg ?? 0)}
                tone="green"
              />
              <StatCard
                label="CO₂ saved"
                value={formatKg(impact?.co2_saved_kg ?? 0)}
                tone="blue"
              />
            </div>
          </div>
        </Card>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-5">
        <Card className="lg:col-span-3">
          <CardHeader title="Waste Trend" subtitle="Estimated weight over the last 14 days" />
          <div className="p-5">
            {waste?.daily.some((point) => point.value > 0) ? (
              <TrendChart data={waste.daily} height={280} />
            ) : (
              <EmptyState title="No waste trend data yet" />
            )}
          </div>
        </Card>

        <Card className="lg:col-span-2">
          <CardHeader title="Environmental Impact" subtitle="Calculated from recorded weights" />
          <dl className="grid grid-cols-2 gap-3 p-5">
            <ImpactMetric label="Collected" value={formatKg(impact?.total_collected_kg ?? 0)} />
            <ImpactMetric label="Recovered" value={formatKg(impact?.total_recovered_kg ?? 0)} />
            <ImpactMetric label="Compost produced" value={formatKg(impact?.compost_produced_kg ?? 0)} />
            <ImpactMetric label="Landfill diverted" value={formatKg(impact?.landfill_diversion_kg ?? 0)} />
          </dl>
        </Card>
      </div>

      <Card className="mt-6">
        <CardHeader title="Collection Overview" subtitle="Estimated weight by vegetable type" />
        <div className="p-5">
          {waste?.by_category.length ? (
            <CategoryBarChart data={waste.by_category} height={280} />
          ) : (
            <EmptyState title="No collection data yet" />
          )}
        </div>
      </Card>
    </div>
  );
}

function ImpactMetric({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl border border-slate-100 bg-surface2 p-3">
      <dt className="text-xs font-medium text-muted">{label}</dt>
      <dd className="mt-1 text-lg font-bold text-ink">{value}</dd>
    </div>
  );
}
