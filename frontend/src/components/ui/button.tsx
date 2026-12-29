import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import type { LucideIcon } from "lucide-react";

import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-full text-sm font-medium transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-canvas disabled:pointer-events-none disabled:opacity-50 active:scale-[0.98]",
  {
    variants: {
      variant: {
        primary: "bg-pine text-pine-ink hover:opacity-92 shadow-sm",
        secondary:
          "bg-surface text-ink hover:bg-mint-soft border border-hairline shadow-sm",
        outline:
          "bg-transparent text-ink border border-hairline hover:bg-mint-soft/70",
        ghost: "bg-transparent text-ink hover:bg-surface-subtle",
      },
      size: {
        sm: "h-8 px-3.5 text-xs",
        md: "h-10 px-5 text-sm",
        lg: "h-12 px-6 text-[15px]",
        icon: "h-9 w-9",
      },
    },
    defaultVariants: {
      variant: "primary",
      size: "md",
    },
  },
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, ...props }, ref) => (
    <button
      ref={ref}
      className={cn(buttonVariants({ variant, size }), className)}
      {...props}
    />
  ),
);
Button.displayName = "Button";

interface PillActionProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  label: string;
  icon: LucideIcon;
  tone?: "pine" | "light";
  compact?: boolean;
}

/**
 * Signature editorial pill button featuring a circular luminous mint icon badge
 * on the trailing edge (matching the calm botanical clinic aesthetic).
 */
export function PillAction({
  label,
  icon: Icon,
  tone = "pine",
  compact = false,
  className,
  ...props
}: PillActionProps) {
  return (
    <button
      className={cn(
        "group inline-flex items-center justify-between gap-3 rounded-full font-medium transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-canvas active:scale-[0.98] disabled:pointer-events-none disabled:opacity-50",
        compact ? "h-11 pl-5 pr-1.5 text-[13px]" : "h-12 pl-6 pr-1.5 text-sm",
        tone === "pine"
          ? "bg-pine text-pine-ink shadow-soft hover:opacity-95"
          : "bg-surface text-ink border border-hairline shadow-soft hover:bg-mint-soft/70",
        className,
      )}
      {...props}
    >
      <span className="whitespace-nowrap">{label}</span>
      <span
        className={cn(
          "flex shrink-0 items-center justify-center rounded-full bg-mint text-[#0B1F1B] transition-transform duration-200 group-hover:scale-105",
          compact ? "h-8 w-8" : "h-9 w-9",
        )}
      >
        <Icon className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
      </span>
    </button>
  );
}
