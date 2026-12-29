export type ModuleStatus = "ready" | "planned";

export interface ModuleAvailability {
  id: string;
  name: string;
  phase: number;
  status: ModuleStatus;
  endpoint_prefix: string | null;
}

export interface HealthResponse {
  status: "ok" | "degraded";
  service: string;
  version: string;
  environment: string;
  phase: number;
  timestamp: string;
  scientific_engine_available: boolean;
  scientific_engine_version: string | null;
  ai_provider_configured: boolean;
  modules: ModuleAvailability[];
}

export interface ApiErrorPayload {
  error?: string;
  detail?: string;
}
