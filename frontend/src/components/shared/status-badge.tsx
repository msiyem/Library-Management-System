import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

type Tone = "success" | "warning" | "danger";

const STATUS_TONE: Record<string, Tone> = {
  borrowed: "warning",
  overdue: "danger",
  returned: "success",
  pending: "warning",
  accepted: "success",
  rejected: "danger",
  cancelled: "danger",
};

const STATUS_LABEL: Record<string, string> = {
  borrowed: "Borrowed",
  overdue: "Overdue",
  returned: "Returned",
  pending: "Pending",
  accepted: "Accepted",
  rejected: "Rejected",
  cancelled: "Cancelled",
};

const toneClasses: Record<Tone, string> = {
  success:
    "bg-emerald-500/15 text-emerald-700 hover:bg-emerald-500/25 dark:bg-emerald-500/10 dark:text-emerald-400 dark:hover:bg-emerald-500/20 border-0",
  warning:
    "bg-amber-500/15 text-amber-700 hover:bg-amber-500/25 dark:bg-amber-500/10 dark:text-amber-400 dark:hover:bg-amber-500/20 border-0",
  danger: "bg-red-500/15 text-red-700 hover:bg-red-500/25 dark:bg-red-500/10 dark:text-red-400 dark:hover:bg-red-500/20 border-0",
};

export function StatusBadge({ status, className }: { status: string; className?: string }) {
  const tone = STATUS_TONE[status] ?? "warning";
  return (
    <Badge variant="outline" className={cn(toneClasses[tone], className)}>
      {STATUS_LABEL[status] ?? status}
    </Badge>
  );
}
