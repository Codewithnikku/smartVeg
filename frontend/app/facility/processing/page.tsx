"use client";

import { CheckCircle2, Play, Recycle } from "lucide-react";
import { useCallback, useEffect, useState } from "react";

import { StatusBadge } from "@/components/ui/StatusBadge";
import { Modal } from "@/components/ui/Modal";
import { useToast } from "@/components/ui/Toast";
import { Button, Card, CardHeader, EmptyState, Field, Input, LoadingBlock, Select } from "@/components/ui/primitives";
import { ApiError } from "@/lib/api";
import { formatDateTime, formatKg } from "@/lib/utils";
import { processingService } from "@/services";
import type { ProcessingRecord } from "@/types";

const METHODS = [
  { value: "composting", label: "Composting" },
  { value: "vermicomposting", label: "Vermicomposting" },
  { value: "biomethanation", label: "Biomethanation" },
  { value: "other", label: "Other" },
];

export default function FacilityProcessingPage() {
  const { toast } = useToast();
  const [records, setRecords] = useState<ProcessingRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [startTarget, setStartTarget] = useState<ProcessingRecord | null>(null);
  const [completeTarget, setCompleteTarget] = useState<ProcessingRecord | null>(null);
  const [method, setMethod] = useState("composting");
  const [inputQty, setInputQty] = useState("");
  const [outputQty, setOutputQty] = useState("");
  const [working, setWorking] = useState(false);

  const load = useCallback(async () => {
    const data = await processingService.list({ page_size: 100 });
    setRecords(data.items);
  }, []);

  useEffect(() => {
    load()
      .catch(() => undefined)
      .finally(() => setLoading(false));
  }, [load]);

  const handleStart = async () => {
    if (!startTarget) return;
    const qty = Number(inputQty);
    if (!qty || qty <= 0) {
      toast("Enter a valid input quantity", "error");
      return;
    }
    setWorking(true);
    try {
      await processingService.start(startTarget.id, { processing_method: method, input_quantity: qty });
      toast("Processing started.", "success");
      setStartTarget(null);
      setInputQty("");
      await load();
    } catch (error) {
      toast(error instanceof ApiError ? error.message : "Could not start processing", "error");
    } finally {
      setWorking(false);
    }
  };

  const handleComplete = async () => {
    if (!completeTarget) return;
    const qty = Number(outputQty);
    if (!qty || qty <= 0) {
      toast("Enter a valid output quantity", "error");
      return;
    }
    setWorking(true);
    try {
      await processingService.complete(completeTarget.id, qty);
      toast("Processing completed. Requests marked as processed.", "success");
      setCompleteTarget(null);
      setOutputQty("");
      await load();
    } catch (error) {
      toast(error instanceof ApiError ? error.message : "Could not complete processing", "error");
    } finally {
      setWorking(false);
    }
  };

  if (loading) return <LoadingBlock label="Loading processing records..." />;

  return (
    <div>
      <h1 className="text-2xl font-bold text-ink">Processing Records</h1>
      <p className="mt-1 text-sm text-muted">Track input and output for every received batch.</p>

      <Card className="mt-6">
        <CardHeader title={`${records.length} records`} />
        {records.length === 0 ? (
          <EmptyState
            title="No processing records"
            description="Receive a batch to create its first processing record."
            icon={<Recycle className="h-5 w-5" />}
          />
        ) : (
          <div className="divide-y divide-slate-50">
            {records.map((record) => (
              <div key={record.id} className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="min-w-0">
                  <p className="text-sm font-medium text-ink">
                    Batch #{record.batch_id}
                    <span className="ml-2 text-xs text-muted">
                      accepted {formatKg(record.accepted_weight)} · rejected {formatKg(record.rejected_weight)}
                    </span>
                  </p>
                  <p className="text-xs text-muted">
                    {record.processing_method ? `${record.processing_method} · ` : ""}
                    input {formatKg(record.input_quantity)} · output {formatKg(record.output_quantity)}
                    {record.completed_at ? ` · completed ${formatDateTime(record.completed_at)}` : ""}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <StatusBadge status={record.status} />
                  {(record.status === "received" || record.status === "processing") && (
                    <Button
                      size="sm"
                      onClick={() => {
                        setStartTarget(record);
                        setInputQty(String(record.accepted_weight ?? ""));
                      }}
                    >
                      <Play className="h-3.5 w-3.5" />
                      {record.status === "processing" ? "Update" : "Start"}
                    </Button>
                  )}
                  {record.status === "processing" && (
                    <Button size="sm" variant="secondary" onClick={() => setCompleteTarget(record)}>
                      <CheckCircle2 className="h-3.5 w-3.5" /> Complete
                    </Button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>

      <Modal
        open={!!startTarget}
        onClose={() => setStartTarget(null)}
        title="Start processing"
        footer={
          <>
            <Button variant="outline" onClick={() => setStartTarget(null)} disabled={working}>
              Cancel
            </Button>
            <Button onClick={handleStart} loading={working}>
              Save
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          <Field label="Processing method" required>
            <Select value={method} onChange={(e) => setMethod(e.target.value)}>
              {METHODS.map((m) => (
                <option key={m.value} value={m.value}>
                  {m.label}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Input quantity (kg)" required hint="Usually the accepted weight">
            <Input type="number" min="0.1" step="0.1" value={inputQty} onChange={(e) => setInputQty(e.target.value)} />
          </Field>
        </div>
      </Modal>

      <Modal
        open={!!completeTarget}
        onClose={() => setCompleteTarget(null)}
        title="Complete processing"
        footer={
          <>
            <Button variant="outline" onClick={() => setCompleteTarget(null)} disabled={working}>
              Cancel
            </Button>
            <Button onClick={handleComplete} loading={working}>
              Mark completed
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          <p className="text-sm text-muted">
            Record the recovered output. All requests in this batch will be marked as processed.
          </p>
          <Field label="Output quantity (kg)" required>
            <Input
              type="number"
              min="0.1"
              step="0.1"
              value={outputQty}
              onChange={(e) => setOutputQty(e.target.value)}
              placeholder="e.g. 28"
            />
          </Field>
        </div>
      </Modal>
    </div>
  );
}
