import type { HealthResponse } from "@/types/api";
import type {
  DeleteAllDataResponse,
  LabBiomarkerConfirmationItem,
  LabExtractResponse,
  LabReportSummary,
  LabUploadResponse,
  LabValidateResponse,
  UserDataSummaryResponse,
} from "@/types/labs";
import type {
  ActivityOption,
  CoachChatResponse,
  CoachStatusResponse,
  FitnessLog,
  LifestyleParams,
  LifestyleSimulateResponse,
  SocialAnalyzeResponse,
  SocialMetadataDay,
} from "@/types/modules";
import type {
  PhenoAgeCalculateRequest,
  PhenoAgeCalculateResponse,
  PhenoAgeMetadataResponse,
  SyntheticDemoPanelResponse,
  ValidationIssue,
} from "@/types/phenoage";

const DEFAULT_API_BASE = "http://127.0.0.1:8000";

export const API_BASE_URL: string =
  (import.meta.env.VITE_API_BASE_URL as string | undefined)?.replace(/\/+$/, "") ||
  DEFAULT_API_BASE;

export const LAB_SAMPLE_PDF_URL = `${API_BASE_URL}/api/labs/sample-pdf`;

export class ApiError extends Error {
  readonly status: number;
  readonly issues: ValidationIssue[];

  constructor(message: string, status: number, issues: ValidationIssue[] = []) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.issues = issues;
  }
}

async function requestJson<T>(
  path: string,
  options: RequestInit = {},
): Promise<T> {
  const isFormData = options.body instanceof FormData;
  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...options,
    headers: {
      Accept: "application/json",
      ...(options.body && !isFormData ? { "Content-Type": "application/json" } : {}),
      ...(options.headers ?? {}),
    },
  });

  if (!response.ok) {
    let message = `Request failed with status ${response.status}`;
    let issues: ValidationIssue[] = [];
    try {
      const payload = (await response.json()) as {
        detail?: string;
        issues?: ValidationIssue[];
      };
      if (typeof payload.detail === "string") {
        message = payload.detail;
      }
      if (Array.isArray(payload.issues)) {
        issues = payload.issues;
      }
    } catch {
      // Ignore non-JSON error bodies.
    }
    throw new ApiError(message, response.status, issues);
  }

  return (await response.json()) as T;
}

export async function fetchBackendHealth(
  signal?: AbortSignal,
): Promise<{ data: HealthResponse; latencyMs: number }> {
  const startedAt = performance.now();
  const data = await requestJson<HealthResponse>("/api/health", { method: "GET", signal });
  const latencyMs = Math.round(performance.now() - startedAt);
  return { data, latencyMs };
}

export async function fetchPhenoAgeMetadata(
  signal?: AbortSignal,
): Promise<PhenoAgeMetadataResponse> {
  return requestJson<PhenoAgeMetadataResponse>("/api/phenoage/metadata", {
    method: "GET",
    signal,
  });
}

export async function fetchPhenoAgeDemo(
  signal?: AbortSignal,
): Promise<SyntheticDemoPanelResponse> {
  return requestJson<SyntheticDemoPanelResponse>("/api/phenoage/demo", {
    method: "GET",
    signal,
  });
}

export async function calculatePhenoAge(
  payload: PhenoAgeCalculateRequest,
): Promise<PhenoAgeCalculateResponse> {
  return requestJson<PhenoAgeCalculateResponse>("/api/phenoage/calculate", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function uploadLabPdf(file: File): Promise<LabUploadResponse> {
  const formData = new FormData();
  formData.append("file", file);
  return requestJson<LabUploadResponse>("/api/labs/upload", {
    method: "POST",
    body: formData,
  });
}

export async function extractLabReport(reportId: string): Promise<LabExtractResponse> {
  return requestJson<LabExtractResponse>("/api/labs/extract", {
    method: "POST",
    body: JSON.stringify({ report_id: reportId }),
  });
}

export async function validateLabBiomarkers(payload: {
  report_id?: string | null;
  user_confirmed: boolean;
  biomarkers: Record<string, LabBiomarkerConfirmationItem | null>;
}): Promise<LabValidateResponse> {
  return requestJson<LabValidateResponse>("/api/labs/validate", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function listLabReports(
  signal?: AbortSignal,
): Promise<LabReportSummary[]> {
  return requestJson<LabReportSummary[]>("/api/labs/reports", {
    method: "GET",
    signal,
  });
}

export async function deleteLabReport(reportId: string): Promise<{ status: string; id: string }> {
  return requestJson<{ status: string; id: string }>(`/api/labs/reports/${reportId}`, {
    method: "DELETE",
  });
}

export async function fetchUserDataSummary(
  signal?: AbortSignal,
): Promise<UserDataSummaryResponse> {
  return requestJson<UserDataSummaryResponse>("/api/user/data", {
    method: "GET",
    signal,
  });
}

export async function deleteAllUserData(): Promise<DeleteAllDataResponse> {
  return requestJson<DeleteAllDataResponse>("/api/user/data", {
    method: "DELETE",
  });
}

export async function simulateLifestyle(
  baseline: LifestyleParams,
  comparison?: LifestyleParams | null,
): Promise<LifestyleSimulateResponse> {
  return requestJson<LifestyleSimulateResponse>("/api/lifestyle/simulate", {
    method: "POST",
    body: JSON.stringify({ baseline, comparison: comparison ?? null }),
  });
}

export async function fetchFitnessActivities(): Promise<{ activities: ActivityOption[] }> {
  return requestJson<{ activities: ActivityOption[] }>("/api/fitness/activities", {
    method: "GET",
  });
}

export async function fetchFitnessLogs(): Promise<FitnessLog[]> {
  return requestJson<FitnessLog[]>("/api/fitness/logs", { method: "GET" });
}

export async function logFitnessSession(payload: {
  activity_date?: string;
  activity_type: string;
  duration_minutes: number;
  intensity: "light" | "moderate" | "vigorous";
  body_weight_kg?: number | null;
  avg_heart_rate_bpm?: number | null;
  chronological_age_years?: number | null;
  notes?: string | null;
  save_log?: boolean;
  is_synthetic?: boolean;
}): Promise<{ saved_log: FitnessLog | null; effective_met: number; estimated_kcal: number | null; heart_rate_zone: string | null }> {
  return requestJson("/api/fitness/estimate", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function deleteFitnessLog(logId: string): Promise<{ status: string; id: string }> {
  return requestJson(`/api/fitness/logs/${logId}`, { method: "DELETE" });
}

export async function analyzeSocialMetadata(
  days: SocialMetadataDay[],
  isSynthetic = false,
): Promise<SocialAnalyzeResponse> {
  return requestJson<SocialAnalyzeResponse>("/api/social/analyze", {
    method: "POST",
    body: JSON.stringify({ days, is_synthetic: isSynthetic }),
  });
}

export async function fetchCoachStatus(): Promise<CoachStatusResponse> {
  return requestJson<CoachStatusResponse>("/api/coach/status", { method: "GET" });
}

export async function sendCoachChat(payload: {
  message: string;
  provider: "auto" | "gemini" | "groq";
  user_consented: boolean;
  history: Array<{ role: "user" | "assistant"; content: string }>;
  verified_context?: {
    phenoage_years?: number | null;
    chronological_age_years?: number | null;
    age_delta_years?: number | null;
    is_synthetic?: boolean | null;
  } | null;
}): Promise<CoachChatResponse> {
  return requestJson<CoachChatResponse>("/api/coach/chat", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}
