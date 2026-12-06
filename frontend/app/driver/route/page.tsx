"use client";

import { CheckCircle2, MapPin, Navigation, Truck } from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";

import { RouteMapPanel } from "@/components/maps/RouteMapPanel";
import type { MapStop } from "@/components/maps/RouteMap";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { Modal } from "@/components/ui/Modal";
import { useToast } from "@/components/ui/Toast";
import {
  Button,
  Card,
  CardHeader,
  EmptyState,
  Field,
  Input,
  LoadingBlock,
  Select,
} from "@/components/ui/primitives";
import { ApiError } from "@/lib/api";
import { formatKg } from "@/lib/utils";
import { collectionService, facilityService, requestService, routeService } from "@/services";
import type { Collection, Facility, RouteAssignment, WasteRequest } from "@/types";

export default function DriverRoutePage() {
  const { toast } = useToast();
  const [requests, setRequests] = useState<WasteRequest[]>([]);
  const [collections, setCollections] = useState<Collection[]>([]);
  const [facilities, setFacilities] = useState<Facility[]>([]);
  const [routes, setRoutes] = useState<RouteAssignment[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");

  const [pickupTarget, setPickupTarget] = useState<Collection | null>(null);
  const [deliveryTarget, setDeliveryTarget] = useState<Collection | null>(null);
  const [actualWeight, setActualWeight] = useState("");
  const [facilityId, setFacilityId] = useState("");
  const [working, setWorking] = useState(false);

  const load = useCallback(async () => {
    setLoadError("");
    try {
      const [requestData, collectionData, facilityData, routeData] = await Promise.all([
        requestService.list({ page_size: 100 }),
        collectionService.list({ page_size: 100 }),
        facilityService.list(),
        routeService.list(),
      ]);
      setRequests(requestData.items);
      setCollections(collectionData.items);
      setFacilities(facilityData);
      setRoutes(routeData);
    } catch (error) {
      setLoadError(error instanceof Error ? error.message : "Unable to load your route.");
    }
  }, []);

  useEffect(() => {
    load()
      .catch(() => undefined)
      .finally(() => setLoading(false));
  }, [load]);

  const collectionByRequest = useMemo(() => {
    const map = new Map<number, Collection>();
    collections.forEach((c) => map.set(c.request_id, c));
    return map;
  }, [collections]);

  const activeRoute = routes.find((route) => route.route_status === "planned") ?? routes[0];
  const sequenceByRequest = useMemo(() => {
    const map = new Map<number, number>();
    activeRoute?.route_sequence.forEach((stop) => map.set(stop.request_id, stop.sequence));
    return map;
  }, [activeRoute]);

  const orderedRequests = useMemo(
    () =>
      [...requests].sort((a, b) => {
        const aSequence = sequenceByRequest.get(a.id);
        const bSequence = sequenceByRequest.get(b.id);
        if (aSequence != null && bSequence != null) return aSequence - bSequence;
        if (aSequence != null) return -1;
        if (bSequence != null) return 1;
        return a.created_at.localeCompare(b.created_at);
      }),
    [requests, sequenceByRequest],
  );

  const routeStopByRequest = new Map(
    (activeRoute?.route_sequence ?? []).map((stop) => [stop.request_id, stop]),
  );
  const stops: MapStop[] = orderedRequests.flatMap((request, index) => {
    const routeStop = routeStopByRequest.get(request.id);
    const latitude = routeStop?.latitude ?? request.latitude;
    const longitude = routeStop?.longitude ?? request.longitude;
    if (latitude == null || longitude == null) return [];

    const collection = collectionByRequest.get(request.id);
    const done = collection?.status === "delivered" || collection?.status === "picked_up";
    return [{
      latitude,
      longitude,
      label: `${request.request_number} · ${request.vegetable_type}`,
      sequence: routeStop?.sequence ?? sequenceByRequest.get(request.id) ?? index + 1,
      detail: `${request.stall_number ? `Stall ${request.stall_number} · ` : ""}${formatKg(request.estimated_weight)}${
        routeStop?.location_is_approximate ? " - approximate market location" : ""
      }`,
      color: done ? "#64748B" : "#15803D",
    }];
  });

  const handlePickup = async () => {
    if (!pickupTarget) return;
    const weight = Number(actualWeight);
    if (!weight || weight <= 0) {
      toast("Enter a valid actual weight", "error");
      return;
    }
    setWorking(true);
    try {
      await collectionService.pickup(pickupTarget.id, { actual_weight: weight });
      toast("Pickup confirmed.", "success");
      setPickupTarget(null);
      setActualWeight("");
      await load();
    } catch (error) {
      toast(error instanceof ApiError ? error.message : "Pickup failed", "error");
    } finally {
      setWorking(false);
    }
  };

  const handleDelivery = async () => {
    if (!deliveryTarget) return;
    setWorking(true);
    try {
      await collectionService.delivery(deliveryTarget.id, {
        facility_id: facilityId ? Number(facilityId) : null,
      });
      toast("Delivery confirmed.", "success");
      setDeliveryTarget(null);
      setFacilityId("");
      await load();
    } catch (error) {
      toast(error instanceof ApiError ? error.message : "Delivery failed", "error");
    } finally {
      setWorking(false);
    }
  };

  if (loading) return <LoadingBlock label="Loading your route..." />;

  return (
    <div>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-ink">My Route</h1>
          <p className="mt-1 text-sm text-muted">
            Confirm pickups with the real weight, then mark deliveries to the facility.
          </p>
        </div>
        <Link href="/driver/assigned">
          <Button variant="secondary">Assigned pickups</Button>
        </Link>
      </div>

      {loadError && (
        <Card className="mt-6 border-red-200">
          <div className="flex flex-col gap-3 p-5 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-sm text-red-700">{loadError}</p>
            <Button variant="outline" onClick={() => void load()}>Retry</Button>
          </div>
        </Card>
      )}

      {activeRoute && (
        <Card className="mt-6">
          <CardHeader
            title={`Route ${activeRoute.id}`}
            subtitle={`Assigned ${activeRoute.assigned_date}${activeRoute.is_simulated ? " · estimated route" : ""}`}
          />
          <div className="grid gap-4 px-5 pb-5 sm:grid-cols-3">
            <div>
              <p className="text-xs text-muted">Stops</p>
              <p className="font-semibold text-ink">{activeRoute.route_sequence.length}</p>
            </div>
            <div>
              <p className="text-xs text-muted">Estimated distance</p>
              <p className="font-semibold text-ink">
                {activeRoute.total_distance_m == null
                  ? "—"
                  : `${(activeRoute.total_distance_m / 1000).toFixed(1)} km`}
              </p>
            </div>
            <div>
              <p className="text-xs text-muted">Estimated duration</p>
              <p className="font-semibold text-ink">
                {activeRoute.estimated_duration_s == null
                  ? "—"
                  : `${Math.round(activeRoute.estimated_duration_s / 60)} min`}
              </p>
            </div>
          </div>
        </Card>
      )}

      {stops.length === 0 ? (
        <Card className="mt-6">
          <EmptyState
            title={requests.length === 0 ? "No route assigned" : "No stops with locations"}
            description={
              requests.length === 0
                ? "Your route will appear here after an administrator assigns your vehicle and plans pickups."
                : "Your assigned requests will appear on the map once they have coordinates."
            }
            icon={<MapPin className="h-5 w-5" />}
          />
        </Card>
      ) : (
        <Card className="mt-6 overflow-hidden">
          <RouteMapPanel stops={stops} height="380px" />
        </Card>
      )}

      <Card className="mt-6">
        <CardHeader
          title="Collection stops"
          subtitle={`${requests.length} assigned${activeRoute ? " · ordered by your route" : ""}`}
        />
        {requests.length === 0 ? (
          <EmptyState title="Nothing assigned" description="Check back after your administrator plans a route." />
        ) : (
          <div className="divide-y divide-slate-50">
            {orderedRequests.map((request, index) => {
              const collection = collectionByRequest.get(request.id);
              return (
                <div key={request.id} className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-ink">
                      {request.vegetable_type}
                      <span className="ml-2 text-xs text-muted">
                        {sequenceByRequest.get(request.id) ?? index + 1}. {request.request_number}
                      </span>
                    </p>
                    <p className="text-xs text-muted">
                      {request.stall_number ? `Stall ${request.stall_number} · ` : ""}
                      Estimated {formatKg(request.estimated_weight)}
                      {collection?.actual_weight ? ` · Actual ${formatKg(collection.actual_weight)}` : ""}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <StatusBadge status={collection?.status || request.status} />
                    {collection && collection.status === "pending" && (
                      <Button size="sm" onClick={() => setPickupTarget(collection)}>
                        <Truck className="h-3.5 w-3.5" /> Confirm pickup
                      </Button>
                    )}
                    {collection && collection.status === "picked_up" && (
                      <Button size="sm" variant="secondary" onClick={() => setDeliveryTarget(collection)}>
                        <CheckCircle2 className="h-3.5 w-3.5" /> Confirm delivery
                      </Button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </Card>

      <Modal
        open={!!pickupTarget}
        onClose={() => setPickupTarget(null)}
        title="Confirm pickup"
        footer={
          <>
            <Button variant="outline" onClick={() => setPickupTarget(null)} disabled={working}>
              Cancel
            </Button>
            <Button onClick={handlePickup} loading={working}>
              Confirm pickup
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          <p className="text-sm text-muted">
            Record the actual weight collected. This is stored separately from the distributor&apos;s estimate.
          </p>
          <Field label="Actual weight (kg)" required>
            <Input
              type="number"
              min="0.1"
              step="0.1"
              value={actualWeight}
              onChange={(e) => setActualWeight(e.target.value)}
              placeholder="e.g. 42.5"
            />
          </Field>
        </div>
      </Modal>

      <Modal
        open={!!deliveryTarget}
        onClose={() => setDeliveryTarget(null)}
        title="Confirm delivery"
        footer={
          <>
            <Button variant="outline" onClick={() => setDeliveryTarget(null)} disabled={working}>
              Cancel
            </Button>
            <Button onClick={handleDelivery} loading={working}>
              <Navigation className="h-4 w-4" /> Confirm delivery
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          <p className="text-sm text-muted">Deliver the batch to a processing facility.</p>
          <Field label="Processing facility">
            <Select value={facilityId} onChange={(e) => setFacilityId(e.target.value)}>
              <option value="">Select a facility</option>
              {facilities.map((facility) => (
                <option key={facility.id} value={facility.id}>
                  {facility.name}
                </option>
              ))}
            </Select>
          </Field>
        </div>
      </Modal>
    </div>
  );
}
