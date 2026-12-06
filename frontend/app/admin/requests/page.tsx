"use client";

import { CheckCircle2, Eye, Search, XCircle } from "lucide-react";
import { useEffect, useState } from "react";

import { StatusTimeline } from "@/components/dashboard/StatusTimeline";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { Modal } from "@/components/ui/Modal";
import { DataTable, Td, Th } from "@/components/ui/Table";
import { Pagination } from "@/components/ui/Pagination";
import { useToast } from "@/components/ui/Toast";
import { Button, Card, EmptyState, Input, LoadingBlock, Select, Textarea } from "@/components/ui/primitives";
import { ApiError } from "@/lib/api";
import { formatDateTime, formatKg, titleCase } from "@/lib/utils";
import { requestService } from "@/services";
import type { Page, WasteRequest, WasteRequestDetail } from "@/types";

const STATUSES = [
  "",
  "submitted",
  "verified",
  "assigned",
  "collected",
  "delivered",
  "processing",
  "processed",
  "rejected",
  "exception",
  "failed_pickup",
];

export default function AdminRequestsPage() {
  const { toast } = useToast();
  const [data, setData] = useState<Page<WasteRequest> | null>(null);
  const [loading, setLoading] = useState(true);
  const [status, setStatus] = useState("");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);

  const [detail, setDetail] = useState<WasteRequestDetail | null>(null);
  const [rejectTarget, setRejectTarget] = useState<WasteRequest | null>(null);
  const [rejectNotes, setRejectNotes] = useState("");
  const [working, setWorking] = useState(false);

  const load = () => {
    setLoading(true);
    requestService
      .list({ status: status || undefined, search: search || undefined, page, page_size: 10 })
      .then(setData)
      .catch(() => undefined)
      .finally(() => setLoading(false));
  };

  useEffect(load, [status, search, page]);

  const openDetail = async (id: number) => {
    try {
      setDetail(await requestService.get(id));
    } catch (error) {
      toast(error instanceof ApiError ? error.message : "Could not load request", "error");
    }
  };

  const verify = async (request: WasteRequest) => {
    try {
      await requestService.verify(request.id);
      toast(`Request ${request.request_number} verified.`, "success");
      load();
    } catch (error) {
      toast(error instanceof ApiError ? error.message : "Verification failed", "error");
    }
  };

  const confirmReject = async () => {
    if (!rejectTarget) return;
    setWorking(true);
    try {
      await requestService.reject(rejectTarget.id, rejectNotes || undefined);
      toast(`Request ${rejectTarget.request_number} rejected.`, "success");
      setRejectTarget(null);
      setRejectNotes("");
      load();
    } catch (error) {
      toast(error instanceof ApiError ? error.message : "Rejection failed", "error");
    } finally {
      setWorking(false);
    }
  };

  return (
    <div>
      <h1 className="text-2xl font-bold text-ink">Waste Requests</h1>
      <p className="mt-1 text-sm text-muted">Verify, reject and monitor every incoming request.</p>

      <Card className="mt-6">
        <div className="flex flex-col gap-3 border-b border-slate-100 p-4 sm:flex-row sm:items-center">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <Input
              className="pl-9"
              placeholder="Search by request number or vegetable"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
            />
          </div>
          <Select
            className="sm:w-52"
            value={status}
            onChange={(e) => {
              setStatus(e.target.value);
              setPage(1);
            }}
          >
            {STATUSES.map((value) => (
              <option key={value} value={value}>
                {value ? titleCase(value) : "All statuses"}
              </option>
            ))}
          </Select>
        </div>

        {loading ? (
          <LoadingBlock />
        ) : !data || data.items.length === 0 ? (
          <EmptyState title="No requests found" description="Adjust the filters to see more." />
        ) : (
          <>
            <DataTable
              columns={
                <>
                  <Th>Request</Th>
                  <Th>Distributor</Th>
                  <Th>Vegetable</Th>
                  <Th>Weight</Th>
                  <Th>Status</Th>
                  <Th>Submitted</Th>
                  <Th />
                </>
              }
            >
              {data.items.map((request) => (
                <tr key={request.id}>
                  <Td className="font-medium">{request.request_number}</Td>
                  <Td>
                    {request.distributor_name || "—"}
                    {request.stall_number ? (
                      <span className="block text-xs text-muted">Stall {request.stall_number}</span>
                    ) : null}
                  </Td>
                  <Td>{request.vegetable_type}</Td>
                  <Td>{formatKg(request.estimated_weight)}</Td>
                  <Td>
                    <StatusBadge status={request.status} />
                  </Td>
                  <Td className="whitespace-nowrap text-muted">{formatDateTime(request.created_at)}</Td>
                  <Td>
                    <div className="flex items-center gap-1.5">
                      <button
                        onClick={() => openDetail(request.id)}
                        className="rounded-lg p-1.5 text-muted hover:bg-slate-100 hover:text-ink"
                        title="View details"
                      >
                        <Eye className="h-4 w-4" />
                      </button>
                      {request.status === "submitted" && (
                        <button
                          onClick={() => verify(request)}
                          className="rounded-lg p-1.5 text-primary hover:bg-primary-light"
                          title="Verify"
                        >
                          <CheckCircle2 className="h-4 w-4" />
                        </button>
                      )}
                      {(request.status === "submitted" || request.status === "verified") && (
                        <button
                          onClick={() => setRejectTarget(request)}
                          className="rounded-lg p-1.5 text-red-600 hover:bg-red-50"
                          title="Reject"
                        >
                          <XCircle className="h-4 w-4" />
                        </button>
                      )}
                    </div>
                  </Td>
                </tr>
              ))}
            </DataTable>
            <div className="px-2">
              <Pagination page={data.page} pages={data.pages} total={data.total} onPage={setPage} />
            </div>
          </>
        )}
      </Card>

      <Modal open={!!detail} onClose={() => setDetail(null)} title="Request details" size="lg">
        {detail && (
          <div className="space-y-5">
            <div className="flex items-center justify-between">
              <div>
                <p className="font-semibold text-ink">{detail.vegetable_type}</p>
                <p className="text-xs text-muted">{detail.request_number}</p>
              </div>
              <StatusBadge status={detail.status} />
            </div>
            <dl className="grid grid-cols-2 gap-4 text-sm">
              <Detail label="Distributor" value={detail.distributor_name || "—"} />
              <Detail label="Market" value={detail.market_name || "—"} />
              <Detail label="Estimated weight" value={formatKg(detail.estimated_weight)} />
              <Detail label="Condition" value={titleCase(detail.condition)} />
              <Detail label="Assigned vehicle" value={detail.assigned_vehicle || "Not assigned"} />
              <Detail label="AI classification" value={detail.ai_classification ? `${titleCase(detail.ai_classification)}${detail.ai_is_demo ? " (demo)" : ""}` : "—"} />
            </dl>
            <div>
              <p className="mb-1 text-sm font-semibold text-ink">Status history</p>
              <div className="rounded-xl border border-slate-100">
                <StatusTimeline history={detail.history} />
              </div>
            </div>
          </div>
        )}
      </Modal>

      <Modal
        open={!!rejectTarget}
        onClose={() => setRejectTarget(null)}
        title="Reject request"
        footer={
          <>
            <Button variant="outline" onClick={() => setRejectTarget(null)} disabled={working}>
              Cancel
            </Button>
            <Button variant="danger" onClick={confirmReject} loading={working}>
              Reject request
            </Button>
          </>
        }
      >
        <Textarea
          placeholder="Reason for rejection (optional)"
          value={rejectNotes}
          onChange={(e) => setRejectNotes(e.target.value)}
        />
      </Modal>
    </div>
  );
}

function Detail({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-xs font-medium uppercase tracking-wide text-muted">{label}</dt>
      <dd className="mt-0.5 text-ink">{value}</dd>
    </div>
  );
}
