"use client";

import { Save } from "lucide-react";
import { useEffect, useState } from "react";

import { useToast } from "@/components/ui/Toast";
import { Button, Card, CardHeader, Field, Input, LoadingBlock, Select } from "@/components/ui/primitives";
import { ApiError } from "@/lib/api";
import { ROLE_LABEL } from "@/lib/roles";
import { distributorService, marketService } from "@/services";
import { useAuthStore } from "@/store/auth";
import type { Market } from "@/types";

interface Profile {
  id: number;
  user_id: number;
  market_id?: number | null;
  stall_number: string;
  latitude?: number | null;
  longitude?: number | null;
}

export default function DistributorProfilePage() {
  const { toast } = useToast();
  const user = useAuthStore((s) => s.user);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [markets, setMarkets] = useState<Market[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    Promise.all([distributorService.profile(), marketService.list()])
      .then(([profileData, marketList]) => {
        setProfile(profileData);
        setMarkets(marketList);
      })
      .catch(() => toast("Could not load your profile", "error"))
      .finally(() => setLoading(false));
  }, [toast]);

  const update = (patch: Partial<Profile>) => setProfile((prev) => (prev ? { ...prev, ...patch } : prev));

  const save = async () => {
    if (!profile) return;
    setSaving(true);
    try {
      await distributorService.updateProfile({
        stall_number: profile.stall_number,
        market_id: profile.market_id ?? null,
        latitude: profile.latitude ?? null,
        longitude: profile.longitude ?? null,
      });
      toast("Profile updated successfully.", "success");
    } catch (error) {
      toast(error instanceof ApiError ? error.message : "Update failed", "error");
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <LoadingBlock label="Loading profile..." />;
  if (!profile) return <p className="text-sm text-muted">Profile unavailable.</p>;

  return (
    <div className="mx-auto max-w-3xl">
      <h1 className="text-2xl font-bold text-ink">Profile</h1>
      <p className="mt-1 text-sm text-muted">Manage your stall details and location.</p>

      <div className="mt-6 space-y-6">
        <Card>
          <CardHeader title="Account" subtitle={ROLE_LABEL[user?.role || "distributor"]} />
          <dl className="grid gap-4 p-5 sm:grid-cols-2">
            <div>
              <dt className="text-xs font-medium uppercase tracking-wide text-muted">Name</dt>
              <dd className="mt-0.5 text-sm text-ink">{user?.name}</dd>
            </div>
            <div>
              <dt className="text-xs font-medium uppercase tracking-wide text-muted">Email</dt>
              <dd className="mt-0.5 text-sm text-ink">{user?.email}</dd>
            </div>
            <div>
              <dt className="text-xs font-medium uppercase tracking-wide text-muted">Phone</dt>
              <dd className="mt-0.5 text-sm text-ink">{user?.phone}</dd>
            </div>
          </dl>
        </Card>

        <Card>
          <CardHeader title="Stall details" />
          <div className="grid gap-5 p-5 sm:grid-cols-2">
            <Field label="Stall number" required>
              <Input
                value={profile.stall_number}
                onChange={(e) => update({ stall_number: e.target.value })}
              />
            </Field>
            <Field label="Market">
              <Select
                value={profile.market_id ?? ""}
                onChange={(e) => update({ market_id: e.target.value ? Number(e.target.value) : null })}
              >
                <option value="">Select a market</option>
                {markets.map((market) => (
                  <option key={market.id} value={market.id}>
                    {market.name}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="Latitude" hint="Used for route optimization">
              <Input
                type="number"
                step="0.0001"
                value={profile.latitude ?? ""}
                onChange={(e) => update({ latitude: e.target.value ? Number(e.target.value) : null })}
              />
            </Field>
            <Field label="Longitude" hint="Used for route optimization">
              <Input
                type="number"
                step="0.0001"
                value={profile.longitude ?? ""}
                onChange={(e) => update({ longitude: e.target.value ? Number(e.target.value) : null })}
              />
            </Field>
          </div>
          <div className="flex justify-end border-t border-slate-100 px-5 py-4">
            <Button onClick={save} loading={saving}>
              <Save className="h-4 w-4" /> Save changes
            </Button>
          </div>
        </Card>
      </div>
    </div>
  );
}
