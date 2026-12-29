import { cn } from "@/lib/utils";

export function Skeleton({ className }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={cn(
        "animate-pulse rounded-lg bg-hairline/40 dark:bg-hairline/30",
        className,
      )}
    />
  );
}
