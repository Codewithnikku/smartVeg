"use client";

import { Factory, Plus } from "lucide-react";
import { useCallback, useEffect, useState } from "react";

import { Modal } from "@/components/ui/Modal";
import { useToast } from "@/components/ui/Toast";
import { Button, Card, EmptyState, Field, Input, LoadingBlock, Select } from "@/components/ui/primitives";
import { ApiError } from "@/lib/api";
import { formatKg, formatNumber, titleCase } from "@/lib/utils";
import { facilityService } from "@/services";
import type { Facility } from "@/types";

const TYPES = ["compost", "biogas", "vermicompost", "integrated"];

export default function AdminFacilitiesPage() {
  const { toast } = useToast();
  const [facilities, setFacilities] = useState<Facility[]>([]);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [working, setWorking] = useState(false);

  const [name, setName] = useState("");
  const [type, setType] = useState("compost");
  const [capacity, setCapacity] = useState("");
  const [address, setAddress] = useState("");
  const [lat, setLat] = useState("");
  const [lng, setLng] = useState("");

  const load = useCallback(async () => {
    setFacilities(await facilityService.list());
  }, []);

  useEffect(() => {
    load()
      .catch(() => undefined)
      .finally(() => setLoading(false));
  }, [load]);

  const save = async () => {
    if (name.trim().length < 2 || !Number(capacity) || !address.trim()) {
      toast("Fill in the name, capacity and address", "error");
      return;
    }
    setWorking(true);
    try {
      await facilityService.create({
        name: name.trim(),
        facility_type: type,
        capacity: Number(capacity),
        address: address.trim(),
        latitude: Number(lat) || 0,
        longitude: Number(lng) || 0,
      });
      toast("Facility created.", "success");
      setCreating(false);
      setName("");
      setCapacity("");
      setAddress("");
      setLat("");
      setLng("");
      await load();
    } catch (error) {
      toast(error instanceof ApiError ? error.message : "Create failed", "error");
    } finally {
      setWorking(false);
    }
  };

  if (loading) return <LoadingBlock label="Loading facilities..." />;

  return (
    <div>
      <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-ink">Facilities</h1>
          <p className="mt-1 text-sm text-muted">Processing facilities that receive collected waste.</p>
        </div>
        <Button onClick={() => setCreating(true)}>
          <Plus className="h-4 w-4" /> Add facility
        </Button>
      </div>

      {facilities.length === 0 ? (
        <Card>
          <EmptyState
            title="No facilities"
            description="Add a processing facility to receive delivered batches."
            icon={<Factory className="h-5 w-5" />}
          />
        </Card>
      ) : (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {facilities.map((facility) => (
            <Card key={facility.id} className="p-6">
              <div className="flex items-start justify-between gap-3">
                <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary-light text-primary-dark">
                  <Factory className="h-5 w-5" />
                </span>
                <span className="badge bg-slate-100 text-slate-700">{titleCase(facility.facility_type)}</span>
              </div>
              <h2 className="mt-4 font-semibold text-ink">{facility.name}</h2>
              <p className="mt-1 text-sm text-muted">{facility.address}</p>
              <dl className="mt-4 grid grid-cols-2 gap-3 text-sm">
                <div>
                  <dt className="text-xs uppercase tracking-wide text-muted">Capacity</dt>
                  <dd className="text-ink">{formatKg(facility.capacity)}</dd>
                </div>
                <div>
                  <dt className="text-xs uppercase tracking-wide text-muted">Incoming</dt>
                  <dd className="text-ink">{formatNumber(facility.current_incoming_batches ?? 0)} batches</dd>
                </div>
              </dl>
            </Card>
          ))}
        </div>
      )}

      <Modal
        open={creating}
        onClose={() => setCreating(false)}
        title="Add facility"
        footer={
          <>
            <Button variant="outline" onClick={() => setCreating(false)} disabled={working}>
              Cancel
            </Button>
            <Button onClick={save} loading={working}>
              Create facility
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          <Field label="Name" required>
            <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. GreenCycle Compost Plant" />
          </Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Facility type" required>
              <Select value={type} onChange={(e) => setType(e.target.value)}>
                {TYPES.map((value) => (
                  <option key={value} value={value}>
                    {titleCase(value)}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="Capacity (kg)" required>
              <Input type="number" min="1" value={capacity} onChange={(e) => setCapacity(e.target.value)} />
            </Field>
          </div>
          <Field label="Address" required>
            <Input value={address} onChange={(e) => setAddress(e.target.value)} />
          </Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Latitude">
              <Input type="number" step="0.0001" value={lat} onChange={(e) => setLat(e.target.value)} />
            </Field>
            <Field label="Longitude">
              <Input type="number" step="0.0001" value={lng} onChange={(e) => setLng(e.target.value)} />
            </Field>
          </div>
        </div>
      </Modal>
    </div>
  );
}
