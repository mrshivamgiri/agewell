import { useCallback, useEffect, useRef, useState } from "react";

import { fetchBackendHealth } from "@/services/api";
import type { HealthResponse } from "@/types/api";

export type ConnectionState = "loading" | "online" | "offline";

export interface BackendHealthState {
  state: ConnectionState;
  data: HealthResponse | null;
  latencyMs: number | null;
  error: string | null;
  lastChecked: Date | null;
  retry: () => void;
}

export function useBackendHealth(): BackendHealthState {
  const [state, setState] = useState<ConnectionState>("loading");
  const [data, setData] = useState<HealthResponse | null>(null);
  const [latencyMs, setLatencyMs] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [lastChecked, setLastChecked] = useState<Date | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  const checkHealth = useCallback(async () => {
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    setState("loading");
    setError(null);

    try {
      const result = await fetchBackendHealth(controller.signal);
      setData(result.data);
      setLatencyMs(result.latencyMs);
      setState("online");
      setLastChecked(new Date());
    } catch (err) {
      if (controller.signal.aborted) return;
      const message =
        err instanceof Error
          ? err.message
          : "Unable to reach the FastAPI backend service.";
      setData(null);
      setLatencyMs(null);
      setError(message);
      setState("offline");
      setLastChecked(new Date());
    }
  }, []);

  useEffect(() => {
    void checkHealth();
    return () => {
      abortRef.current?.abort();
    };
  }, [checkHealth]);

  return {
    state,
    data,
    latencyMs,
    error,
    lastChecked,
    retry: () => {
      void checkHealth();
    },
  };
}
