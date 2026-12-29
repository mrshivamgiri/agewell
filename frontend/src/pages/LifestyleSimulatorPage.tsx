import { useCallback, useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  GitCompare,
  Loader2,
  RotateCcw,
  SlidersHorizontal,
} from "lucide-react";
import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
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
import { simulateLifestyle } from "@/services/api";
import type { LifestyleParams, LifestyleSimulateResponse } from "@/types/modules";

const DEFAULT_BASELINE: LifestyleParams = {
  sleep_hours: 6.5,
  caffeine_mg: 220,
  caffeine_hour: 14,
  bedtime_hour: 23,
  caffeine_half_life_hours: 5.5,
  weekly_moderate_minutes: 90,
  weekly_vigorous_minutes: 0,
  meal_carbs_g: 70,
  glycemic_factor: 1.15,
  post_meal_walk_minutes: 0,
};

const DEFAULT_COMPARISON: LifestyleParams = {
  sleep_hours: 8.0,
  caffeine_mg: 140,
  caffeine_hour: 9.5,
  bedtime_hour: 23,
  caffeine_half_life_hours: 5.5,
  weekly_moderate_minutes: 150,
  weekly_vigorous_minutes: 30,
  meal_carbs_g: 55,
  glycemic_factor: 0.9,
  post_meal_walk_minutes: 20,
};

function SliderRow({
  label,
  value,
  unit,
  min,
  max,
  step,
  onChange,
}: {
  label: string;
  value: number;
  unit: string;
  min: number;
  max: number;
  step: number;
  onChange: (next: number) => void;
}) {
  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between text-xs">
        <span className="font-medium text-ink">{label}</span>
        <span className="font-mono text-muted">
          {value} {unit}
        </span>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="w-full accent-accent cursor-pointer"
      />
    </div>
  );
}

