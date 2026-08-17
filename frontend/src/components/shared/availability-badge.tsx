import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

export function AvailabilityBadge({ availableCopies, className }: { availableCopies: number; className?: string }) {
  const isAvailable = availableCopies > 0;
  return (
    <Badge
      variant="outline"
      className={cn(
        "border-0",
        isAvailable
          ? "bg-emerald-500/15 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-400"
          : "bg-rose-500/15 text-rose-700 dark:bg-rose-500/10 dark:text-rose-400",
        className,
      )}
    >
      {isAvailable ? "Available" : "Borrowed"}
    </Badge>
  );
}
