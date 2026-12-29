import { useCallback, useEffect, useState } from "react";
import {
  CheckCircle2,
  Database,
  FileText,
  KeyRound,
  Loader2,
  Monitor,
  Moon,
  ShieldCheck,
  Sun,
  Trash2,
} from "lucide-react";

import { BackendStatusBadge } from "@/components/BackendStatusBadge";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import type { BackendHealthState } from "@/hooks/useBackendHealth";
import type { Theme } from "@/hooks/useTheme";
import {
  deleteAllUserData,
  deleteLabReport,
  fetchUserDataSummary,
} from "@/services/api";
import type { UserDataSummaryResponse } from "@/types/labs";

interface PrivacyPageProps {
  theme: Theme;
  onSetTheme: (theme: Theme) => void;
  health: BackendHealthState;
}

const KNOWN_LOCAL_KEYS = [
  "agewell-theme",
  "agewell-chronological-age",
  "agewell-last-phenoage",
] as const;

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function PrivacyPage({ theme, onSetTheme, health }: PrivacyPageProps) {
  const [clearedLocalNotice, setClearedLocalNotice] = useState(false);
  const [serverData, setServerData] = useState<UserDataSummaryResponse | null>(null);
  const [loadingServer, setLoadingServer] = useState(true);
  const [serverError, setServerError] = useState<string | null>(null);
  const [serverNotice, setServerNotice] = useState<string | null>(null);
  const [deletingAll, setDeletingAll] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [confirmDeleteAll, setConfirmDeleteAll] = useState(false);

  const countStoredItems = () => {
    try {
      return KNOWN_LOCAL_KEYS.filter((key) => window.localStorage.getItem(key) !== null)
        .length;
    } catch {
      return 0;
    }
  };

  const [storedCount, setStoredCount] = useState<number>(countStoredItems);

  const loadServerData = useCallback(async () => {
    setLoadingServer(true);
    setServerError(null);
    try {
      const summary = await fetchUserDataSummary();
      setServerData(summary);
    } catch (err) {
      setServerError(
        err instanceof Error ? err.message : "Could not load stored records from backend.",
      );
    } finally {
      setLoadingServer(false);
    }
  }, []);

  useEffect(() => {
    void loadServerData();
  }, [loadServerData]);

  const handleClearLocalData = () => {
    try {
      for (const key of KNOWN_LOCAL_KEYS) {
        window.localStorage.removeItem(key);
      }
      setStoredCount(0);
      setClearedLocalNotice(true);
    } catch {
      setClearedLocalNotice(false);
    }
  };

  const handleDeleteOne = async (id: string) => {
    setDeletingId(id);
    setServerNotice(null);
    setServerError(null);
    try {
      await deleteLabReport(id);
      await loadServerData();
      setServerNotice("Deleted selected lab report and associated file.");
    } catch (err) {
      setServerError(err instanceof Error ? err.message : "Failed to delete report.");
    } finally {
      setDeletingId(null);
    }
  };

  const handleDeleteAll = async () => {
    setDeletingAll(true);
    setServerNotice(null);
    setServerError(null);
    try {
      const res = await deleteAllUserData();
      setConfirmDeleteAll(false);
      await loadServerData();
      setServerNotice(res.message);
    } catch (err) {
      setServerError(err instanceof Error ? err.message : "Failed to delete all data.");
    } finally {
      setDeletingAll(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="max-w-2xl">
        <div className="mb-2 flex items-center gap-2">
          <Badge variant="ok">
            <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
            Active · Privacy Controls
          </Badge>
        </div>
        <h2 className="text-2xl font-semibold tracking-tight text-ink">
          Privacy &amp; Settings
        </h2>
        <p className="mt-1.5 text-sm leading-relaxed text-muted">
          Inspect and delete stored lab documents, clear browser preferences, and review
          how AGEWELL handles health data and external APIs.
        </p>
      </div>

      {/* Appearance Settings */}
      <Card>
        <CardHeader>
          <div className="flex items-center gap-2.5">
            <span className="flex h-10 w-10 items-center justify-center rounded-full bg-mint-soft text-accent">
              <Monitor className="h-[18px] w-[18px]" aria-hidden="true" />
            </span>
            <div>
              <CardTitle>Appearance</CardTitle>
              <CardDescription>
                Choose between the light ivory and deep pine dark themes.
              </CardDescription>
            </div>
          </div>
        </CardHeader>
        <CardContent className="flex flex-wrap gap-3">
          <Button
            variant={theme === "light" ? "primary" : "secondary"}
            onClick={() => onSetTheme("light")}
          >
            <Sun className="h-4 w-4" aria-hidden="true" />
            Light
          </Button>
          <Button
            variant={theme === "dark" ? "primary" : "secondary"}
            onClick={() => onSetTheme("dark")}
          >
            <Moon className="h-4 w-4" aria-hidden="true" />
            Dark
          </Button>
        </CardContent>
      </Card>

      {/* Live SQLite Stored Documents Management */}
      <Card>
        <CardHeader>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <span className="flex h-10 w-10 items-center justify-center rounded-full bg-mint text-[#0B1F1B]">
                <Database className="h-[18px] w-[18px]" aria-hidden="true" />
              </span>
              <div>
                <CardTitle>Uploaded Documents &amp; SQLite Storage</CardTitle>
                <CardDescription>
                  {serverData
                    ? `${serverData.report_count} report${serverData.report_count === 1 ? "" : "s"} · ${formatBytes(serverData.total_upload_bytes)} stored locally`
                    : "Inspecting local SQLite storage..."}
                </CardDescription>
              </div>
            </div>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          {loadingServer ? (
            <div className="space-y-2">
              <Skeleton className="h-4 w-3/4" />
              <Skeleton className="h-10 w-full" />
            </div>
          ) : serverError ? (
            <p className="text-sm text-amber-700 dark:text-amber-400">{serverError}</p>
          ) : serverData ? (
            <>
              <p className="text-sm leading-relaxed text-muted">
                {serverData.database_description}
              </p>

              {serverData.reports.length > 0 && (
                <div className="divide-y divide-hairline/50 rounded-xl border border-hairline/60 px-4">
                  {serverData.reports.map((report) => (
                    <div
                      key={report.id}
                      className="flex items-center justify-between gap-3 py-3 text-sm"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <FileText className="h-4 w-4 shrink-0 text-muted" aria-hidden="true" />
                        <span className="truncate font-medium text-ink">{report.filename}</span>
                        <span className="hidden sm:inline text-xs text-muted">
                          ({formatBytes(report.size_bytes)})
                        </span>
                      </div>
                      <Button
                        variant="ghost"
                        size="sm"
                        aria-label={`Delete ${report.filename}`}
                        onClick={() => void handleDeleteOne(report.id)}
                        disabled={deletingId === report.id}
                        className="text-muted hover:text-red-600 dark:hover:text-red-400"
                      >
                        {deletingId === report.id ? (
                          <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                        ) : (
                          <Trash2 className="h-4 w-4" aria-hidden="true" />
                        )}
                      </Button>
                    </div>
                  ))}
                </div>
              )}

              <div className="flex flex-wrap items-center gap-3">
                {!confirmDeleteAll ? (
                  <Button
                    variant="outline"
                    onClick={() => setConfirmDeleteAll(true)}
                    disabled={serverData.report_count === 0}
                  >
                    <Trash2 className="h-4 w-4" aria-hidden="true" />
                    Delete All Stored Data
                  </Button>
                ) : (
                  <div className="flex flex-wrap items-center gap-2 rounded-xl border border-status-err/30 bg-status-err/10 px-3 py-2 text-xs">
                    <span className="font-medium text-red-700 dark:text-red-300">
                      Permanently delete all {serverData.report_count} report(s)?
                    </span>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => void handleDeleteAll()}
                      disabled={deletingAll}
                      className="border-red-400/60 text-red-700 dark:text-red-300"
                    >
                      {deletingAll ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                      ) : (
                        "Confirm Delete"
                      )}
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => setConfirmDeleteAll(false)}
                    >
                      Cancel
                    </Button>
                  </div>
                )}

                {serverNotice && (
                  <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700 dark:text-emerald-400">
                    <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                    {serverNotice}
                  </span>
                )}
              </div>
            </>
          ) : null}
        </CardContent>
      </Card>

      {/* Local Browser Preferences */}
      <Card>
        <CardHeader>
          <CardTitle>Browser Preferences</CardTitle>
          <CardDescription>
            {storedCount} item{storedCount === 1 ? "" : "s"} saved in local browser
            storage (theme, optional chronological age, latest PhenoAge summary).
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-wrap items-center gap-3">
          <Button variant="outline" onClick={handleClearLocalData}>
            <Trash2 className="h-4 w-4" aria-hidden="true" />
            Clear Local Preferences
          </Button>
          {clearedLocalNotice && (
            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700 dark:text-emerald-400">
              <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
              Local preferences cleared.
            </span>
          )}
        </CardContent>
      </Card>

      {/* Privacy & AI Commitments */}
      <Card>
        <CardHeader>
          <div className="flex items-center gap-2.5">
            <span className="flex h-10 w-10 items-center justify-center rounded-full bg-mint-soft text-accent">
              <ShieldCheck className="h-[18px] w-[18px]" aria-hidden="true" />
            </span>
            <div>
              <CardTitle>Data &amp; AI Processing Commitments</CardTitle>
              <CardDescription>
                Architectural guarantees built into AGEWELL from day one.
              </CardDescription>
            </div>
          </div>
        </CardHeader>
        <CardContent className="space-y-4 text-sm">
          <div className="flex items-start gap-3">
            <KeyRound className="mt-0.5 h-4 w-4 shrink-0 text-accent" aria-hidden="true" />
            <div>
              <p className="font-medium text-ink">Backend-only API keys</p>
              <p className="text-muted">
                Gemini and Groq keys are loaded exclusively on the FastAPI backend via
                environment variables — never bundled into frontend code.
              </p>
            </div>
          </div>
          <Separator />
          <div className="flex items-center justify-between gap-4">
            <div>
              <p className="font-medium text-ink">External AI Provider Status</p>
              <p className="text-xs text-muted">
                Consent-gated Gemini/Groq explanations are live on the AI Coach page.
              </p>
            </div>
            <Badge variant={health.data?.ai_provider_configured ? "ok" : "warn"}>
              {health.data?.ai_provider_configured ? "Configured (Consent-Gated)" : "Key Missing (.env)"}
            </Badge>
          </div>
          <Separator />
          <div className="flex items-center justify-between gap-4">
            <div>
              <p className="font-medium text-ink">Backend Connection</p>
              <p className="text-xs text-muted">
                Environment: {health.data?.environment ?? "Unavailable"}
              </p>
            </div>
            <BackendStatusBadge health={health} />
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
