import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";

import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium border whitespace-nowrap",
  {
    variants: {
      variant: {
        neutral: "bg-surface-subtle text-muted border-hairline",
        accent: "bg-mint-soft text-accent border-accent/20",
        ok: "bg-mint-soft text-emerald-800 dark:text-emerald-200 border-status-ok/30",
        warn: "bg-status-warn/15 text-amber-800 dark:text-amber-300 border-status-warn/30",
        err: "bg-status-err/15 text-red-800 dark:text-red-300 border-status-err/30",
      },
    },
    defaultVariants: {
      variant: "neutral",
    },
  },
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLSpanElement>,
    VariantProps<typeof badgeVariants> {}

export function Badge({ className, variant, ...props }: BadgeProps) {
  return <span className={cn(badgeVariants({ variant }), className)} {...props} />;
}
