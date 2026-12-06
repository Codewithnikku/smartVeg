"use client";

import { Search } from "lucide-react";
import { useEffect, useState } from "react";

import { DataTable, Td, Th } from "@/components/ui/Table";
import { Pagination } from "@/components/ui/Pagination";
import { Card, EmptyState, Input, LoadingBlock, Select } from "@/components/ui/primitives";
import { auditService } from "@/services";
import type { Page } from "@/types";
import { formatDateTime } from "@/lib/utils";

interface AuditRow {
  id: number;
  actor_user_id?: number | null;
  entity_type: string;
  entity_id?: number | null;
  action: string;
  details?: string | null;
  timestamp: string;
}

const ENTITY_TYPES = ["", "user", "vehicle", "driver", "facility", "waste_request", "processing", "route"];

export default function AdminAuditPage() {
  const [data, setData] = useState<Page<AuditRow> | null>(null);
  const [loading, setLoading] = useState(true);
  const [entityType, setEntityType] = useState("");
  const [action, setAction] = useState("");
  const [page, setPage] = useState(1);

  useEffect(() => {
    setLoading(true);
    auditService
      .list({ entity_type: entityType || undefined, action: action || undefined, page, page_size: 20 })
      .then((res) => setData(res as Page<AuditRow>))
      .catch(() => undefined)
      .finally(() => setLoading(false));
  }, [entityType, action, page]);

  return (
    <div>
      <h1 className="text-2xl font-bold text-ink">Audit Logs</h1>
      <p className="mt-1 text-sm text-muted">
        An immutable record of privileged and workflow actions.
      </p>

      <Card className="mt-6">
        <div className="flex flex-col gap-3 border-b border-slate-100 p-4 sm:flex-row sm:items-center">
          <Select
            className="sm:w-56"
            value={entityType}
            onChange={(e) => {
              setEntityType(e.target.value);
              setPage(1);
            }}
          >
            {ENTITY_TYPES.map((value) => (
              <option key={value} value={value}>
                {value ? value.replace("_", " ") : "All entities"}
              </option>
            ))}
          </Select>
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <Input
              className="pl-9"
              placeholder="Filter by action (e.g. create, verify)"
              value={action}
              onChange={(e) => {
                setAction(e.target.value);
                setPage(1);
              }}
            />
          </div>
        </div>

        {loading ? (
          <LoadingBlock />
        ) : !data || data.items.length === 0 ? (
          <EmptyState title="No audit entries" />
        ) : (
          <>
            <DataTable
              columns={
                <>
                  <Th>Time</Th>
                  <Th>Actor</Th>
                  <Th>Entity</Th>
                  <Th>Action</Th>
                  <Th>Details</Th>
                </>
              }
            >
              {data.items.map((row) => (
                <tr key={row.id}>
                  <Td className="whitespace-nowrap text-muted">{formatDateTime(row.timestamp)}</Td>
                  <Td>{row.actor_user_id ? `User #${row.actor_user_id}` : "System"}</Td>
                  <Td>
                    {row.entity_type}
                    {row.entity_id ? <span className="text-muted"> #{row.entity_id}</span> : null}
                  </Td>
                  <Td>
                    <span className="badge bg-slate-100 text-slate-700">{row.action}</span>
                  </Td>
                  <Td className="max-w-xs truncate text-muted">{row.details || "—"}</Td>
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
