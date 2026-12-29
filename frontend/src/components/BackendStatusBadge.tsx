import { CheckCircle2, Loader2, RefreshCw, WifiOff } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import type { BackendHealthState } from "@/hooks/useBackendHealth";

interface BackendStatusBadgeProps {
  health: BackendHealthState;
  compact?: boolean;
}

export function BackendStatusBadge({ health, compact = false }: BackendStatusBadgeProps) {
  if (health.state === "loading") {
    return (
      <Badge variant="neutral" aria-live="polite">
        <Loader2 className="h-3 w-3 animate-spin" aria-hidden="true" />
        <span>Checking API</span>
      </Badge>
    );
  }

  if (health.state === "online") {
    return (
      <Badge variant="ok" aria-live="polite">
        <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
        <span>
          API Online{!compact && health.latencyMs !== null ? ` · ${health.latencyMs}ms` : ""}
        </span>
      </Badge>
    );
  }

  return (
    <div className="inline-flex items-center gap-1.5" aria-live="polite">
      <Badge variant="warn">
        <WifiOff className="h-3 w-3" aria-hidden="true" />
        <span>API Offline</span>
      </Badge>
      {!compact && (
        <Button
          variant="ghost"
          size="sm"
          onClick={health.retry}
          className="h-6 px-2 text-xs text-muted hover:text-ink"
          aria-label="Retry backend connection"
        >
          <RefreshCw className="h-3 w-3" aria-hidden="true" />
          Retry
        </Button>
      )}
    </div>
  );
}
