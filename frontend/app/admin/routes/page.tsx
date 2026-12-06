"use client";

import { Route as RouteIcon, Sparkles } from "lucide-react";
import { useEffect, useMemo, useState } from "react";

import { RouteMapPanel } from "@/components/maps/RouteMapPanel";
import type { MapStop } from "@/components/maps/RouteMap";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { useToast } from "@/components/ui/Toast";
import { Button, Card, CardHeader, EmptyState, Field, LoadingBlock, Select } from "@/components/ui/primitives";
import { ApiError } from "@/lib/api";
import { formatDistance, formatDuration, formatKg, titleCase } from "@/lib/utils";
import { facilityService, requestService, routeService, vehicleService } from "@/services";
import type { Facility, RouteResult, Vehicle, WasteRequest } from "@/types";

export default function AdminRoutesPage() {
  const { toast } = useToast();
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [facilities, setFacilities] = useState<Facility[]>([]);
  const [verified, setVerified] = useState<WasteRequest[]>([]);
  const [routeHistory, setRouteHistory] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const [vehicleId, setVehicleId] = useState("");
  const [facilityId, setFacilityId] = useState("");
  const [selected, setSelected] = useState<number[]>([]);
  const [result, setResult] = useState<RouteResult | null>(null);
  const [working, setWorking] = useState(false);

  const load = async () => {
    const [vehicleData, facilityData, requestData, history] = await Promise.all([
      vehicleService.list({ page_size: 100 }),
      facilityService.list(),
      requestService.list({ status: "verified", page_size: 100 }),
      routeService.list(),
    ]);
    setVehicles(vehicleData.items);
    setFacilities(facilityData);
    setVerified(requestData.items);
    setRouteHistory(history);
  };

  useEffect(() => {
    load()
      .catch(() => undefined)
      .finally(() => setLoading(false));
  }, []);

  const selectedWeight = useMemo(
    () =>
      verified
        .filter((r) => selected.includes(r.id))
        .reduce((sum, r) => sum + r.estimated_weight, 0),
    [verified, selected],
  );

  const toggle = (id: number) =>
    setSelected((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));

  const optimize = async () => {
    if (!vehicleId) {
      toast("Select a vehicle first", "error");
      return;
    }
    if (selected.length === 0) {
      toast("Select at least one request", "error");
      return;
    }
    setWorking(true);
    try {
      const response = await routeService.optimize({
        vehicle_id: Number(vehicleId),
        request_ids: selected,
        facility_id: facilityId ? Number(facilityId) : null,
      });
      setResult(response);
      toast("Route optimized and batch assigned.", "success");
      await load();
      setSelected([]);
    } catch (error) {
      toast(error instanceof ApiError ? error.message : "Optimization failed", "error");
    } finally {
      setWorking(false);
    }
  };

  const mapStops: MapStop[] = result
    ? result.stops.map((stop) => ({
        latitude: stop.latitude,
        longitude: stop.longitude,
        label: `${stop.sequence}. ${stop.request_number}`,
        sequence: stop.sequence,
        detail: `${stop.distributor_name || "Distributor"} · ${formatKg(stop.estimated_weight)}${
          stop.location_is_approximate ? " - approximate market location" : ""
        }`,
      }))
    : [];

  if (loading) return <LoadingBlock label="Loading route planner..." />;

  return (
    <div>
      <h1 className="text-2xl font-bold text-ink">Route Optimization</h1>
      <p className="mt-1 text-sm text-muted">
        Group verified requests into a capacity-aware route and assign them to a vehicle.
      </p>

      <div className="mt-6 grid gap-6 lg:grid-cols-5">
        <Card className="lg:col-span-2">
          <CardHeader title="Plan a route" />
          <div className="space-y-5 p-5">
            <Field label="Vehicle" required>
              <Select value={vehicleId} onChange={(e) => setVehicleId(e.target.value)}>
                <option value="">Select a vehicle</option>
                {vehicles.map((vehicle) => (
                  <option key={vehicle.id} value={vehicle.id}>
                    {vehicle.registration_number} · {vehicle.capacity_kg} kg ({titleCase(vehicle.availability_status)})
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="Destination facility">
              <Select value={facilityId} onChange={(e) => setFacilityId(e.target.value)}>
                <option value="">Select a facility (optional)</option>
                {facilities.map((facility) => (
                  <option key={facility.id} value={facility.id}>
                    {facility.name}
                  </option>
                ))}
              </Select>
            </Field>

            <div>
              <div className="mb-2 flex items-center justify-between">
                <p className="text-sm font-medium text-ink">Verified requests</p>
                <span className="text-xs text-muted">
                  {selected.length} selected · {formatKg(selectedWeight)}
                </span>
              </div>
              {verified.length === 0 ? (
                <p className="rounded-xl border border-slate-100 bg-surface p-4 text-sm text-muted">
                  No verified requests are waiting. Verify requests first.
                </p>
              ) : (
                <div className="max-h-64 space-y-1.5 overflow-y-auto rounded-xl border border-slate-100 p-2">
                  {verified.map((request) => (
                    <label
                      key={request.id}
                      className="flex cursor-pointer items-center gap-3 rounded-lg px-2 py-2 text-sm hover:bg-slate-50"
                    >
                      <input
                        type="checkbox"
                        className="h-4 w-4 accent-[#15803D]"
                        checked={selected.includes(request.id)}
                        onChange={() => toggle(request.id)}
                      />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate font-medium text-ink">
                          {request.vegetable_type}
                          <span className="ml-2 text-xs text-muted">{request.request_number}</span>
                        </span>
                        <span className="block text-xs text-muted">
                          {request.stall_number ? `Stall ${request.stall_number} · ` : ""}
                          {formatKg(request.estimated_weight)}
                        </span>
                      </span>
                    </label>
                  ))}
                </div>
              )}
            </div>

            <Button className="w-full" onClick={optimize} loading={working} disabled={verified.length === 0}>
              <Sparkles className="h-4 w-4" /> Optimize & assign
            </Button>
          </div>
        </Card>

        <div className="lg:col-span-3">
          {result ? (
            <Card>
              <CardHeader
                title="Optimized route"
                subtitle={`${result.stops.length} stops · ${result.vehicle_registration || ""}`}
                action={
                  result.is_simulated ? (
                    <span className="badge bg-amber-100 text-amber-800">Simulated geometry</span>
                  ) : (
                    <span className="badge bg-green-100 text-green-800">OSRM road route</span>
                  )
                }
              />
              <div className="p-5">
                <div className="mb-4 grid grid-cols-3 gap-3 text-center">
                  <Stat label="Distance" value={formatDistance(result.total_distance_m)} />
                  <Stat label="Duration" value={formatDuration(result.estimated_duration_s)} />
                  <Stat label="Total weight" value={formatKg(result.total_estimated_weight)} />
                </div>
                <RouteMapPanel stops={mapStops} geometry={result.geometry} height="340px" />
                <ol className="mt-4 space-y-2">
                  {result.stops.map((stop) => (
                    <li key={stop.request_id} className="flex items-center justify-between text-sm">
                      <span className="text-ink">
                        <span className="mr-2 inline-flex h-5 w-5 items-center justify-center rounded-full bg-primary text-xs text-white">
                          {stop.sequence}
                        </span>
                        {stop.request_number} · {stop.distributor_name || "Distributor"}
                      </span>
                      <span className="text-xs text-muted">
                        +{formatDistance(stop.distance_from_previous_m)} · {formatKg(stop.estimated_weight)}
                      </span>
                    </li>
                  ))}
                </ol>
              </div>
            </Card>
          ) : (
            <Card className="flex h-full items-center justify-center">
              <EmptyState
                title="No route planned yet"
                description="Select a vehicle and verified requests, then optimize."
                icon={<RouteIcon className="h-5 w-5" />}
              />
            </Card>
          )}
        </div>
      </div>

      <Card className="mt-6">
        <CardHeader title="Recent route assignments" subtitle="Most recent optimized routes" />
        {routeHistory.length === 0 ? (
          <EmptyState title="No routes yet" description="Optimized routes will be recorded here." />
        ) : (
          <div className="divide-y divide-slate-50">
            {routeHistory.slice(0, 8).map((route) => (
              <div key={route.id} className="flex items-center justify-between gap-4 px-5 py-3.5">
                <div>
                  <p className="text-sm font-medium text-ink">
                    Route #{route.id}
                    <span className="ml-2 text-xs text-muted">
                      {Array.isArray(route.route_sequence) ? route.route_sequence.length : 0} stops
                    </span>
                  </p>
                  <p className="text-xs text-muted">
                    {formatDistance(route.total_distance_m)} · {formatKg(route.total_estimated_weight)} ·{" "}
                    {route.assigned_date}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  {route.is_simulated && <span className="badge bg-amber-100 text-amber-800">Simulated</span>}
                  <StatusBadge status={route.route_status} />
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl border border-slate-100 bg-surface p-3">
      <p className="text-xs font-medium uppercase tracking-wide text-muted">{label}</p>
      <p className="mt-1 font-semibold text-ink">{value}</p>
    </div>
  );
}
