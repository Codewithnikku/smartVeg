import React from "react";

import { cn } from "@/lib/utils";

export function StatCard({
  label,
  value,
  icon,
  hint,
  tone = "green",
  iconBg,
}: {
  label: string;
  value: React.ReactNode;
  icon?: React.ReactNode;
  hint?: string;
  tone?: "green" | "amber" | "red" | "blue" | "purple";
  iconBg?: string;
}) {
  const tones = {
    green: "bg-primary-light text-primary-dark",
    amber: "bg-amber-100 text-amber-700",
    red: "bg-red-100 text-red-700",
    blue: "bg-blue-100 text-blue-700",
    purple: "bg-purple-100 text-purple-700",
  };
  return (
    <div className="card p-5">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-sm font-medium text-muted">{label}</p>
          <p className="mt-2 text-2xl font-bold text-ink">{value}</p>
          {hint && <p className="mt-1 text-xs text-muted">{hint}</p>}
        </div>
        {icon && (
          <span className={cn("flex h-11 w-11 flex-none items-center justify-center rounded-xl", iconBg ?? tones[tone])}>
            {icon}
          </span>
        )}
      </div>
    </div>
  );
}
