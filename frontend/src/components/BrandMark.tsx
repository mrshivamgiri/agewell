import { Activity } from "lucide-react";
import { Link } from "react-router-dom";

import { cn } from "@/lib/utils";

interface BrandMarkProps {
  to?: string;
  compact?: boolean;
  className?: string;
}

export function BrandMark({ to = "/", compact = false, className }: BrandMarkProps) {
  const content = (
    <div className={cn("inline-flex items-center gap-3", className)}>
      <span className="flex h-9 w-9 items-center justify-center rounded-full bg-mint text-[#0B1F1B]">
        <Activity className="h-[18px] w-[18px]" strokeWidth={2.2} aria-hidden="true" />
      </span>
      {!compact && (
        <span className="text-[14px] font-semibold uppercase tracking-[0.22em] text-ink">
          AGEWELL
        </span>
      )}
    </div>
  );

  if (to) {
    return (
      <Link
        to={to}
        className="inline-flex items-center rounded-full focus-visible:ring-2 focus-visible:ring-accent"
      >
        {content}
      </Link>
    );
  }
  return content;
}
