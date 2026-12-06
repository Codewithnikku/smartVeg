"use client";

import { cn, titleCase } from "@/lib/utils";

const STATUS_STYLES: Record<string, string> = {
  // request lifecycle
  submitted: "bg-slate-100 text-slate-700",
  verified: "bg-indigo-100 text-indigo-700",
  assigned: "bg-amber-100 text-amber-800",
  collected: "bg-cyan-100 text-cyan-800",
  delivered: "bg-teal-100 text-teal-800",
  processing: "bg-purple-100 text-purple-700",
  processed: "bg-green-100 text-green-800",
  rejected: "bg-red-100 text-red-700",
  exception: "bg-orange-100 text-orange-800",
  failed_pickup: "bg-rose-100 text-rose-700",
  // vehicle
  available: "bg-green-100 text-green-800",
  in_transit: "bg-blue-100 text-blue-800",
  maintenance: "bg-slate-200 text-slate-700",
  inactive: "bg-slate-200 text-slate-600",
  // batch
  open: "bg-slate-100 text-slate-700",
  received: "bg-indigo-100 text-indigo-700",
  // collection
  pending: "bg-amber-100 text-amber-800",
  picked_up: "bg-cyan-100 text-cyan-800",
  failed: "bg-red-100 text-red-700",
  // processing record
  completed: "bg-green-100 text-green-800",
  // priority
  normal: "bg-slate-100 text-slate-700",
  high: "bg-orange-100 text-orange-800",
  urgent: "bg-red-100 text-red-700",
};

export function StatusBadge({ status, className }: { status?: string | null; className?: string }) {
  const key = (status || "unknown").toLowerCase();
  const style = STATUS_STYLES[key] || "bg-slate-100 text-slate-700";
  return (
    <span className={cn("badge", style, className)}>
      <span className="h-1.5 w-1.5 rounded-full bg-current opacity-70" />
      {titleCase(key)}
    </span>
  );
}
