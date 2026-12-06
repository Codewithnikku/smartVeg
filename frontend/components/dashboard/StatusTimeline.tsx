import { titleCase } from "@/lib/utils";
import type { StatusHistory } from "@/types";

export function StatusTimeline({ history }: { history: StatusHistory[] }) {
  if (!history || history.length === 0) {
    return <p className="px-5 py-6 text-sm text-muted">No status history recorded.</p>;
  }
  const ordered = [...history].sort(
    (a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime(),
  );
  return (
    <ol className="relative space-y-5 px-5 py-4">
      {ordered.map((entry, index) => (
        <li key={entry.id ?? index} className="relative pl-7">
          <span className="absolute left-0 top-1 flex h-4 w-4 items-center justify-center rounded-full border-2 border-primary bg-white">
            <span className="h-1.5 w-1.5 rounded-full bg-primary" />
          </span>
          {index < ordered.length - 1 && (
            <span className="absolute left-[7px] top-5 h-[calc(100%+4px)] w-px bg-slate-200" />
          )}
          <div>
            <p className="text-sm font-medium text-ink">
              {entry.previous_status ? `${titleCase(entry.previous_status)} → ` : ""}
              {titleCase(entry.new_status)}
            </p>
            <p className="text-xs text-muted">
              {new Date(entry.timestamp).toLocaleString()}
              {entry.changed_by_user_id ? ` · user #${entry.changed_by_user_id}` : ""}
            </p>
            {entry.notes && <p className="mt-1 text-xs text-muted">{entry.notes}</p>}
          </div>
        </li>
      ))}
    </ol>
  );
}
