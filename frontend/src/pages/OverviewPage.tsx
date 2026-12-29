import { useState, type FormEvent } from "react";
import {
  AlertCircle,
  ArrowRight,
  Calendar,
  CheckCircle2,
  Clock,
  Dna,
  RefreshCw,
  Server,
  TrendingUp,
} from "lucide-react";
import { Link } from "react-router-dom";

import { EmptyState } from "@/components/EmptyState";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import type { BackendHealthState } from "@/hooks/useBackendHealth";
import type { SavedPhenoAgeSummary } from "@/types/phenoage";
import { APP_NAV_ITEMS } from "@/utils/constants";

const CHRONO_AGE_KEY = "agewell-chronological-age";
const LAST_PHENOAGE_KEY = "agewell-last-phenoage";

function readSavedAge(): string {
  try {
    return window.localStorage.getItem(CHRONO_AGE_KEY) ?? "";
  } catch {
    return "";
  }
}

function readLastPhenoAge(): SavedPhenoAgeSummary | null {
  try {
    const raw = window.localStorage.getItem(LAST_PHENOAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<SavedPhenoAgeSummary>;
    if (
      typeof parsed.phenoage_years !== "number" ||
      typeof parsed.chronological_age_years !== "number" ||
      typeof parsed.age_delta_years !== "number"
    ) {
      return null;
    }
    return parsed as SavedPhenoAgeSummary;
  } catch {
    return null;
  }
}

interface OverviewPageProps {
  health: BackendHealthState;
}

export function OverviewPage({ health }: OverviewPageProps) {
  const [savedAge, setSavedAge] = useState<string>(readSavedAge);
  const [ageDraft, setAgeDraft] = useState<string>(readSavedAge);
  const [ageError, setAgeError] = useState<string | null>(null);
  const [ageFeedback, setAgeFeedback] = useState<string | null>(null);
  const lastPhenoAge = readLastPhenoAge();

  const handleSaveAge = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setAgeFeedback(null);

    const trimmed = ageDraft.trim();
    if (!trimmed) {
      setAgeError("Enter your chronological age in years (18–120), or clear it below.");
      return;
    }

    const parsed = Number(trimmed);
    if (!Number.isFinite(parsed) || parsed < 18 || parsed > 120) {
      setAgeError("Please enter a valid adult age between 18 and 120 years.");
      return;
    }

    const rounded = String(Math.round(parsed * 10) / 10);
    setAgeError(null);
    setSavedAge(rounded);
    setAgeDraft(rounded);
    try {
      window.localStorage.setItem(CHRONO_AGE_KEY, rounded);
      setAgeFeedback("Saved locally in your browser.");
    } catch {
      setAgeError("Unable to save locally. Browser storage may be disabled.");
    }
  };

  const handleClearAge = () => {
    setSavedAge("");
    setAgeDraft("");
    setAgeError(null);
    setAgeFeedback("Cleared from local browser storage.");
    try {
      window.localStorage.removeItem(CHRONO_AGE_KEY);
    } catch {
      // Ignore storage error.
    }
  };

  const quickModules = APP_NAV_ITEMS.filter((item) => item.id !== "overview");

  return (
    <div className="space-y-6">
      {/* Welcome header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h2 className="text-2xl font-semibold tracking-tight text-ink sm:text-3xl">
            Welcome to AGEWELL
          </h2>
          <p className="mt-1.5 text-sm text-muted sm:text-[15px]">
            Your foundation workspace is live. Biological scores appear only once
            validated inputs are provided — never estimated from placeholders.
          </p>
        </div>
        <Badge variant="ok" className="self-start sm:self-auto px-3 py-1">
          <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
          All 8 Modules Live
        </Badge>
      </div>

      {/* Primary summary cards */}
      <div className="grid gap-5 md:grid-cols-3">
        {/* Biological Age Card — Real Calculated Output or Honest Empty State */}
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <span className="flex h-10 w-10 items-center justify-center rounded-full bg-mint text-[#0B1F1B]">
                <Dna className="h-[18px] w-[18px]" aria-hidden="true" />
              </span>
              {lastPhenoAge ? (
                <Badge variant={lastPhenoAge.is_synthetic ? "accent" : "ok"}>
                  {lastPhenoAge.is_synthetic ? "Synthetic Demo" : "Validated"}
                </Badge>
              ) : (
                <Badge variant="ok">Ready</Badge>
              )}
            </div>
            <CardTitle className="pt-2">Biological Age Estimate</CardTitle>
            <CardDescription>PhenoAge (Levine et al., 2018) · 9 biomarkers + age.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="rounded-xl bg-surface-subtle/70 p-4 border border-hairline/50">
              {lastPhenoAge ? (
                <>
                  <p className="text-2xl font-semibold tracking-tight text-ink">
                    {lastPhenoAge.phenoage_years.toFixed(1)}{" "}
                    <span className="text-sm font-normal text-muted">yrs</span>
                  </p>
                  <p className="mt-1 text-xs text-muted">
                    Chronological {lastPhenoAge.chronological_age_years.toFixed(1)} yrs · Δ{" "}
                    {lastPhenoAge.age_delta_years > 0 ? "+" : ""}
                    {lastPhenoAge.age_delta_years.toFixed(1)} yrs
                  </p>
                </>
              ) : (
                <>
                  <p className="text-2xl font-semibold tracking-tight text-ink">—</p>
                  <p className="mt-1 text-xs text-muted">
                    No validated biomarker panel submitted yet.
                  </p>
                </>
              )}
            </div>
            <Link
              to="/biological-age"
              className="inline-flex items-center gap-1.5 text-sm font-medium text-accent hover:underline"
            >
              {lastPhenoAge ? "Open PhenoAge calculator" : "Calculate biological age"}
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </CardContent>
        </Card>

        {/* Chronological Age Local Input */}
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <span className="flex h-10 w-10 items-center justify-center rounded-full bg-mint-soft text-accent">
                <Calendar className="h-[18px] w-[18px]" aria-hidden="true" />
              </span>
              <Badge variant={savedAge ? "ok" : "neutral"}>
                {savedAge ? "Stored Locally" : "Optional"}
              </Badge>
            </div>
            <CardTitle className="pt-2">Chronological Age</CardTitle>
            <CardDescription>
              Prepared locally for PhenoAge comparisons in Phase 2.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSaveAge} className="space-y-3" noValidate>
              <div className="flex gap-2">
                <Input
                  id="chronological-age"
                  type="number"
                  min={18}
                  max={120}
                  step={0.1}
                  placeholder="Years (18–120)"
                  value={ageDraft}
                  onChange={(e) => {
                    setAgeDraft(e.target.value);
                    if (ageError) setAgeError(null);
                    if (ageFeedback) setAgeFeedback(null);
                  }}
                  aria-label="Chronological age in years"
                  aria-invalid={Boolean(ageError)}
                />
                <Button type="submit" size="md">
                  Save
                </Button>
              </div>
              {ageError && (
                <p role="alert" className="flex items-center gap-1.5 text-xs text-red-600 dark:text-red-400">
                  <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  {ageError}
                </p>
              )}
              {ageFeedback && !ageError && (
                <p className="flex items-center gap-1.5 text-xs text-emerald-700 dark:text-emerald-400">
                  <CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  {ageFeedback}
                </p>
              )}
              {savedAge && (
                <div className="flex items-center justify-between text-xs text-muted">
                  <span>Current value: {savedAge} years</span>
                  <button
                    type="button"
                    onClick={handleClearAge}
                    className="font-medium text-accent hover:underline"
                  >
                    Clear
                  </button>
                </div>
              )}
            </form>
          </CardContent>
        </Card>

        {/* Live Backend Health Card */}
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <span className="flex h-10 w-10 items-center justify-center rounded-full bg-mint-soft text-accent">
                <Server className="h-[18px] w-[18px]" aria-hidden="true" />
              </span>
              <Button
                variant="ghost"
                size="sm"
                onClick={health.retry}
                className="h-7 px-2 text-xs text-muted hover:text-ink"
              >
                <RefreshCw className="h-3 w-3" aria-hidden="true" />
                Refresh
              </Button>
            </div>
            <CardTitle className="pt-2">System Connection</CardTitle>
            <CardDescription>Live probe against FastAPI <code className="text-xs">/api/health</code>.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-2.5 text-sm">
            {health.state === "loading" && (
              <div className="space-y-2">
                <Skeleton className="h-5 w-2/3" />
                <Skeleton className="h-4 w-full" />
                <Skeleton className="h-4 w-1/2" />
              </div>
            )}

            {health.state === "online" && health.data && (
              <dl className="space-y-2 text-xs">
                <div className="flex items-center justify-between">
                  <dt className="text-muted">Status</dt>
                  <dd>
                    <Badge variant="ok">
                      <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                      Connected
                    </Badge>
                  </dd>
                </div>
                <div className="flex items-center justify-between">
                  <dt className="text-muted">API Version</dt>
                  <dd className="font-medium text-ink">v{health.data.version}</dd>
                </div>
                <div className="flex items-center justify-between">
                  <dt className="text-muted">Latency</dt>
                  <dd className="font-medium text-ink">{health.latencyMs} ms</dd>
                </div>
                <div className="flex items-center justify-between">
                  <dt className="text-muted">Scientific Engine</dt>
                  <dd className="font-medium text-ink">
                    {health.data.scientific_engine_available
                      ? `Ready (v${health.data.scientific_engine_version})`
                      : "Not detected"}
                  </dd>
                </div>
              </dl>
            )}

            {health.state === "offline" && (
              <div className="space-y-2 rounded-xl bg-status-warn/10 p-3 border border-status-warn/25">
                <p className="text-xs font-medium text-amber-800 dark:text-amber-300">
                  Backend server not reachable
                </p>
                <p className="text-xs leading-relaxed text-muted">
                  Start FastAPI locally with{" "}
                  <code className="text-[11px] font-medium text-ink">
                    uvicorn app.main:app --reload
                  </code>{" "}
                  in <code className="text-[11px] font-medium text-ink">backend/</code>.
                </p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Empty States for History & Activity */}
      <div className="grid gap-5 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Progress Over Time</CardTitle>
            <CardDescription>
              Historical trend charts unlock automatically once verified records exist.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <EmptyState
              icon={TrendingUp}
              title="No historical records yet"
              description="AGEWELL never displays invented health trends. Longitudinal charts will populate after Phase 2–4 lab and fitness logs."
            />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Recent Activity</CardTitle>
            <CardDescription>
              Confirmed lab uploads, fitness entries, and simulations appear here.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <EmptyState
              icon={Clock}
              title="No activity recorded"
              description="Your local workspace is clean. Nothing has been uploaded or sent to any external service."
            />
          </CardContent>
        </Card>
      </div>

      {/* Quick-access module cards */}
      <section className="space-y-4">
        <h3 className="text-lg font-semibold tracking-tight text-ink">Modules</h3>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {quickModules.map((item) => {
            const Icon = item.icon;
            return (
              <Link
                key={item.id}
                to={item.path}
                className="group card-surface flex items-start gap-4 p-5 transition-all duration-150 hover:border-accent/40 hover:-translate-y-0.5"
              >
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-mint-soft text-accent transition-colors group-hover:bg-mint group-hover:text-[#0B1F1B]">
                  <Icon className="h-[18px] w-[18px]" aria-hidden="true" />
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <h4 className="text-[15px] font-semibold text-ink truncate">
                      {item.label}
                    </h4>
                    <Badge variant={item.status === "ready" ? "ok" : "neutral"}>
                      {item.status === "ready" ? "Ready" : `P${item.phase}`}
                    </Badge>
                  </div>
                  <p className="mt-1 text-xs leading-relaxed text-muted">
                    {item.description}
                  </p>
                </div>
              </Link>
            );
          })}
        </div>
      </section>
    </div>
  );
}
