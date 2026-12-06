"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";

import { Button } from "@/components/ui/primitives";

export function Pagination({
  page,
  pages,
  total,
  onPage,
}: {
  page: number;
  pages: number;
  total?: number;
  onPage: (page: number) => void;
}) {
  if (pages <= 1) {
    return (
      <div className="flex items-center justify-between px-1 py-3 text-xs text-muted">
        <span>{total !== undefined ? `${total} records` : ""}</span>
      </div>
    );
  }
  return (
    <div className="flex items-center justify-between px-1 py-3">
      <span className="text-xs text-muted">
        Page {page} of {pages}
        {total !== undefined ? ` · ${total} records` : ""}
      </span>
      <div className="flex gap-2">
        <Button size="sm" variant="outline" disabled={page <= 1} onClick={() => onPage(page - 1)}>
          <ChevronLeft className="h-4 w-4" /> Prev
        </Button>
        <Button size="sm" variant="outline" disabled={page >= pages} onClick={() => onPage(page + 1)}>
          Next <ChevronRight className="h-4 w-4" />
        </Button>
      </div>
    </div>
  );
}
