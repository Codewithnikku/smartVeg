"use client";

import { ArrowLeft, Sparkles } from "lucide-react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";

import { StatusTimeline } from "@/components/dashboard/StatusTimeline";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { Card, CardHeader, EmptyState, LoadingBlock } from "@/components/ui/primitives";
import { formatDateTime, formatKg, formatNumber, titleCase } from "@/lib/utils";
import { requestService } from "@/services";
import type { WasteRequestDetail } from "@/types";

export default function DistributorRequestDetailPage() {
  const params = useParams<{ id: string }>();
  const id = Number(params.id);
  const [request, setRequest] = useState<WasteRequestDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  useEffect(() => {
    requestService
      .get(id)
      .then(setRequest)
      .catch(() => setError(true))
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) return <LoadingBlock label="Loading request..." />;
  if (error || !request)
    return (
      <EmptyState
        title="Request not found"
        description="It may have been removed or you do not have access."
        action={
          <Link href="/distributor/requests" className="text-sm font-medium text-primary hover:underline">
            Back to requests
          </Link>
        }
      />
    );

  return (
    <div className="mx-auto max-w-4xl">
      <Link
        href="/distributor/requests"
        className="mb-4 inline-flex items-center gap-1.5 text-sm font-medium text-muted hover:text-primary"
      >
        <ArrowLeft className="h-4 w-4" /> Back to requests
      </Link>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-ink">{request.vegetable_type}</h1>
          <p className="mt-1 text-sm text-muted">
            {request.request_number} · submitted {formatDateTime(request.created_at)}
          </p>
        </div>
        <StatusBadge status={request.status} />
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <Card>
            <CardHeader title="Request details" />
            <dl className="grid gap-4 p-5 sm:grid-cols-2">
              <Detail label="Estimated weight" value={formatKg(request.estimated_weight)} />
              <Detail label="Condition" value={titleCase(request.condition)} />
              <Detail label="Priority" value={titleCase(request.priority)} />
              <Detail label="Stall" value={request.stall_number || "—"} />
              <Detail
                label="Expected pickup"
                value={request.expected_pickup ? formatDateTime(request.expected_pickup) : "Not scheduled"}
              />
              <Detail label="Assigned vehicle" value={request.assigned_vehicle || "Not assigned"} />
              {request.notes && (
                <div className="sm:col-span-2">
                  <Detail label="Notes" value={request.notes} />
                </div>
              )}
            </dl>
          </Card>

          <Card>
            <CardHeader title="Status history" subtitle="Every transition is timestamped" />
            <StatusTimeline history={request.history} />
          </Card>
        </div>

        <div className="space-y-6">
          {request.image_url && (
            <Card className="overflow-hidden">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={request.image_url} alt={request.vegetable_type} className="h-56 w-full object-cover" />
            </Card>
          )}

          <Card>
            <CardHeader title="AI classification" />
            <div className="space-y-3 p-5 text-sm">
              {request.ai_classification ? (
                <>
                  <div className="flex items-center gap-2">
                    <Sparkles className="h-4 w-4 text-primary" />
                    <span className="font-medium text-ink">
                      {titleCase(request.ai_classification)}
                    </span>
                    {request.ai_is_demo && (
                      <span className="badge bg-amber-100 text-amber-800">Demo</span>
                    )}
                  </div>
                  {request.ai_condition && (
                    <p className="text-muted">
                      Condition: <span className="text-ink">{titleCase(request.ai_condition)}</span>
                    </p>
                  )}
                  {request.ai_confidence != null && (
                    <p className="text-muted">
                      Confidence:{" "}
                      <span className="text-ink">{formatNumber(request.ai_confidence * 100, 0)}%</span>
                    </p>
                  )}
                </>
              ) : (
                <p className="text-muted">No AI classification was attached to this request.</p>
              )}
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}

function Detail({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-xs font-medium uppercase tracking-wide text-muted">{label}</dt>
      <dd className="mt-0.5 text-sm text-ink">{value}</dd>
    </div>
  );
}
