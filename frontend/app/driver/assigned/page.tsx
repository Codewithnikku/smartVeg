"use client";

import { ArrowRight, ClipboardList, MapPin, Search, Truck } from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";

import { StatusBadge } from "@/components/ui/StatusBadge";
import { Button, Card, CardHeader, EmptyState, Input, LoadingBlock, Select } from "@/components/ui/primitives";
import { formatDateTime, formatKg } from "@/lib/utils";
import { collectionService, driverService, requestService, routeService } from "@/services";
import type { Collection, Driver, RouteAssignment, WasteRequest } from "@/types";

type AssignedStop = {
  collection: Collection;
  request?: WasteRequest;
  sequence?: number;
};

export default function DriverAssignedPage() {
  const [driver, setDriver] = useState<Driver | null>(null);
  const [collections, setCollections] = useState<Collection[]>([]);
  const [requests, setRequests] = useState<WasteRequest[]>([]);
  const [routes, setRoutes] = useState<RouteAssignment[]>([]);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [driverData, collectionData, requestData, routeData] = await Promise.all([
        driverService.me(),
        collectionService.list({ page_size: 100 }),
        requestService.list({ page_size: 100 }),
        routeService.list(),
      ]);
      setDriver(driverData);
      setCollections(collectionData.items);
      setRequests(requestData.items);
      setRoutes(routeData);
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : "Unable to load assigned pickups.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const requestById = useMemo(() => {
    const map = new Map<number, WasteRequest>();
    requests.forEach((request) => map.set(request.id, request));
    return map;
  }, [requests]);

  const latestRoute = routes[0];
  const sequenceByRequest = useMemo(() => {
    const map = new Map<number, number>();
    latestRoute?.route_sequence.forEach((stop) => map.set(stop.request_id, stop.sequence));
    return map;
  }, [latestRoute]);

  const stops = useMemo<AssignedStop[]>(() => {
    return collections
      .map((collection) => ({
        collection,
        request: requestById.get(collection.request_id),
        sequence: sequenceByRequest.get(collection.request_id),
      }))
      .filter(({ collection, request }) => {
        const matchesStatus = statusFilter === "all" || collection.status === statusFilter;
        const query = search.trim().toLowerCase();
        const matchesSearch =
          !query ||
          [
            request?.request_number,
            request?.vegetable_type,
            request?.stall_number,
            request?.market_name,
            request?.distributor_name,
          ]
            .filter(Boolean)
            .some((value) => value!.toLowerCase().includes(query));
        return matchesStatus && matchesSearch;
      })
      .sort((a, b) => {
        if (a.sequence != null && b.sequence != null) return a.sequence - b.sequence;
        if (a.sequence != null) return -1;
        if (b.sequence != null) return 1;
        return a.collection.id - b.collection.id;
      });
  }, [collections, requestById, search, sequenceByRequest, statusFilter]);

  if (loading) return <LoadingBlock label="Loading assigned pickups..." />;

  return (
    <div>
      <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-ink">Assigned pickups</h1>
          <p className="mt-1 text-sm text-muted">
            Review your vehicle assignments, pickup details, and stop order.
          </p>
        </div>
        <Link href="/driver/route">
          <Button>
            <MapPin className="h-4 w-4" /> Open route <ArrowRight className="h-4 w-4" />
          </Button>
        </Link>
      </div>

      {error && (
        <Card className="mb-6 border-red-200">
          <div className="flex flex-col gap-3 p-5 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-sm text-red-700">{error}</p>
            <Button variant="outline" onClick={() => void load()}>Retry</Button>
          </div>
        </Card>
      )}

      {!error && driver?.vehicle_id == null && (
        <Card className="mb-6 border-amber-200 bg-amber-50">
          <div className="flex items-start gap-3 p-5">
            <Truck className="mt-0.5 h-5 w-5 text-amber-700" />
            <div>
              <p className="font-semibold text-amber-900">No vehicle assigned yet</p>
              <p className="mt-1 text-sm text-amber-800">
                An administrator must assign a vehicle and route before pickups appear here.
              </p>
            </div>
          </div>
        </Card>
      )}

      <Card>
        <CardHeader
          title="Your assignments"
          subtitle={`${collections.length} pickup${collections.length === 1 ? "" : "s"} · ${driver?.vehicle_registration || "No vehicle"}`}
          action={
            <span className="inline-flex items-center gap-1 text-sm text-muted">
              <ClipboardList className="h-4 w-4" />
              {latestRoute ? `Route ${latestRoute.id}` : "No optimized route"}
            </span>
          }
        />

        <div className="grid gap-3 border-b border-slate-100 px-5 py-4 sm:grid-cols-2">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
            <Input
              aria-label="Search assigned pickups"
              className="pl-9"
              placeholder="Search request, vegetable, stall, or market"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
          </div>
          <Select
            aria-label="Filter assignments by status"
            value={statusFilter}
            onChange={(event) => setStatusFilter(event.target.value)}
          >
            <option value="all">All statuses</option>
            <option value="pending">Awaiting pickup</option>
            <option value="picked_up">Picked up</option>
            <option value="delivered">Delivered</option>
          </Select>
        </div>

        {stops.length === 0 ? (
          <EmptyState
            title={collections.length ? "No matching pickups" : "No pickups assigned"}
            description={
              collections.length
                ? "Change your search or status filter to see other assignments."
                : "Your administrator's assigned pickups will appear here."
            }
          />
        ) : (
          <div className="divide-y divide-slate-100">
            {stops.map(({ collection, request, sequence }) => (
              <div
                key={collection.id}
                className="flex flex-col gap-4 px-5 py-4 lg:flex-row lg:items-center lg:justify-between"
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    {sequence != null && (
                      <span className="flex h-7 w-7 items-center justify-center rounded-full bg-primary-light text-xs font-bold text-primary-dark">
                        {sequence}
                      </span>
                    )}
                    <p className="font-semibold text-ink">
                      {request?.vegetable_type ?? "Pickup"}
                      <span className="ml-2 text-xs font-normal text-muted">
                        {request?.request_number ?? `Request #${collection.request_id}`}
                      </span>
                    </p>
                    <StatusBadge status={collection.status} />
                  </div>
                  <p className="mt-1 text-sm text-muted">
                    {request?.stall_number ? `Stall ${request.stall_number}` : "Stall not provided"}
                    {request?.market_name ? ` · ${request.market_name}` : ""}
                    {request ? ` · Estimated ${formatKg(request.estimated_weight)}` : ""}
                    {collection.actual_weight != null
                      ? ` · Collected ${formatKg(collection.actual_weight)}`
                      : ""}
                  </p>
                  {request?.distributor_name && (
                    <p className="mt-1 text-xs text-muted">{request.distributor_name}</p>
                  )}
                  {collection.pickup_time && (
                    <p className="mt-1 text-xs text-muted">
                      Picked up {formatDateTime(collection.pickup_time)}
                    </p>
                  )}
                  {collection.delivery_time && (
                    <p className="mt-1 text-xs text-muted">
                      Delivered {formatDateTime(collection.delivery_time)}
                    </p>
                  )}
                </div>
                <Link href="/driver/route" className="shrink-0">
                  <Button size="sm" variant="secondary">
                    View stop <ArrowRight className="h-3.5 w-3.5" />
                  </Button>
                </Link>
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
}
