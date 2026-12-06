"use client";

import { CheckCircle2, Download, PackageOpen, Recycle } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";

import { StatCard } from "@/components/dashboard/StatCard";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { Button, Card, CardHeader, EmptyState, LoadingBlock } from "@/components/ui/primitives";
import { formatKg, formatNumber } from "@/lib/utils";
import { collectionService, processingService } from "@/services";
import type { Batch, ProcessingRecord } from "@/types";

const INCOMING = new Set(["open", "in_transit", "delivered"]);

export default function FacilityDashboard() {
  const [batches, setBatches] = useState<Batch[]>([]);
  const [records, setRecords] = useState<ProcessingRecord[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([collectionService.batches({ page_size: 100 }), processingService.list({ page_size: 100 })])
      .then(([batchData, recordData]) => {
        setBatches(batchData.items);
        setRecords(recordData.items);
      })
      .catch(() => undefined)
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <LoadingBlock label="Loading facility overview..." />;

  const incoming = batches.filter((b) => INCOMING.has(b.status));
  const inProgress = records.filter((r) => r.status === "received" || r.status === "processing");
  const completed = records.filter((r) => r.status === "completed");
  const recovered = completed.reduce((sum, r) => sum + (r.output_quantity ?? 0), 0);

  return (
    <div>
      <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-ink">Facility Dashboard</h1>
          <p className="mt-1 text-sm text-muted">Incoming batches and processing throughput.</p>
        </div>
        <Link href="/operator/incoming">
          <Button>
            <PackageOpen className="h-4 w-4" /> Receive batch
          </Button>
        </Link>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Incoming batches"
          value={formatNumber(incoming.length)}
          icon={<Download className="h-5 w-5" />}
          tone="amber"
        />
        <StatCard
          label="In processing"
          value={formatNumber(inProgress.length)}
          icon={<Recycle className="h-5 w-5" />}
          tone="blue"
        />
        <StatCard
          label="Completed"
          value={formatNumber(completed.length)}
          icon={<CheckCircle2 className="h-5 w-5" />}
          tone="green"
        />
        <StatCard label="Recovered output" value={formatKg(recovered)} tone="green" />
      </div>

      <Card className="mt-6">
        <CardHeader
          title="Awaiting reception"
          subtitle="Batches delivered or in transit to a facility"
          action={
            <Link href="/operator/incoming" className="text-sm font-medium text-primary hover:underline">
              View all
            </Link>
          }
        />
        {incoming.length === 0 ? (
          <EmptyState title="No incoming batches" description="Batches delivered by drivers will appear here." />
        ) : (
          <div className="divide-y divide-slate-50">
            {incoming.slice(0, 6).map((batch) => (
              <div key={batch.id} className="flex items-center justify-between gap-4 px-5 py-3.5">
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-ink">
                    {batch.batch_number}
                    <span className="ml-2 text-xs text-muted">{batch.vehicle_registration || "—"}</span>
                  </p>
                  <p className="text-xs text-muted">{formatKg(batch.total_estimated_weight)} estimated</p>
                </div>
                <StatusBadge status={batch.status} />
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
}
