"use client";

import { Pencil, Plus, Trash2, Truck } from "lucide-react";
import { useCallback, useEffect, useState } from "react";

import { StatusBadge } from "@/components/ui/StatusBadge";
import { ConfirmDialog, Modal } from "@/components/ui/Modal";
import { DataTable, Td, Th } from "@/components/ui/Table";
import { useToast } from "@/components/ui/Toast";
import { Button, Card, EmptyState, Field, Input, LoadingBlock, Select } from "@/components/ui/primitives";
import { ApiError } from "@/lib/api";
import { formatKg, titleCase } from "@/lib/utils";
import { vehicleService } from "@/services";
import type { Vehicle } from "@/types";

const STATUSES = ["available", "assigned", "in_transit", "maintenance", "inactive"];

export default function AdminVehiclesPage() {
  const { toast } = useToast();
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState<Vehicle | null>(null);
  const [creating, setCreating] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<Vehicle | null>(null);
  const [working, setWorking] = useState(false);

  const [registration, setRegistration] = useState("");
  const [capacity, setCapacity] = useState("");
  const [status, setStatus] = useState("available");

  const load = useCallback(async () => {
    const data = await vehicleService.list({ page_size: 100 });
    setVehicles(data.items);
  }, []);

  useEffect(() => {
    load()
      .catch(() => undefined)
      .finally(() => setLoading(false));
  }, [load]);

  const openCreate = () => {
    setRegistration("");
    setCapacity("");
    setStatus("available");
    setCreating(true);
  };

  const openEdit = (vehicle: Vehicle) => {
    setRegistration(vehicle.registration_number);
    setCapacity(String(vehicle.capacity_kg));
    setStatus(vehicle.availability_status);
    setEditing(vehicle);
  };

  const save = async () => {
    if (registration.trim().length < 2 || !Number(capacity)) {
      toast("Enter a registration number and a valid capacity", "error");
      return;
    }
    setWorking(true);
    try {
      if (editing) {
        await vehicleService.update(editing.id, {
          registration_number: registration.trim(),
          capacity_kg: Number(capacity),
          availability_status: status,
        });
        toast("Vehicle updated.", "success");
      } else {
        await vehicleService.create({
          registration_number: registration.trim(),
          capacity_kg: Number(capacity),
          availability_status: status,
        });
        toast("Vehicle created.", "success");
      }
      setEditing(null);
      setCreating(false);
      await load();
    } catch (error) {
      toast(error instanceof ApiError ? error.message : "Save failed", "error");
    } finally {
      setWorking(false);
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setWorking(true);
    try {
      await vehicleService.remove(deleteTarget.id);
      toast("Vehicle deleted.", "success");
      setDeleteTarget(null);
      await load();
    } catch (error) {
      toast(error instanceof ApiError ? error.message : "Delete failed", "error");
    } finally {
      setWorking(false);
    }
  };

  if (loading) return <LoadingBlock label="Loading vehicles..." />;

  const open = creating || !!editing;

  return (
    <div>
      <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-ink">Vehicles</h1>
          <p className="mt-1 text-sm text-muted">Manage the collection fleet and its capacity.</p>
        </div>
        <Button onClick={openCreate}>
          <Plus className="h-4 w-4" /> Add vehicle
        </Button>
      </div>

      <Card>
        {vehicles.length === 0 ? (
          <EmptyState
            title="No vehicles"
            description="Add your first collection vehicle."
            icon={<Truck className="h-5 w-5" />}
            action={<Button size="sm" onClick={openCreate}>Add vehicle</Button>}
          />
        ) : (
          <DataTable
            columns={
              <>
                <Th>Registration</Th>
                <Th>Capacity</Th>
                <Th>Current load</Th>
                <Th>Status</Th>
                <Th>Driver</Th>
                <Th />
              </>
            }
          >
            {vehicles.map((vehicle) => (
              <tr key={vehicle.id}>
                <Td className="font-medium">{vehicle.registration_number}</Td>
                <Td>{formatKg(vehicle.capacity_kg)}</Td>
                <Td>{formatKg(vehicle.current_load_kg)}</Td>
                <Td>
                  <StatusBadge status={vehicle.availability_status} />
                </Td>
                <Td>{vehicle.driver_name || "—"}</Td>
                <Td>
                  <div className="flex items-center gap-1.5">
                    <button
                      onClick={() => openEdit(vehicle)}
                      className="rounded-lg p-1.5 text-muted hover:bg-slate-100 hover:text-ink"
                      title="Edit"
                    >
                      <Pencil className="h-4 w-4" />
                    </button>
                    <button
                      onClick={() => setDeleteTarget(vehicle)}
                      className="rounded-lg p-1.5 text-red-600 hover:bg-red-50"
                      title="Delete"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </Td>
              </tr>
            ))}
          </DataTable>
        )}
      </Card>

      <Modal
        open={open}
        onClose={() => {
          setEditing(null);
          setCreating(false);
        }}
        title={editing ? "Edit vehicle" : "Add vehicle"}
        footer={
          <>
            <Button
              variant="outline"
              onClick={() => {
                setEditing(null);
                setCreating(false);
              }}
              disabled={working}
            >
              Cancel
            </Button>
            <Button onClick={save} loading={working}>
              {editing ? "Save changes" : "Create vehicle"}
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          <Field label="Registration number" required>
            <Input value={registration} onChange={(e) => setRegistration(e.target.value)} placeholder="e.g. KA01AB1234" />
          </Field>
          <Field label="Capacity (kg)" required>
            <Input type="number" min="1" step="1" value={capacity} onChange={(e) => setCapacity(e.target.value)} />
          </Field>
          <Field label="Availability status">
            <Select value={status} onChange={(e) => setStatus(e.target.value)}>
              {STATUSES.map((value) => (
                <option key={value} value={value}>
                  {titleCase(value)}
                </option>
              ))}
            </Select>
          </Field>
        </div>
      </Modal>

      <ConfirmDialog
        open={!!deleteTarget}
        title="Delete vehicle"
        message={`Delete ${deleteTarget?.registration_number}? This cannot be undone.`}
        confirmLabel="Delete"
        danger
        loading={working}
        onConfirm={confirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
