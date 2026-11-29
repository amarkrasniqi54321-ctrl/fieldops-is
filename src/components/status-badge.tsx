import { formatPriority, formatStatus } from "@/lib/format";
import type { Priority, TicketStatus } from "@/lib/api";

export function StatusBadge({ status }: { status: TicketStatus }) {
  return <span className={`badge badge-status badge-${status.toLowerCase()}`}>{formatStatus(status)}</span>;
}

export function PriorityBadge({ priority }: { priority: Priority }) {
  return (
    <span className={`badge badge-priority badge-${priority.toLowerCase()}`}>
      {formatPriority(priority)}
    </span>
  );
}