export function LifestyleSimulatorPage() {
  const [baseline, setBaseline] = useState<LifestyleParams>(DEFAULT_BASELINE);
  const [compareMode, setCompareMode] = useState(true);
  const [comparison, setComparison] = useState<LifestyleParams>(DEFAULT_COMPARISON);
  const [activeEdit, setActiveEdit] = useState<"baseline" | "comparison">("baseline");

  const [data, setData] = useState<LifestyleSimulateResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const runSim = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await simulateLifestyle(baseline, compareMode ? comparison : null);
      setData(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Simulation request failed.");
    } finally {
      setLoading(false);
    }
  }, [baseline, compareMode, comparison]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void runSim();
    }, 180);
    return () => window.clearTimeout(timer);
  }, [runSim]);

  const currentParams = activeEdit === "baseline" ? baseline : comparison;
  const updateParam = <K extends keyof LifestyleParams>(key: K, val: number) => {
    if (activeEdit === "baseline") {
      setBaseline((prev) => ({ ...prev, [key]: val }));
    } else {
      setComparison((prev) => ({ ...prev, [key]: val }));
    }
  };

  const caffeineChart = useMemo(() => {
    if (!data) return [];
    return data.baseline.caffeine.series.map((pt, idx) => ({
      hour: `+${pt.hour_offset}h`,
      Baseline: pt.remaining_mg,
      ...(data.comparison
        ? { ScenarioB: data.comparison.caffeine.series[idx]?.remaining_mg }
        : {}),
    }));
  }, [data]);

  const glucoseChart = useMemo(() => {
    if (!data) return [];
    return data.baseline.glucose_insulin.series.map((pt, idx) => ({
      min: `${pt.minute}m`,
      Baseline: pt.glucose_mmol_l,
      ...(data.comparison
        ? { ScenarioB: data.comparison.glucose_insulin.series[idx]?.glucose_mmol_l }
        : {}),
    }));
  }, [data]);

  const sleepChart = useMemo(() => {
    if (!data) return [];
    return data.baseline.sleep.series.map((pt, idx) => ({
      day: `Day ${pt.day}`,
      Baseline: pt.alertness_index,
      ...(data.comparison
        ? { ScenarioB: data.comparison.sleep.series[idx]?.alertness_index }
        : {}),
    }));
  }, [data]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
        <div className="max-w-2xl">
          <div className="mb-2 flex flex-wrap items-center gap-2">
            <Badge variant="ok">
              <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
              Active · Interactive
            </Badge>
            <Badge variant="accent">Educational Models</Badge>
          </div>
          <h2 className="text-2xl font-semibold tracking-tight text-ink">
            Lifestyle Simulator
          </h2>
          <p className="mt-1.5 text-sm leading-relaxed text-muted">
            Adjust sleep, caffeine timing, post-meal walking, and weekly exercise to
            compare hypothetical mathematical scenarios side by side.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <Button
            variant={compareMode ? "primary" : "secondary"}
            size="sm"
            onClick={() => setCompareMode((prev) => !prev)}
          >
            <GitCompare className="h-3.5 w-3.5" aria-hidden="true" />
            {compareMode ? "Comparing Scenarios" : "Compare Scenario B"}
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              setBaseline(DEFAULT_BASELINE);
              setComparison(DEFAULT_COMPARISON);
            }}
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            Reset
          </Button>
        </div>
      </div>

      <Card className="border-status-warn/30 bg-status-warn/5">
        <CardContent className="flex items-start gap-3 p-4 text-sm">
          <AlertTriangle
            className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400"
            aria-hidden="true"
          />
          <p className="leading-relaxed text-muted">
            <strong className="font-semibold text-ink">Educational Only:</strong> These
            curves use simplified mathematical models for what-if exploration — never
            predictions of your actual future health.
          </p>
        </CardContent>
      </Card>

      {/* Controls */}
      <Card>
        <CardHeader>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <span className="flex h-10 w-10 items-center justify-center rounded-full bg-mint text-[#0B1F1B]">
                <SlidersHorizontal className="h-4 w-4" aria-hidden="true" />
              </span>
              <div>
                <CardTitle>Scenario Parameters</CardTitle>
                <CardDescription>
                  {loading ? "Updating curves..." : "Live FastAPI scientific simulation"}
                </CardDescription>
              </div>
            </div>

            {compareMode && (
              <div className="flex items-center gap-1 rounded-full border border-hairline bg-surface-subtle p-1">
                <button
                  type="button"
                  onClick={() => setActiveEdit("baseline")}
                  className={`rounded-full px-3.5 py-1 text-xs font-medium transition-colors ${
                    activeEdit === "baseline"
                      ? "bg-pine text-pine-ink"
                      : "text-muted hover:text-ink"
                  }`}
                >
                  Baseline
                </button>
                <button
                  type="button"
                  onClick={() => setActiveEdit("comparison")}
                  className={`rounded-full px-3.5 py-1 text-xs font-medium transition-colors ${
                    activeEdit === "comparison"
                      ? "bg-mint text-[#0B1F1B]"
                      : "text-muted hover:text-ink"
                  }`}
                >
                  Scenario B
                </button>
              </div>
            )}
          </div>
        </CardHeader>
        <CardContent className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          <SliderRow
            label="Nightly Sleep"
            value={currentParams.sleep_hours}
            unit="h"
            min={4}
            max={10}
            step={0.5}
            onChange={(v) => updateParam("sleep_hours", v)}
          />
          <SliderRow
            label="Caffeine Dose"
            value={currentParams.caffeine_mg}
            unit="mg"
            min={0}
            max={500}
            step={20}
            onChange={(v) => updateParam("caffeine_mg", v)}
          />
          <SliderRow
            label="Last Caffeine Hour"
            value={currentParams.caffeine_hour}
            unit=":00"
            min={6}
            max={20}
            step={0.5}
            onChange={(v) => updateParam("caffeine_hour", v)}
          />
          <SliderRow
            label="Meal Carbohydrates"
            value={currentParams.meal_carbs_g}
            unit="g"
            min={0}
            max={140}
            step={5}
            onChange={(v) => updateParam("meal_carbs_g", v)}
          />
          <SliderRow
            label="Glycemic Factor"
            value={currentParams.glycemic_factor}
            unit="×"
            min={0.6}
            max={1.4}
            step={0.05}
            onChange={(v) => updateParam("glycemic_factor", v)}
          />
          <SliderRow
            label="Post-Meal Walk"
            value={currentParams.post_meal_walk_minutes}
            unit="min"
            min={0}
            max={45}
            step={5}
            onChange={(v) => updateParam("post_meal_walk_minutes", v)}
          />
          <SliderRow
            label="Moderate Exercise / wk"
            value={currentParams.weekly_moderate_minutes}
            unit="min"
            min={0}
            max={400}
            step={15}
            onChange={(v) => updateParam("weekly_moderate_minutes", v)}
          />
          <SliderRow
            label="Vigorous Exercise / wk"
            value={currentParams.weekly_vigorous_minutes}
            unit="min"
            min={0}
            max={200}
            step={10}
            onChange={(v) => updateParam("weekly_vigorous_minutes", v)}
          />
          <SliderRow
            label="Caffeine Half-Life"
            value={currentParams.caffeine_half_life_hours}
            unit="h"
            min={3}
            max={9}
            step={0.5}
            onChange={(v) => updateParam("caffeine_half_life_hours", v)}
          />
        </CardContent>
      </Card>

      {error && (
        <p className="text-sm text-red-700 dark:text-red-300" role="alert">
          {error}
        </p>
      )}

      {/* Summary KPIs */}
      {data && (
        <>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Card className="p-5">
              <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted">
                Caffeine at Bedtime
              </p>
              <p className="mt-2 text-2xl font-semibold text-ink">
                {data.baseline.caffeine.at_bedtime_mg.toFixed(0)} mg
              </p>
              {data.comparison && (
                <p className="mt-1 text-xs text-accent">
                  Scenario B: {data.comparison.caffeine.at_bedtime_mg.toFixed(0)} mg
                </p>
              )}
            </Card>
            <Card className="p-5">
              <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted">
                Day-7 Alertness Index
              </p>
              <p className="mt-2 text-2xl font-semibold text-ink">
                {data.baseline.sleep.day7_alertness_index.toFixed(0)} / 100
              </p>
              {data.comparison && (
                <p className="mt-1 text-xs text-accent">
                  Scenario B: {data.comparison.sleep.day7_alertness_index.toFixed(0)} / 100
                </p>
              )}
            </Card>
            <Card className="p-5">
              <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted">
                Peak Glucose Proxy
              </p>
              <p className="mt-2 text-2xl font-semibold text-ink">
                {data.baseline.glucose_insulin.peak_glucose_mmol_l.toFixed(2)} mmol/L
              </p>
              {data.comparison && (
                <p className="mt-1 text-xs text-accent">
                  Scenario B: {data.comparison.glucose_insulin.peak_glucose_mmol_l.toFixed(2)} mmol/L
                </p>
              )}
            </Card>
            <Card className="p-5">
              <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted">
                WHO Activity Equiv.
              </p>
              <p className="mt-2 text-2xl font-semibold text-ink">
                {data.baseline.activity.weekly_moderate_equivalent_min.toFixed(0)} min
              </p>
              {data.comparison && (
                <p className="mt-1 text-xs text-accent">
                  Scenario B: {data.comparison.activity.weekly_moderate_equivalent_min.toFixed(0)} min
                </p>
              )}
            </Card>
          </div>

          {/* Charts */}
          <div className="grid gap-5 lg:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle>Caffeine Decay Curve</CardTitle>
                <CardDescription>First-order half-life elimination proxy (mg).</CardDescription>
              </CardHeader>
              <CardContent className="h-[260px]">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={caffeineChart}>
                    <CartesianGrid strokeDasharray="3 3" opacity={0.25} />
                    <XAxis dataKey="hour" tick={{ fontSize: 11, fill: "rgb(var(--color-text-secondary))" }} />
                    <YAxis tick={{ fontSize: 11, fill: "rgb(var(--color-text-secondary))" }} />
                    <Tooltip contentStyle={{ backgroundColor: "rgb(var(--color-card))", borderColor: "rgb(var(--color-border))", borderRadius: 12, fontSize: 12 }} />
                    <Legend />
                    <Line type="monotone" dataKey="Baseline" stroke="rgb(var(--color-pine))" strokeWidth={2.5} dot={false} />
                    {data.comparison && (
                      <Line type="monotone" dataKey="ScenarioB" name="Scenario B" stroke="rgb(var(--color-status-ok))" strokeWidth={2.5} dot={false} strokeDasharray="5 4" />
                    )}
                  </LineChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Post-Meal Glucose Response</CardTitle>
                <CardDescription>Simplified educational curve around 5.0 mmol/L baseline.</CardDescription>
              </CardHeader>
              <CardContent className="h-[260px]">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={glucoseChart}>
                    <CartesianGrid strokeDasharray="3 3" opacity={0.25} />
                    <XAxis dataKey="min" tick={{ fontSize: 11, fill: "rgb(var(--color-text-secondary))" }} />
                    <YAxis domain={[4.5, "auto"]} tick={{ fontSize: 11, fill: "rgb(var(--color-text-secondary))" }} />
                    <Tooltip contentStyle={{ backgroundColor: "rgb(var(--color-card))", borderColor: "rgb(var(--color-border))", borderRadius: 12, fontSize: 12 }} />
                    <Legend />
                    <Line type="monotone" dataKey="Baseline" stroke="rgb(var(--color-pine))" strokeWidth={2.5} dot={false} />
                    {data.comparison && (
                      <Line type="monotone" dataKey="ScenarioB" name="Scenario B" stroke="rgb(var(--color-status-ok))" strokeWidth={2.5} dot={false} strokeDasharray="5 4" />
                    )}
                  </LineChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>
          </div>

          <Card>
            <CardHeader>
              <CardTitle>7-Day Alertness Trajectory</CardTitle>
              <CardDescription>Simplified educational sleep-debt proxy (0–100 index).</CardDescription>
            </CardHeader>
            <CardContent className="h-[240px]">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={sleepChart}>
                  <CartesianGrid strokeDasharray="3 3" opacity={0.25} />
                  <XAxis dataKey="day" tick={{ fontSize: 11, fill: "rgb(var(--color-text-secondary))" }} />
                  <YAxis domain={[25, 100]} tick={{ fontSize: 11, fill: "rgb(var(--color-text-secondary))" }} />
                  <Tooltip contentStyle={{ backgroundColor: "rgb(var(--color-card))", borderColor: "rgb(var(--color-border))", borderRadius: 12, fontSize: 12 }} />
                  <Legend />
                  <Line type="monotone" dataKey="Baseline" stroke="rgb(var(--color-pine))" strokeWidth={2.5} />
                  {data.comparison && (
                    <Line type="monotone" dataKey="ScenarioB" name="Scenario B" stroke="rgb(var(--color-status-ok))" strokeWidth={2.5} strokeDasharray="5 4" />
                  )}
                </LineChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Model Assumptions &amp; Equations</CardTitle>
            </CardHeader>
            <CardContent className="space-y-1.5 text-sm text-muted">
              {data.baseline.assumptions.map((item) => (
                <p key={item}>• {item}</p>
              ))}
            </CardContent>
          </Card>
        </>
      )}

      {!data && loading && (
        <div className="flex items-center justify-center py-10 text-muted text-sm gap-2">
          <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
          Loading simulation...
        </div>
      )}
    </div>
  );
}
