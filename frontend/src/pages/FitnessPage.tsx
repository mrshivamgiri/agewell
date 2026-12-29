import { useCallback, useEffect, useState, type FormEvent } from "react";
import {
  Activity,
  AlertCircle,
  CheckCircle2,
  FlaskConical,
  HeartPulse,
  Loader2,
  Plus,
  Trash2,
} from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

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
import {
  deleteFitnessLog,
  fetchFitnessActivities,
  fetchFitnessLogs,
  logFitnessSession,
} from "@/services/api";
import type { ActivityOption, FitnessLog } from "@/types/modules";

export function FitnessPage() {
  const [activities, setActivities] = useState<ActivityOption[]>([]);
  const [logs, setLogs] = useState<FitnessLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [activityType, setActivityType] = useState("brisk_walking");
  const [duration, setDuration] = useState("35");
  const [intensity, setIntensity] = useState<"light" | "moderate" | "vigorous">("moderate");
  const [weight, setWeight] = useState("");
  const [avgHr, setAvgHr] = useState("");
  const [notes, setNotes] = useState("");
  const [saving, setSaving] = useState(false);

  const refresh = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [actData, logList] = await Promise.all([
        fetchFitnessActivities(),
        fetchFitnessLogs(),
      ]);
      setActivities(actData.activities);
      setLogs(logList);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load fitness module.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const handleLog = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    const dur = Number(duration);
    if (!Number.isFinite(dur) || dur <= 0 || dur > 720) {
      setError("Enter a valid duration between 1 and 720 minutes.");
      return;
    }

    const savedAgeRaw = window.localStorage.getItem("agewell-chronological-age");
    const chronoAge = savedAgeRaw ? Number(savedAgeRaw) : null;

    setSaving(true);
    try {
      await logFitnessSession({
        activity_type: activityType,
        duration_minutes: dur,
        intensity,
        body_weight_kg: weight.trim() ? Number(weight) : null,
        avg_heart_rate_bpm: avgHr.trim() ? Number(avgHr) : null,
        chronological_age_years:
          chronoAge && Number.isFinite(chronoAge) && chronoAge >= 18 ? chronoAge : null,
        notes: notes.trim() || null,
        save_log: true,
        is_synthetic: false,
      });
      setNotes("");
      setAvgHr("");
      await refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save fitness session.");
    } finally {
      setSaving(false);
    }
  };

  const handleLoadSyntheticDemo = async () => {
    setSaving(true);
    setError(null);
    try {
      const today = new Date();
      const samples: Array<{ offset: number; type: string; min: number; intensity: "light" | "moderate" | "vigorous"; hr: number }> = [
        { offset: 4, type: "brisk_walking", min: 40, intensity: "moderate", hr: 112 },
        { offset: 2, type: "cycling", min: 45, intensity: "moderate", hr: 132 },
        { offset: 1, type: "strength_training", min: 50, intensity: "vigorous", hr: 124 },
      ];
      for (const s of samples) {
        const d = new Date(today);
        d.setDate(today.getDate() - s.offset);
        await logFitnessSession({
          activity_date: d.toISOString().slice(0, 10),
          activity_type: s.type,
          duration_minutes: s.min,
          intensity: s.intensity,
          body_weight_kg: 72,
          avg_heart_rate_bpm: s.hr,
          chronological_age_years: 38,
          notes: "Synthetic demo entry",
          save_log: true,
          is_synthetic: true,
        });
      }
      await refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not add synthetic demo logs.");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await deleteFitnessLog(id);
      setLogs((prev) => prev.filter((l) => l.id !== id));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not delete entry.");
    }
  };

  const totalMinutes = logs.reduce((acc, item) => acc + item.duration_minutes, 0);
  const chartData = [...logs]
    .reverse()
    .slice(-10)
    .map((log) => ({
      date: log.activity_date.slice(5),
      minutes: log.duration_minutes,
    }));

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
        <div className="max-w-2xl">
          <div className="mb-2 flex flex-wrap items-center gap-2">
            <Badge variant="ok">
              <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
              Active · Local SQLite
            </Badge>
            <Badge variant="accent">No Simulated Sensors</Badge>
          </div>
          <h2 className="text-2xl font-semibold tracking-tight text-ink">
            Fitness Insights
          </h2>
          <p className="mt-1.5 text-sm leading-relaxed text-muted">
            Log real activity sessions and optional measured heart rate. Calorie and HR
            zone estimates appear only when required inputs are provided.
          </p>
        </div>
        <Button
          variant="secondary"
          size="sm"
          onClick={() => void handleLoadSyntheticDemo()}
          disabled={saving}
        >
          <FlaskConical className="h-3.5 w-3.5" aria-hidden="true" />
          Add Synthetic Demo Logs
        </Button>
      </div>

      {error && (
        <div role="alert" className="flex items-center gap-2 rounded-2xl border border-status-err/30 bg-status-err/10 p-3.5 text-sm text-red-700 dark:text-red-300">
          <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{error}</span>
        </div>
      )}

      {/* Log Form */}
      <Card>
        <CardHeader>
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-full bg-mint text-[#0B1F1B]">
              <HeartPulse className="h-4 w-4" aria-hidden="true" />
            </span>
            <div>
              <CardTitle>Log Exercise Session</CardTitle>
              <CardDescription>
                Uses ACSM MET energy formula only when weight is supplied.
              </CardDescription>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleLog} className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <div className="space-y-1.5">
              <label htmlFor="fit-activity" className="text-xs font-medium text-ink">
                Activity
              </label>
              <select
                id="fit-activity"
                value={activityType}
                onChange={(e) => setActivityType(e.target.value)}
                className="h-10 w-full rounded-2xl border border-hairline bg-surface px-3.5 text-sm text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
              >
                {activities.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.label} ({a.base_met} MET)
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-1.5">
              <label htmlFor="fit-duration" className="text-xs font-medium text-ink">
                Duration (min)
              </label>
              <Input
                id="fit-duration"
                type="number"
                min={1}
                max={720}
                value={duration}
                onChange={(e) => setDuration(e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <label htmlFor="fit-intensity" className="text-xs font-medium text-ink">
                Intensity
              </label>
              <select
                id="fit-intensity"
                value={intensity}
                onChange={(e) =>
                  setIntensity(e.target.value as "light" | "moderate" | "vigorous")
                }
                className="h-10 w-full rounded-2xl border border-hairline bg-surface px-3.5 text-sm text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
              >
                <option value="light">Light (0.85×)</option>
                <option value="moderate">Moderate (1.0×)</option>
                <option value="vigorous">Vigorous (1.25×)</option>
              </select>
            </div>
            <div className="space-y-1.5">
              <label htmlFor="fit-weight" className="text-xs font-medium text-ink">
                Body Weight (kg, optional)
              </label>
              <Input
                id="fit-weight"
                type="number"
                step="any"
                placeholder="For kcal estimate"
                value={weight}
                onChange={(e) => setWeight(e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <label htmlFor="fit-hr" className="text-xs font-medium text-ink">
                Measured Avg HR (bpm, optional)
              </label>
              <Input
                id="fit-hr"
                type="number"
                placeholder="If measured"
                value={avgHr}
                onChange={(e) => setAvgHr(e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <label htmlFor="fit-notes" className="text-xs font-medium text-ink">
                Notes (optional)
              </label>
              <Input
                id="fit-notes"
                placeholder="e.g. Morning park loop"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
              />
            </div>
            <div className="sm:col-span-2 lg:col-span-3 pt-1">
              <Button type="submit" disabled={saving}>
                {saving ? (
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                ) : (
                  <Plus className="h-4 w-4" aria-hidden="true" />
                )}
                Save Session
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      {/* Chart + History */}
      <div className="grid gap-5 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Session Duration Trend</CardTitle>
            <CardDescription>Total logged: {totalMinutes.toFixed(0)} minutes.</CardDescription>
          </CardHeader>
          <CardContent className="h-[260px]">
            {chartData.length === 0 ? (
              <EmptyState
                icon={Activity}
                title="No sessions logged yet"
                description="Log a workout above or add clearly labelled synthetic demo entries."
              />
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" opacity={0.25} />
                  <XAxis dataKey="date" tick={{ fontSize: 11, fill: "rgb(var(--color-text-secondary))" }} />
                  <YAxis tick={{ fontSize: 11, fill: "rgb(var(--color-text-secondary))" }} />
                  <Tooltip contentStyle={{ backgroundColor: "rgb(var(--color-card))", borderColor: "rgb(var(--color-border))", borderRadius: 12, fontSize: 12 }} />
                  <Bar dataKey="minutes" fill="rgb(var(--color-pine))" radius={[8, 8, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Exercise History</CardTitle>
            <CardDescription>Stored locally in SQLite.</CardDescription>
          </CardHeader>
          <CardContent>
            {loading ? (
              <p className="text-sm text-muted">Loading...</p>
            ) : logs.length === 0 ? (
              <p className="py-6 text-sm text-muted">No recorded workouts yet.</p>
            ) : (
              <div className="divide-y divide-hairline/50 max-h-[260px] overflow-y-auto pr-1">
                {logs.map((log) => (
                  <div key={log.id} className="flex items-start justify-between gap-3 py-3 text-sm">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="font-medium capitalize text-ink">
                          {log.activity_type.replace("_", " ")}
                        </span>
                        {log.is_synthetic && <Badge variant="accent">Synthetic</Badge>}
                      </div>
                      <p className="text-xs text-muted">
                        {log.activity_date} · {log.duration_minutes} min · {log.effective_met} MET
                        {log.estimated_kcal !== null ? ` · ~${log.estimated_kcal} kcal` : ""}
                      </p>
                      {log.heart_rate_zone && (
                        <p className="text-[11px] text-accent">{log.heart_rate_zone}</p>
                      )}
                    </div>
                    <Button
                      variant="ghost"
                      size="sm"
                      aria-label="Delete fitness log"
                      onClick={() => void handleDelete(log.id)}
                      className="text-muted hover:text-red-600"
                    >
                      <Trash2 className="h-4 w-4" aria-hidden="true" />
                    </Button>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <Card className="bg-surface-subtle/50 border-hairline">
        <CardContent className="p-4 text-xs leading-relaxed text-muted">
          <strong className="text-ink">Transparency Note:</strong> AGEWELL does not pretend
          to access device sensors or generate unverified camera pulse readings. All
          heart-rate values shown here come strictly from measurements you enter.
        </CardContent>
      </Card>
    </div>
  );
}
