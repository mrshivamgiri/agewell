import { useEffect, useMemo, useState, type FormEvent } from "react";
import { useLocation } from "react-router-dom";
import {
  AlertCircle,
  AlertTriangle,
  ArrowDownRight,
  ArrowUpRight,
  BookOpen,
  Calculator,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  FlaskConical,
  Info,
  Loader2,
  RefreshCw,
  RotateCcw,
} from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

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
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import {
  ApiError,
  calculatePhenoAge,
  fetchPhenoAgeDemo,
  fetchPhenoAgeMetadata,
} from "@/services/api";
import type { ConfirmedLabHandoffState } from "@/types/labs";
import type {
  BiomarkerSpec,
  PhenoAgeCalculateResponse,
  PhenoAgeMetadataResponse,
  RangeStatus,
  SavedPhenoAgeSummary,
  ValidationIssue,
} from "@/types/phenoage";

const CHRONO_AGE_KEY = "agewell-chronological-age";
const LAST_PHENOAGE_KEY = "agewell-last-phenoage";

function readInitialAge(): string {
  try {
    return window.localStorage.getItem(CHRONO_AGE_KEY) ?? "";
  } catch {
    return "";
  }
}

function formatNumber(value: number, maxDecimals = 3): string {
  return Number.isFinite(value)
    ? value.toLocaleString(undefined, {
        minimumFractionDigits: 0,
        maximumFractionDigits: maxDecimals,
      })
    : "—";
}

function RangeBadge({ status }: { status: RangeStatus }) {
  if (status === "within_reference") {
    return (
      <Badge variant="ok">
        <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
        In Range
      </Badge>
    );
  }
  if (status === "low") {
    return (
      <Badge variant="warn">
        <ArrowDownRight className="h-3 w-3" aria-hidden="true" />
        Below Ref
      </Badge>
    );
  }
  if (status === "high") {
    return (
      <Badge variant="warn">
        <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
        Above Ref
      </Badge>
    );
  }
  return <Badge variant="neutral">Demographic</Badge>;
}

