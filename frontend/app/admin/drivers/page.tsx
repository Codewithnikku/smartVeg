"use client";

import { UserCog } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import Link from "next/link";

import { Modal } from "@/components/ui/Modal";
import { DataTable, Td, Th } from "@/components/ui/Table";
import { useToast } from "@/components/ui/Toast";
import { Button, Card, EmptyState, Field, LoadingBlock, Select } from "@/components/ui/primitives";
import { ApiError } from "@/lib/api";
import { driverService, vehicleService } from "@/services";
import type { Driver, Vehicle } from "@/types";

export default function AdminDriversPage() {
  const { toast } = useToast();
  const [drivers, setDrivers] = useState<Driver[]>([]);
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [target, setTarget] = useState<Driver | null>(null);
  const [vehicleId, setVehicleId] = useState("");
  const [working, setWorking] = useState(false);

  const load = useCallback(async () => {
    setLoadError("");
    try {
      const [driverData, vehicleData] = await Promise.all([
        driverService.list({ page_size: 100 }),
        vehicleService.list({ page_size: 100 }),
      ]);
      setDrivers(driverData.items);
      setVehicles(vehicleData.items);
    } catch (error) {
      setLoadError(error instanceof Error ? error.message : "Unable to load drivers.");
    }
  }, []);

  useEffect(() => {
    void load().finally(() => setLoading(false));
  }, [load]);

  const save = async () => {
    if (!target) return;
    setWorking(true);
    try {
      await driverService.update(target.id, { vehicle_id: vehicleId ? Number(vehicleId) : null });
      toast("Driver assignment updated.", "success");
      setTarget(null);
      await load();
    } catch (error) {
      toast(error instanceof ApiError ? error.message : "Update failed", "error");
    } finally {
      setWorking(false);
    }
  };

  if (loading) return <LoadingBlock label="Loading drivers..." />;

  return (
    <div>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-ink">Drivers</h1>
          <p className="mt-1 text-sm text-muted">Assign collection drivers to vehicles.</p>
        </div>
        <Link href="/admin/routes" className="text-sm font-medium text-primary hover:underline">
          Plan collection routes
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

      <Card className="mt-6">
        {loadError ? (
          <div className="p-5 text-sm text-muted">Driver data could not be loaded.</div>
        ) : drivers.length === 0 ? (
          <EmptyState
            title="No drivers"
            description="Create a driver account under User Accounts first."
            icon={<UserCog className="h-5 w-5" />}
          />
        ) : (
          <DataTable
            columns={
              <>
                <Th>Driver</Th>
                <Th>Email</Th>
                <Th>Phone</Th>
                <Th>Vehicle</Th>
                <Th />
              </>
            }
          >
            {drivers.map((driver) => (
              <tr key={driver.id}>
                <Td className="font-medium">{driver.name || `Driver #${driver.id}`}</Td>
                <Td>{driver.email || "—"}</Td>
                <Td>{driver.phone || "—"}</Td>
                <Td>{driver.vehicle_registration || <span className="text-muted">Not assigned</span>}</Td>
                <Td>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      setTarget(driver);
                      setVehicleId(driver.vehicle_id ? String(driver.vehicle_id) : "");
                    }}
                  >
                    Assign vehicle
                  </Button>
                </Td>
              </tr>
            ))}
          </DataTable>
        )}
      </Card>

      <Modal
        open={!!target}
        onClose={() => setTarget(null)}
        title="Assign vehicle"
        footer={
          <>
            <Button variant="outline" onClick={() => setTarget(null)} disabled={working}>
              Cancel
            </Button>
            <Button onClick={save} loading={working}>
              Save
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          <p className="text-sm text-muted">
            Assigning a vehicle to {target?.name || "this driver"} will release any previously held vehicle.
          </p>
          <Field label="Vehicle">
            <Select value={vehicleId} onChange={(e) => setVehicleId(e.target.value)}>
              <option value="">No vehicle</option>
              {vehicles.map((vehicle) => (
                <option key={vehicle.id} value={vehicle.id}>
                  {vehicle.registration_number} · {vehicle.capacity_kg} kg
                </option>
              ))}
            </Select>
          </Field>
        </div>
      </Modal>
    </div>
  );
}
