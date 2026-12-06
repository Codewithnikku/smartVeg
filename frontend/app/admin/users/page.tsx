"use client";

import { Plus, Search, UserX } from "lucide-react";
import { useCallback, useEffect, useState } from "react";

import { ConfirmDialog, Modal } from "@/components/ui/Modal";
import { DataTable, Td, Th } from "@/components/ui/Table";
import { Pagination } from "@/components/ui/Pagination";
import { useToast } from "@/components/ui/Toast";
import { Button, Card, EmptyState, Field, Input, LoadingBlock, Select } from "@/components/ui/primitives";
import { ApiError } from "@/lib/api";
import { ROLE_LABEL } from "@/lib/roles";
import { formatDate } from "@/lib/utils";
import { userService } from "@/services";
import type { Page, User, UserRole } from "@/types";

const ROLES: UserRole[] = ["distributor", "driver", "admin", "facility_operator"];

export default function AdminUsersPage() {
  const { toast } = useToast();
  const [data, setData] = useState<Page<User> | null>(null);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [role, setRole] = useState("");
  const [page, setPage] = useState(1);

  const [creating, setCreating] = useState(false);
  const [deactivateTarget, setDeactivateTarget] = useState<User | null>(null);
  const [working, setWorking] = useState(false);

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [newRole, setNewRole] = useState<UserRole>("driver");

  const load = useCallback(() => {
    setLoading(true);
    userService
      .list({ role: role || undefined, search: search || undefined, page, page_size: 10 })
      .then(setData)
      .catch(() => undefined)
      .finally(() => setLoading(false));
  }, [role, search, page]);

  useEffect(load, [load]);

  const create = async () => {
    if (name.trim().length < 2 || !email.includes("@") || password.length < 8) {
      toast("Provide a name, valid email and an 8+ character password", "error");
      return;
    }
    setWorking(true);
    try {
      await userService.create({ name: name.trim(), email: email.trim(), phone, password, role: newRole });
      toast("User account created.", "success");
      setCreating(false);
      setName("");
      setEmail("");
      setPhone("");
      setPassword("");
      load();
    } catch (error) {
      toast(error instanceof ApiError ? error.message : "Create failed", "error");
    } finally {
      setWorking(false);
    }
  };

  const confirmDeactivate = async () => {
    if (!deactivateTarget) return;
    setWorking(true);
    try {
      await userService.deactivate(deactivateTarget.id);
      toast("User deactivated.", "success");
      setDeactivateTarget(null);
      load();
    } catch (error) {
      toast(error instanceof ApiError ? error.message : "Failed", "error");
    } finally {
      setWorking(false);
    }
  };

  return (
    <div>
      <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-ink">User Accounts</h1>
          <p className="mt-1 text-sm text-muted">Create and manage accounts for every role.</p>
        </div>
        <Button onClick={() => setCreating(true)}>
          <Plus className="h-4 w-4" /> Add user
        </Button>
      </div>

      <Card>
        <div className="flex flex-col gap-3 border-b border-slate-100 p-4 sm:flex-row sm:items-center">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <Input
              className="pl-9"
              placeholder="Search by name or email"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
            />
          </div>
          <Select
            className="sm:w-56"
            value={role}
            onChange={(e) => {
              setRole(e.target.value);
              setPage(1);
            }}
          >
            <option value="">All roles</option>
            {ROLES.map((value) => (
              <option key={value} value={value}>
                {ROLE_LABEL[value]}
              </option>
            ))}
          </Select>
        </div>

        {loading ? (
          <LoadingBlock />
        ) : !data || data.items.length === 0 ? (
          <EmptyState title="No users found" />
        ) : (
          <>
            <DataTable
              columns={
                <>
                  <Th>Name</Th>
                  <Th>Email</Th>
                  <Th>Role</Th>
                  <Th>Joined</Th>
                  <Th>Status</Th>
                  <Th />
                </>
              }
            >
              {data.items.map((user) => (
                <tr key={user.id}>
                  <Td className="font-medium">{user.name}</Td>
                  <Td>{user.email}</Td>
                  <Td>{ROLE_LABEL[user.role]}</Td>
                  <Td className="text-muted">{formatDate(user.created_at)}</Td>
                  <Td>
                    <span className={`badge ${user.is_active ? "bg-green-100 text-green-800" : "bg-slate-200 text-slate-600"}`}>
                      {user.is_active ? "Active" : "Inactive"}
                    </span>
                  </Td>
                  <Td>
                    {user.is_active && (
                      <button
                        onClick={() => setDeactivateTarget(user)}
                        className="rounded-lg p-1.5 text-red-600 hover:bg-red-50"
                        title="Deactivate"
                      >
                        <UserX className="h-4 w-4" />
                      </button>
                    )}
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

      <Modal
        open={creating}
        onClose={() => setCreating(false)}
        title="Add user"
        footer={
          <>
            <Button variant="outline" onClick={() => setCreating(false)} disabled={working}>
              Cancel
            </Button>
            <Button onClick={create} loading={working}>
              Create account
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          <Field label="Full name" required>
            <Input value={name} onChange={(e) => setName(e.target.value)} />
          </Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Email" required>
              <Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} />
            </Field>
            <Field label="Phone" required>
              <Input value={phone} onChange={(e) => setPhone(e.target.value)} />
            </Field>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Role" required>
              <Select value={newRole} onChange={(e) => setNewRole(e.target.value as UserRole)}>
                {ROLES.map((value) => (
                  <option key={value} value={value}>
                    {ROLE_LABEL[value]}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="Temporary password" required>
              <Input type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="8+ characters" />
            </Field>
          </div>
          <p className="text-xs text-muted">
            Distributor and driver accounts get a profile automatically. Stall details can be edited
            by the distributor after signing in.
          </p>
        </div>
      </Modal>

      <ConfirmDialog
        open={!!deactivateTarget}
        title="Deactivate user"
        message={`Deactivate ${deactivateTarget?.name}? They will be unable to sign in.`}
        confirmLabel="Deactivate"
        danger
        loading={working}
        onConfirm={confirmDeactivate}
        onCancel={() => setDeactivateTarget(null)}
      />
    </div>
  );
}