export function BiologicalAgePage() {
  const location = useLocation();
  const [metadata, setMetadata] = useState<PhenoAgeMetadataResponse | null>(null);
  const [metaError, setMetaError] = useState<string | null>(null);
  const [metaLoading, setMetaLoading] = useState<boolean>(true);

  const [chronoAge, setChronoAge] = useState<string>(readInitialAge);
  const [values, setValues] = useState<Record<string, string>>({});
  const [units, setUnits] = useState<Record<string, string>>({});

  const [isSyntheticActive, setIsSyntheticActive] = useState<boolean>(false);
  const [syntheticDisclaimer, setSyntheticDisclaimer] = useState<string | null>(null);
  const [handoffSource, setHandoffSource] = useState<string | null>(null);

  const [submitting, setSubmitting] = useState<boolean>(false);
  const [loadingDemo, setLoadingDemo] = useState<boolean>(false);
  const [globalError, setGlobalError] = useState<string | null>(null);
  const [fieldIssues, setFieldIssues] = useState<Record<string, string>>({});

  const [result, setResult] = useState<PhenoAgeCalculateResponse | null>(null);
  const [resultIsSynthetic, setResultIsSynthetic] = useState<boolean>(false);
  const [showMethodology, setShowMethodology] = useState<boolean>(false);

  const loadMetadata = async () => {
    setMetaLoading(true);
    setMetaError(null);
    try {
      const data = await fetchPhenoAgeMetadata();
      setMetadata(data);
      setUnits((prev) => {
        const next = { ...prev };
        for (const spec of data.biomarkers) {
          if (!next[spec.key]) {
            next[spec.key] = spec.model_unit;
          }
        }
        return next;
      });
    } catch (err) {
      setMetaError(
        err instanceof Error
          ? err.message
          : "Unable to load PhenoAge model metadata from backend.",
      );
    } finally {
      setMetaLoading(false);
    }
  };

  useEffect(() => {
    void loadMetadata();
  }, []);

  // Pre-fill values when handed off from a confirmed Lab Report review.
  useEffect(() => {
    const state = location.state as ConfirmedLabHandoffState | null;
    if (!state || !state.biomarkers) return;
    const nextValues: Record<string, string> = {};
    const nextUnits: Record<string, string> = {};
    for (const [key, item] of Object.entries(state.biomarkers)) {
      nextValues[key] = String(item.value);
      nextUnits[key] = item.unit;
    }
    setValues(nextValues);
    setUnits((prev) => ({ ...prev, ...nextUnits }));
    setHandoffSource(state.sourceFilename);
    setIsSyntheticActive(false);
    setSyntheticDisclaimer(null);
    setResult(null);
    setGlobalError(null);
    setFieldIssues({});
  }, [location.state]);

  const handleLoadDemo = async () => {
    setLoadingDemo(true);
    setGlobalError(null);
    setFieldIssues({});
    try {
      const demo = await fetchPhenoAgeDemo();
      setChronoAge(String(demo.chronological_age_years));
      const nextValues: Record<string, string> = {};
      const nextUnits: Record<string, string> = {};
      for (const [key, item] of Object.entries(demo.biomarkers)) {
        nextValues[key] = String(item.value);
        nextUnits[key] = item.unit;
      }
      setValues(nextValues);
      setUnits((prev) => ({ ...prev, ...nextUnits }));
      setIsSyntheticActive(true);
      setSyntheticDisclaimer(demo.disclaimer);
      setResult(null);
    } catch (err) {
      setGlobalError(
        err instanceof Error
          ? err.message
          : "Could not load synthetic demo panel from backend.",
      );
    } finally {
      setLoadingDemo(false);
    }
  };

  const handleReset = () => {
    setChronoAge(readInitialAge());
    setValues({});
    setIsSyntheticActive(false);
    setSyntheticDisclaimer(null);
    setHandoffSource(null);
    setGlobalError(null);
    setFieldIssues({});
    setResult(null);
    setResultIsSynthetic(false);
  };

  const handleValueChange = (key: string, nextValue: string) => {
    setValues((prev) => ({ ...prev, [key]: nextValue }));
    if (isSyntheticActive) {
      setIsSyntheticActive(false);
      setSyntheticDisclaimer(null);
    }
    if (fieldIssues[key]) {
      setFieldIssues((prev) => {
        const copy = { ...prev };
        delete copy[key];
        return copy;
      });
    }
  };

  const handleUnitChange = (spec: BiomarkerSpec, nextUnit: string) => {
    setUnits((prev) => ({ ...prev, [spec.key]: nextUnit }));
    if (fieldIssues[spec.key]) {
      setFieldIssues((prev) => {
        const copy = { ...prev };
        delete copy[spec.key];
        return copy;
      });
    }
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!metadata) return;

    setGlobalError(null);
    setFieldIssues({});

    // Client-side completeness check (never invent missing inputs).
    const nextIssues: Record<string, string> = {};
    const parsedAge = chronoAge.trim() === "" ? null : Number(chronoAge);
    if (parsedAge === null) {
      nextIssues.chronological_age_years = "Chronological age is required.";
    } else if (!Number.isFinite(parsedAge)) {
      nextIssues.chronological_age_years = "Enter a valid numeric age.";
    }

    const biomarkersPayload: Record<string, { value: number; unit: string } | null> = {};
    for (const spec of metadata.biomarkers) {
      const raw = (values[spec.key] ?? "").trim();
      if (raw === "") {
        biomarkersPayload[spec.key] = null;
        nextIssues[spec.key] = `${spec.short_name} is required.`;
        continue;
      }
      const num = Number(raw);
      if (!Number.isFinite(num)) {
        biomarkersPayload[spec.key] = null;
        nextIssues[spec.key] = `Enter a valid number for ${spec.short_name}.`;
        continue;
      }
      biomarkersPayload[spec.key] = {
        value: num,
        unit: units[spec.key] || spec.model_unit,
      };
    }

    if (Object.keys(nextIssues).length > 0) {
      setFieldIssues(nextIssues);
      setGlobalError(
        `Please complete or fix ${Object.keys(nextIssues).length} required field(s) before calculating.`,
      );
      setResult(null);
      return;
    }

    setSubmitting(true);
    try {
      const response = await calculatePhenoAge({
        chronological_age_years: parsedAge,
        biomarkers: biomarkersPayload,
      });
      setResult(response);
      setResultIsSynthetic(isSyntheticActive);

      const summary: SavedPhenoAgeSummary = {
        phenoage_years: response.phenoage_years,
        chronological_age_years: response.chronological_age_years,
        age_delta_years: response.age_delta_years,
        computed_at: new Date().toISOString(),
        is_synthetic: isSyntheticActive,
      };
      try {
        window.localStorage.setItem(LAST_PHENOAGE_KEY, JSON.stringify(summary));
      } catch {
        // Ignore storage restrictions.
      }
    } catch (err) {
      setResult(null);
      if (err instanceof ApiError && err.issues.length > 0) {
        const mapped: Record<string, string> = {};
        for (const issue of err.issues as ValidationIssue[]) {
          mapped[issue.field] = issue.message;
        }
        setFieldIssues(mapped);
        setGlobalError(
          `Validation failed for ${err.issues.length} field(s). No estimate was generated.`,
        );
      } else {
        setGlobalError(
          err instanceof Error
            ? err.message
            : "Calculation failed. Please verify the backend is running.",
        );
      }
    } finally {
      setSubmitting(false);
    }
  };

  const chartData = useMemo(() => {
    if (!result) return [];
    return result.contributions
      .map((term) => ({
        name: term.short_name,
        contribution: Number(term.contribution.toFixed(4)),
        absValue: Math.abs(term.contribution),
      }))
      .sort((a, b) => Math.abs(b.contribution) - Math.abs(a.contribution));
  }, [result]);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
        <div className="max-w-2xl">
          <div className="mb-2 flex flex-wrap items-center gap-2">
            <Badge variant="ok">
              <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
              Active · Phase 2
            </Badge>
            <Badge variant="accent">Levine et al. (2018)</Badge>
          </div>
          <h2 className="text-2xl font-semibold tracking-tight text-ink">
            Biological Age Analysis
          </h2>
          <p className="mt-1.5 text-sm leading-relaxed text-muted">
            Compute a transparent PhenoAge estimate using the nine published blood
            biomarkers plus chronological age. Missing values are never substituted.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <Button
            type="button"
            variant="secondary"
            size="sm"
            onClick={handleLoadDemo}
            disabled={loadingDemo || metaLoading || !metadata}
          >
            {loadingDemo ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
            ) : (
              <FlaskConical className="h-3.5 w-3.5" aria-hidden="true" />
            )}
            Load Synthetic Demo
          </Button>
          <Button type="button" variant="outline" size="sm" onClick={handleReset}>
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            Reset
          </Button>
        </div>
      </div>

      {/* Scientific disclaimer banner */}
      <Card className="border-status-warn/30 bg-status-warn/5">
        <CardContent className="flex items-start gap-3 p-4 text-sm">
          <AlertTriangle
            className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400"
            aria-hidden="true"
          />
          <p className="leading-relaxed text-muted">
            <strong className="font-semibold text-ink">Educational Estimate Only:</strong>{" "}
            PhenoAge is a population-level statistical model — not a medical diagnosis,
            prognosis, or replacement for clinical advice.
          </p>
        </CardContent>
      </Card>

      {/* Confirmed Lab Report Handoff Banner */}
      {handoffSource && (
        <Card className="border-status-ok/30 bg-status-ok/10">
          <CardContent className="flex items-start gap-3 p-4 text-sm">
            <CheckCircle2
              className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700 dark:text-emerald-400"
              aria-hidden="true"
            />
            <div>
              <p className="font-semibold text-ink">
                Loaded confirmed values from {handoffSource}
              </p>
              <p className="text-muted">
                Enter or verify your chronological age below, then click Calculate PhenoAge.
              </p>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Synthetic Demo Banner */}
      {isSyntheticActive && syntheticDisclaimer && (
        <Card className="border-accent/30 bg-accent/5">
          <CardContent className="flex items-start gap-3 p-4 text-sm">
            <Info className="mt-0.5 h-4 w-4 shrink-0 text-accent" aria-hidden="true" />
            <div>
              <p className="font-semibold text-ink">Synthetic Demo Data Loaded</p>
              <p className="text-muted">{syntheticDisclaimer}</p>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Metadata loading / offline state */}
      {metaLoading && (
        <Card className="p-6 space-y-4">
          <Skeleton className="h-6 w-56" />
          <div className="grid gap-4 sm:grid-cols-2">
            {Array.from({ length: 6 }).map((_, idx) => (
              <Skeleton key={idx} className="h-16 w-full" />
            ))}
          </div>
        </Card>
      )}

      {!metaLoading && metaError && (
        <Card className="border-status-err/30 bg-status-err/5">
          <CardContent className="flex flex-col items-start justify-between gap-4 p-6 sm:flex-row sm:items-center">
            <div className="flex items-start gap-3">
              <AlertCircle
                className="mt-0.5 h-5 w-5 shrink-0 text-red-600 dark:text-red-400"
                aria-hidden="true"
              />
              <div>
                <p className="font-semibold text-ink">
                  Unable to reach the PhenoAge API
                </p>
                <p className="mt-1 text-sm text-muted">
                  {metaError}. Ensure FastAPI is running on{" "}
                  <code className="text-xs font-medium text-ink">127.0.0.1:8000</code>.
                </p>
              </div>
            </div>
            <Button variant="secondary" size="sm" onClick={loadMetadata}>
              <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
              Retry
            </Button>
          </CardContent>
        </Card>
      )}

      {/* Input Form */}
      {!metaLoading && metadata && (
        <form onSubmit={handleSubmit} noValidate className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Biomarker Inputs (9 Required + Age)</CardTitle>
              <CardDescription>
                Choose the exact unit printed on your lab report. Conversions to model
                units happen automatically on the backend.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              {/* Chronological Age */}
              <div className="max-w-xs space-y-1.5">
                <label
                  htmlFor="phenoage-chrono-age"
                  className="block text-sm font-medium text-ink"
                >
                  Chronological Age <span className="text-muted font-normal">(years)</span>
                </label>
                <Input
                  id="phenoage-chrono-age"
                  type="number"
                  step="any"
                  min={metadata.chronological_age_min}
                  max={metadata.chronological_age_max}
                  placeholder="e.g. 40"
                  value={chronoAge}
                  onChange={(e) => {
                    setChronoAge(e.target.value);
                    if (isSyntheticActive) {
                      setIsSyntheticActive(false);
                      setSyntheticDisclaimer(null);
                    }
                    if (fieldIssues.chronological_age_years) {
                      setFieldIssues((prev) => {
                        const copy = { ...prev };
                        delete copy.chronological_age_years;
                        return copy;
                      });
                    }
                  }}
                  aria-invalid={Boolean(fieldIssues.chronological_age_years)}
                />
                {fieldIssues.chronological_age_years ? (
                  <p className="text-xs text-red-600 dark:text-red-400">
                    {fieldIssues.chronological_age_years}
                  </p>
                ) : (
                  <p className="text-xs text-muted">
                    Adult range: {metadata.chronological_age_min}–
                    {metadata.chronological_age_max} years
                  </p>
                )}
              </div>

              <Separator />

              {/* 9 Biomarkers */}
              <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                {metadata.biomarkers.map((spec) => {
                  const issue = fieldIssues[spec.key];
                  const selectedUnit = units[spec.key] || spec.model_unit;
                  return (
                    <div key={spec.key} className="space-y-1.5">
                      <div className="flex items-center justify-between gap-2">
                        <label
                          htmlFor={`marker-${spec.key}`}
                          className="text-sm font-medium text-ink"
                        >
                          {spec.short_name}
                        </label>
                        <span className="text-[11px] text-muted">{spec.category}</span>
                      </div>

                      <div className="flex gap-2">
                        <Input
                          id={`marker-${spec.key}`}
                          type="number"
                          step="any"
                          inputMode="decimal"
                          placeholder={`${spec.ref_low}–${spec.ref_high}`}
                          value={values[spec.key] ?? ""}
                          onChange={(e) => handleValueChange(spec.key, e.target.value)}
                          aria-invalid={Boolean(issue)}
                          className="flex-1"
                        />
                        {spec.supported_units.length > 1 ? (
                          <select
                            aria-label={`${spec.short_name} unit`}
                            value={selectedUnit}
                            onChange={(e) => handleUnitChange(spec, e.target.value)}
                            className="h-10 rounded-xl border border-hairline bg-surface px-2.5 text-xs font-medium text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
                          >
                            {spec.supported_units.map((opt) => (
                              <option key={opt.unit} value={opt.unit}>
                                {opt.label}
                              </option>
                            ))}
                          </select>
                        ) : (
                          <span className="inline-flex h-10 min-w-[3.5rem] items-center justify-center rounded-xl border border-hairline/70 bg-surface-subtle px-2.5 text-xs font-medium text-muted">
                            {spec.supported_units[0].label}
                          </span>
                        )}
                      </div>

                      {issue ? (
                        <p className="text-xs leading-snug text-red-600 dark:text-red-400">
                          {issue}
                        </p>
                      ) : (
                        <p className="text-[11px] leading-snug text-muted">
                          Ref: {spec.ref_low}–{spec.ref_high} {spec.model_unit}
                          {spec.log_transform ? " · Uses ln()" : ""}
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>

              {globalError && (
                <div
                  role="alert"
                  className="flex items-start gap-2.5 rounded-xl border border-status-err/30 bg-status-err/10 p-3.5 text-sm text-red-700 dark:text-red-300"
                >
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>{globalError}</span>
                </div>
              )}

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <Button type="submit" size="lg" disabled={submitting}>
                  {submitting ? (
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  ) : (
                    <Calculator className="h-4 w-4" aria-hidden="true" />
                  )}
                  {submitting ? "Calculating..." : "Calculate PhenoAge"}
                </Button>
                <span className="text-xs text-muted">
                  All 10 values must pass validation before an estimate is shown.
                </span>
              </div>
            </CardContent>
          </Card>
        </form>
      )}

      {/* Results Panel — Only shown after valid backend computation */}
      {result && (
        <section className="space-y-6 page-enter" aria-label="PhenoAge results">
          {/* Summary KPI Grid */}
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Card className="p-5">
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-medium uppercase tracking-wider text-muted">
                  PhenoAge Estimate
                </p>
                {resultIsSynthetic && <Badge variant="accent">Synthetic</Badge>}
              </div>
              <p className="mt-2 text-3xl font-semibold tracking-tight text-ink">
                {result.phenoage_years.toFixed(1)}{" "}
                <span className="text-base font-normal text-muted">yrs</span>
              </p>
              <p className="mt-1 text-xs text-muted">
                Model output (not a diagnosis)
              </p>
            </Card>

            <Card className="p-5">
              <p className="text-xs font-medium uppercase tracking-wider text-muted">
                Chronological Age
              </p>
              <p className="mt-2 text-3xl font-semibold tracking-tight text-ink">
                {formatNumber(result.chronological_age_years, 1)}{" "}
                <span className="text-base font-normal text-muted">yrs</span>
              </p>
              <p className="mt-1 text-xs text-muted">Calendar age input</p>
            </Card>

            <Card className="p-5">
              <p className="text-xs font-medium uppercase tracking-wider text-muted">
                Age Difference (Δ)
              </p>
              <p className="mt-2 text-3xl font-semibold tracking-tight text-ink">
                {result.age_delta_years > 0 ? "+" : ""}
                {result.age_delta_years.toFixed(1)}{" "}
                <span className="text-base font-normal text-muted">yrs</span>
              </p>
              <p className="mt-1 text-xs text-muted">
                {result.age_delta_years <= 0
                  ? "Lower than chronological age in this model"
                  : "Higher than chronological age in this model"}
              </p>
            </Card>

            <Card className="p-5">
              <p className="text-xs font-medium uppercase tracking-wider text-muted">
                10-Yr Mortality Score
              </p>
              <p className="mt-2 text-3xl font-semibold tracking-tight text-ink">
                {(result.mortality_score_10yr * 100).toFixed(2)}
                <span className="text-base font-normal text-muted">%</span>
              </p>
              <p className="mt-1 text-xs text-muted">
                Gompertz cohort risk index
              </p>
            </Card>
          </div>

          {/* Soft Reference Range Warnings */}
          {result.warnings.length > 0 && (
            <Card className="border-status-warn/30 bg-status-warn/5">
              <CardHeader className="pb-2">
                <CardTitle className="flex items-center gap-2 text-base">
                  <AlertTriangle
                    className="h-4 w-4 text-amber-600 dark:text-amber-400"
                    aria-hidden="true"
                  />
                  Reference Range Notices ({result.warnings.length})
                </CardTitle>
              </CardHeader>
              <CardContent>
                <ul className="space-y-1.5 text-sm text-muted">
                  {result.warnings.map((w) => (
                    <li key={`${w.field}-${w.code}`}>• {w.message}</li>
                  ))}
                </ul>
              </CardContent>
            </Card>
          )}

          {/* Term Contribution Chart */}
          <Card>
            <CardHeader>
              <CardTitle>Linear Predictor (x_b) Term Contributions</CardTitle>
              <CardDescription>
                Signed magnitude of each input multiplied by its published Levine (2018)
                coefficient (intercept = {result.intercept}, final x_b ={" "}
                {result.linear_predictor_xb.toFixed(4)}). Note that raw term size reflects
                unit scale as well as biological weight.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="h-[340px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={chartData}
                    layout="vertical"
                    margin={{ top: 4, right: 24, left: 24, bottom: 4 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" opacity={0.25} />
                    <XAxis
                      type="number"
                      tick={{ fontSize: 12, fill: "rgb(var(--color-text-secondary))" }}
                    />
                    <YAxis
                      type="category"
                      dataKey="name"
                      width={96}
                      tick={{ fontSize: 12, fill: "rgb(var(--color-text-primary))" }}
                    />
                    <ReferenceLine x={0} stroke="rgb(var(--color-text-secondary))" />
                    <Tooltip
                      formatter={(val) => [Number(val).toFixed(4), "Contribution to xb"]}
                      contentStyle={{
                        backgroundColor: "rgb(var(--color-card))",
                        borderColor: "rgb(var(--color-border))",
                        borderRadius: "12px",
                        fontSize: "12px",
                      }}
                    />
                    <Bar dataKey="contribution" radius={[8, 8, 8, 8]}>
                      {chartData.map((entry) => (
                        <Cell
                          key={entry.name}
                          fill={
                            entry.contribution >= 0
                              ? "rgb(var(--color-pine))"
                              : "rgb(var(--color-status-ok))"
                          }
                        />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>

          {/* Transparent Breakdown Table */}
          <Card>
            <CardHeader>
              <CardTitle>Transparent Calculation Breakdown</CardTitle>
              <CardDescription>
                Exact values entered, converted model units, coefficients, and reference
                status used in this calculation.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr className="border-b border-hairline/60 text-xs uppercase tracking-wider text-muted">
                      <th className="py-3 pr-4 font-medium">Input</th>
                      <th className="py-3 pr-4 font-medium">Entered</th>
                      <th className="py-3 pr-4 font-medium">Model Unit</th>
                      <th className="py-3 pr-4 font-medium">Coeff.</th>
                      <th className="py-3 pr-4 font-medium">Term</th>
                      <th className="py-3 font-medium">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-hairline/40">
                    {result.contributions.map((row) => (
                      <tr key={row.key}>
                        <td className="py-3 pr-4 font-medium text-ink">
                          {row.name}
                          {row.transform_label !== "linear" && (
                            <span className="ml-1.5 text-[11px] font-normal text-muted">
                              ({row.transform_label})
                            </span>
                          )}
                        </td>
                        <td className="py-3 pr-4 font-mono text-xs text-muted">
                          {formatNumber(row.input_value, 4)} {row.input_unit}
                        </td>
                        <td className="py-3 pr-4 font-mono text-xs text-muted">
                          {formatNumber(row.model_value, 4)} {row.model_unit}
                        </td>
                        <td className="py-3 pr-4 font-mono text-xs text-muted">
                          {row.coefficient > 0 ? `+${row.coefficient}` : row.coefficient}
                        </td>
                        <td className="py-3 pr-4 font-mono text-xs font-medium text-ink">
                          {row.contribution >= 0 ? "+" : ""}
                          {row.contribution.toFixed(4)}
                        </td>
                        <td className="py-3">
                          <RangeBadge status={row.range_status} />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>
        </section>
      )}

      {/* Collapsible Methodology & Limitations */}
      {metadata && (
        <Card>
          <button
            type="button"
            onClick={() => setShowMethodology((prev) => !prev)}
            aria-expanded={showMethodology}
            className="flex w-full items-center justify-between p-6 text-left"
          >
            <span className="flex items-center gap-3">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-surface-subtle text-ink">
                <BookOpen className="h-[18px] w-[18px]" aria-hidden="true" />
              </span>
              <span>
                <span className="block text-[16px] font-semibold text-ink">
                  Methodology, Formula &amp; Limitations
                </span>
                <span className="block text-xs text-muted">{metadata.citation}</span>
              </span>
            </span>
            {showMethodology ? (
              <ChevronUp className="h-5 w-5 text-muted" aria-hidden="true" />
            ) : (
              <ChevronDown className="h-5 w-5 text-muted" aria-hidden="true" />
            )}
          </button>

          {showMethodology && (
            <CardContent className="space-y-4 border-t border-hairline/50 pt-5 text-sm">
              <div className="space-y-2">
                <p className="font-semibold text-ink">Published Equations</p>
                <div className="rounded-xl bg-surface-subtle p-4 font-mono text-xs leading-relaxed text-ink overflow-x-auto">
                  <p>
                    xb = {metadata.intercept} + Σ (coefficient_i × biomarker_i) +{" "}
                    {metadata.chronological_age_coefficient} × chronological_age
                  </p>
                  <p className="mt-1.5">
                    M = 1 − exp(−exp(xb) × (exp({metadata.horizon_months} ×{" "}
                    {metadata.gompertz_gamma}) − 1) / {metadata.gompertz_gamma})
                  </p>
                  <p className="mt-1.5">
                    PhenoAge = {metadata.phenoage_offset} + ln(−{metadata.phenoage_scale} ×
                    ln(1 − M)) / {metadata.phenoage_denominator}
                  </p>
                </div>
                <p className="text-xs text-muted">
                  Implementation note: the engine uses the analytically equivalent
                  log-cumulative-hazard identity to prevent precision loss and overflow at
                  extreme input ranges.
                </p>
              </div>

              <div className="space-y-2">
                <p className="font-semibold text-ink">What PhenoAge Does Not Mean</p>
                <ul className="space-y-1.5 text-muted">
                  {metadata.limitations.map((item) => (
                    <li key={item}>• {item}</li>
                  ))}
                </ul>
              </div>
            </CardContent>
          )}
        </Card>
      )}
    </div>
  );
}
