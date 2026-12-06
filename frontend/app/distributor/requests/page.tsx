"use client";

import { Eye, Search } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";

import { StatusBadge } from "@/components/ui/StatusBadge";
import { DataTable, Td, Th } from "@/components/ui/Table";
import { Pagination } from "@/components/ui/Pagination";
import { Card, EmptyState, Input, LoadingBlock, Select } from "@/components/ui/primitives";
import { formatDateTime, formatKg, titleCase } from "@/lib/utils";
import { requestService } from "@/services";
import type { Page, WasteRequest } from "@/types";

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

export default function DistributorRequestsPage() {
  const [data, setData] = useState<Page<WasteRequest> | null>(null);
  const [loading, setLoading] = useState(true);
  const [status, setStatus] = useState("");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);

  useEffect(() => {
    setLoading(true);
    requestService
      .list({ status: status || undefined, search: search || undefined, page, page_size: 10 })
      .then(setData)
      .catch(() => undefined)
      .finally(() => setLoading(false));
  }, [status, search, page]);

  return (
    <div>
      <h1 className="text-2xl font-bold text-ink">My Requests</h1>
      <p className="mt-1 text-sm text-muted">Every waste request you have registered.</p>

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
          <EmptyState title="No requests found" description="Try changing the filters or register new waste." />
        ) : (
          <>
            <DataTable
              columns={
                <>
                  <Th>Request</Th>
                  <Th>Vegetable</Th>
                  <Th>Weight</Th>
                  <Th>Condition</Th>
                  <Th>Status</Th>
                  <Th>Submitted</Th>
                  <Th />
                </>
              }
            >
              {data.items.map((request) => (
                <tr key={request.id}>
                  <Td className="font-medium">{request.request_number}</Td>
                  <Td>{request.vegetable_type}</Td>
                  <Td>{formatKg(request.estimated_weight)}</Td>
                  <Td>{titleCase(request.condition)}</Td>
                  <Td>
                    <StatusBadge status={request.status} />
                  </Td>
                  <Td className="whitespace-nowrap text-muted">{formatDateTime(request.created_at)}</Td>
                  <Td>
                    <Link
                      href={`/distributor/requests/${request.id}`}
                      className="inline-flex items-center gap-1 text-sm font-medium text-primary hover:underline"
                    >
                      <Eye className="h-3.5 w-3.5" /> View
                    </Link>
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
    </div>
  );
}
