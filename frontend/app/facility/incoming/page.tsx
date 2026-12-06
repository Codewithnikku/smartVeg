"use client";

import { PackageOpen, ScanLine } from "lucide-react";
import { useCallback, useEffect, useState } from "react";

import { StatusBadge } from "@/components/ui/StatusBadge";
import { Modal } from "@/components/ui/Modal";
import { useToast } from "@/components/ui/Toast";
import { Button, Card, CardHeader, EmptyState, Field, Input, LoadingBlock, Textarea } from "@/components/ui/primitives";
import { ApiError } from "@/lib/api";
import { formatDateTime, formatKg } from "@/lib/utils";
import { collectionService, processingService } from "@/services";
import type { Batch } from "@/types";

const INCOMING = new Set(["open", "in_transit", "delivered"]);

export default function FacilityIncomingPage() {
  const { toast } = useToast();
  const [batches, setBatches] = useState<Batch[]>([]);
  const [loading, setLoading] = useState(true);
  const [target, setTarget] = useState<Batch | null>(null);
  const [received, setReceived] = useState("");
  const [rejected, setRejected] = useState("0");
  const [notes, setNotes] = useState("");
  const [working, setWorking] = useState(false);

  const load = useCallback(async () => {
    const data = await collectionService.batches({ page_size: 100 });
    setBatches(data.items.filter((b) => INCOMING.has(b.status)));
  }, []);

  useEffect(() => {
    load()
      .catch(() => undefined)
      .finally(() => setLoading(false));
  }, [load]);

  const submit = async () => {
    if (!target) return;
    const receivedWeight = Number(received);
    const rejectedWeight = Number(rejected);
    if (!receivedWeight || receivedWeight <= 0) {
      toast("Enter the received weight", "error");
      return;
    }
    if (rejectedWeight > receivedWeight) {
      toast("Rejected weight cannot exceed received weight", "error");
      return;
    }
    setWorking(true);
    try {
      await processingService.receive(target.id, {
        received_weight: receivedWeight,
        rejected_weight: rejectedWeight,
        inspection_notes: notes || undefined,
      });
      toast("Batch received and queued for processing.", "success");
      setTarget(null);
      setReceived("");
      setRejected("0");
      setNotes("");
      await load();
    } catch (error) {
      toast(error instanceof ApiError ? error.message : "Reception failed", "error");
    } finally {
      setWorking(false);
    }
  };

  if (loading) return <LoadingBlock label="Loading incoming batches..." />;

  return (
    <div>
      <h1 className="text-2xl font-bold text-ink">Incoming Batches</h1>
      <p className="mt-1 text-sm text-muted">
        Inspect deliveries and record received versus rejected weights.
      </p>

      <Card className="mt-6">
        <CardHeader title={`${batches.length} awaiting reception`} />
        {batches.length === 0 ? (
          <EmptyState
            title="No incoming batches"
            description="Delivered batches will appear here for inspection."
            icon={<PackageOpen className="h-5 w-5" />}
          />
        ) : (
          <div className="divide-y divide-slate-50">
            {batches.map((batch) => (
              <div key={batch.id} className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-ink">
                    {batch.batch_number}
                    <span className="ml-2 text-xs text-muted">
                      {batch.vehicle_registration || "—"} → {batch.facility_name || "unassigned"}
                    </span>
                  </p>
                  <p className="text-xs text-muted">
                    {formatKg(batch.total_estimated_weight)} estimated · created {formatDateTime(batch.created_at)}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <StatusBadge status={batch.status} />
                  <Button
                    size="sm"
                    onClick={() => {
                      setTarget(batch);
                      setReceived(String(batch.total_estimated_weight));
                    }}
                  >
                    <ScanLine className="h-3.5 w-3.5" /> Receive
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>

      <Modal
        open={!!target}
        onClose={() => setTarget(null)}
        title="Receive batch"
        footer={
          <>
            <Button variant="outline" onClick={() => setTarget(null)} disabled={working}>
              Cancel
            </Button>
            <Button onClick={submit} loading={working}>
              Confirm reception
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          <p className="text-sm text-muted">
            Record the weights measured during inspection. Accepted weight is calculated automatically.
          </p>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Received weight (kg)" required>
              <Input
                type="number"
                min="0.1"
                step="0.1"
                value={received}
                onChange={(e) => setReceived(e.target.value)}
              />
            </Field>
            <Field label="Rejected weight (kg)">
              <Input
                type="number"
                min="0"
                step="0.1"
                value={rejected}
                onChange={(e) => setRejected(e.target.value)}
              />
            </Field>
          </div>
          <Field label="Inspection notes" hint="Optional — contamination or quality observations">
            <Textarea value={notes} onChange={(e) => setNotes(e.target.value)} />
          </Field>
        </div>
      </Modal>
    </div>
  );
}
