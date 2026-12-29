import type { LucideIcon } from "lucide-react";
import { CheckCircle2, ShieldAlert } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export interface ModulePreviewProps {
  title: string;
  phase: number;
  icon: LucideIcon;
  description: string;
  endpointHint: string;
  capabilities: string[];
  safeguard: string;
}

export function ModulePreviewPage({
  title,
  phase,
  icon: Icon,
  description,
  endpointHint,
  capabilities,
  safeguard,
}: ModulePreviewProps) {
  return (
    <div className="space-y-6">
      <div className="max-w-2xl">
        <div className="mb-2 flex items-center gap-2">
          <Badge variant="neutral">Scheduled · Phase {phase}</Badge>
          <Badge variant="accent">Route Live</Badge>
        </div>
        <h2 className="text-2xl font-semibold tracking-tight text-ink">{title}</h2>
        <p className="mt-1.5 text-sm leading-relaxed text-muted">{description}</p>
      </div>

      <Card>
        <CardHeader>
          <div className="flex items-center gap-3">
            <span className="flex h-11 w-11 items-center justify-center rounded-full bg-mint text-[#0B1F1B]">
              <Icon className="h-5 w-5" aria-hidden="true" />
            </span>
            <div>
              <CardTitle>Planned Capabilities</CardTitle>
              <CardDescription>
                API Target: <code className="text-xs font-medium text-ink">{endpointHint}</code>
              </CardDescription>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <ul className="space-y-3">
            {capabilities.map((capability) => (
              <li key={capability} className="flex items-start gap-2.5 text-sm text-ink">
                <CheckCircle2
                  className="mt-0.5 h-4 w-4 shrink-0 text-accent"
                  aria-hidden="true"
                />
                <span>{capability}</span>
              </li>
            ))}
          </ul>
        </CardContent>
      </Card>

      <Card className="border-hairline/70 bg-surface-subtle/50">
        <CardContent className="flex items-start gap-3.5 p-5">
          <ShieldAlert
            className="mt-0.5 h-5 w-5 shrink-0 text-muted"
            aria-hidden="true"
          />
          <div className="space-y-1 text-sm">
            <p className="font-semibold text-ink">Design Safeguard</p>
            <p className="leading-relaxed text-muted">{safeguard}</p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
