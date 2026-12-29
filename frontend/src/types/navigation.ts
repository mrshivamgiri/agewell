import type { LucideIcon } from "lucide-react";

export interface NavItem {
  id: string;
  label: string;
  shortLabel: string;
  path: string;
  icon: LucideIcon;
  phase: number;
  description: string;
  status: "ready" | "planned";
}
