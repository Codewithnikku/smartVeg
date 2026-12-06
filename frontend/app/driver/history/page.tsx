"use client";

import { useEffect, useMemo, useState } from "react";

import { StatusBadge } from "@/components/ui/StatusBadge";
import { DataTable, Td, Th } from "@/components/ui/Table";
import { Card, EmptyState, LoadingBlock } from "@/components/ui/primitives";
import { formatDateTime, formatKg } from "@/lib/utils";
import { collectionService, requestService } from "@/services";
import type { Collection, WasteRequest } from "@/types";

export default function DriverHistoryPage() {
  const [collections, setCollections] = useState<Collection[]>([]);
  const [requests, setRequests] = useState<WasteRequest[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([collectionService.list({ page_size: 100 }), requestService.list({ page_size: 100 })])
      .then(([collectionData, requestData]) => {
        setCollections(collectionData.items);
        setRequests(requestData.items);
      })
      .catch(() => undefined)
      .finally(() => setLoading(false));
  }, []);

  const requestById = useMemo(() => {
    const map = new Map<number, WasteRequest>();
    requests.forEach((r) => map.set(r.id, r));
    return map;
  }, [requests]);

  const rows = collections.filter((c) => c.status !== "pending");

  if (loading) return <LoadingBlock label="Loading history..." />;

  return (
    <div>
      <h1 className="text-2xl font-bold text-ink">Collection History</h1>
      <p className="mt-1 text-sm text-muted">Pickups and deliveries you have completed.</p>

      <Card className="mt-6">
        {rows.length === 0 ? (
          <EmptyState title="No history yet" description="Completed pickups will appear here." />
        ) : (
          <DataTable
            columns={
              <>
                <Th>Request</Th>
                <Th>Vegetable</Th>
                <Th>Actual weight</Th>
                <Th>Status</Th>
                <Th>Pickup</Th>
                <Th>Delivery</Th>
              </>
            }
          >
            {rows.map((collection) => {
              const request = requestById.get(collection.request_id);
              return (
                <tr key={collection.id}>
                  <Td className="font-medium">{request?.request_number ?? `#${collection.request_id}`}</Td>
                  <Td>{request?.vegetable_type ?? "—"}</Td>
                  <Td>{formatKg(collection.actual_weight)}</Td>
                  <Td>
                    <StatusBadge status={collection.status} />
                  </Td>
                  <Td className="whitespace-nowrap text-muted">{formatDateTime(collection.pickup_time)}</Td>
                  <Td className="whitespace-nowrap text-muted">{formatDateTime(collection.delivery_time)}</Td>
                </tr>
              );
            })}
          </DataTable>
        )}
      </Card>
    </div>
  );
}
