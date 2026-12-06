"use client";

import { Search, Store } from "lucide-react";
import { useEffect, useState } from "react";

import { DataTable, Td, Th } from "@/components/ui/Table";
import { Pagination } from "@/components/ui/Pagination";
import { Card, EmptyState, Input, LoadingBlock } from "@/components/ui/primitives";
import { distributorService } from "@/services";
import type { Page } from "@/types";

interface DistributorRow {
  id: number;
  name?: string | null;
  email?: string | null;
  phone?: string | null;
  stall_number: string;
  market_name?: string | null;
  is_active?: boolean | null;
}

export default function AdminDistributorsPage() {
  const [data, setData] = useState<Page<DistributorRow> | null>(null);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);

  useEffect(() => {
    setLoading(true);
    distributorService
      .list({ search: search || undefined, page, page_size: 10 })
      .then(setData)
      .catch(() => undefined)
      .finally(() => setLoading(false));
  }, [search, page]);

  return (
    <div>
      <h1 className="text-2xl font-bold text-ink">Distributors</h1>
      <p className="mt-1 text-sm text-muted">Registered vegetable distributors and their stalls.</p>

      <Card className="mt-6">
        <div className="border-b border-slate-100 p-4">
          <div className="relative max-w-md">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <Input
              className="pl-9"
              placeholder="Search by name, email or stall"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
            />
          </div>
        </div>

        {loading ? (
          <LoadingBlock />
        ) : !data || data.items.length === 0 ? (
          <EmptyState title="No distributors found" icon={<Store className="h-5 w-5" />} />
        ) : (
          <>
            <DataTable
              columns={
                <>
                  <Th>Name</Th>
                  <Th>Stall</Th>
                  <Th>Market</Th>
                  <Th>Email</Th>
                  <Th>Phone</Th>
                  <Th>Status</Th>
                </>
              }
            >
              {data.items.map((row) => (
                <tr key={row.id}>
                  <Td className="font-medium">{row.name || `#${row.id}`}</Td>
                  <Td>{row.stall_number}</Td>
                  <Td>{row.market_name || "—"}</Td>
                  <Td>{row.email || "—"}</Td>
                  <Td>{row.phone || "—"}</Td>
                  <Td>
                    <span className={`badge ${row.is_active ? "bg-green-100 text-green-800" : "bg-slate-200 text-slate-600"}`}>
                      {row.is_active ? "Active" : "Inactive"}
                    </span>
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
