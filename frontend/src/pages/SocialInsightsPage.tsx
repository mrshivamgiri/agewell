import { useState } from "react";
import {
  CheckCircle2,
  FlaskConical,
  Loader2,
  ShieldCheck,
  Users,
} from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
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
import { analyzeSocialMetadata } from "@/services/api";
import type { SocialAnalyzeResponse, SocialMetadataDay } from "@/types/modules";

const SYNTHETIC_WEEK: SocialMetadataDay[] = [
  { date: "2026-01-05", outgoing_count: 8, incoming_count: 10, avg_response_minutes: 22 },
  { date: "2026-01-06", outgoing_count: 11, incoming_count: 9, avg_response_minutes: 18 },
  { date: "2026-01-07", outgoing_count: 6, incoming_count: 7, avg_response_minutes: 41 },
  { date: "2026-01-08", outgoing_count: 14, incoming_count: 16, avg_response_minutes: 14 },
  { date: "2026-01-09", outgoing_count: 9, incoming_count: 11, avg_response_minutes: 28 },
  { date: "2026-01-10", outgoing_count: 12, incoming_count: 14, avg_response_minutes: 19 },
  { date: "2026-01-11", outgoing_count: 7, incoming_count: 8, avg_response_minutes: 34 },
];

export function SocialInsightsPage() {
  const [result, setResult] = useState<SocialAnalyzeResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const runAnalysis = async (days: SocialMetadataDay[], synthetic: boolean) => {
    setLoading(true);
    setError(null);
    try {
      const res = await analyzeSocialMetadata(days, synthetic);
      setResult(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not analyze metadata.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
        <div className="max-w-2xl">
          <div className="mb-2 flex flex-wrap items-center gap-2">
            <Badge variant="ok">
              <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
              Active · Metadata Only
            </Badge>
            <Badge variant="accent">No Content Access</Badge>
          </div>
          <h2 className="text-2xl font-semibold tracking-tight text-ink">
            Social Insights
          </h2>
          <p className="mt-1.5 text-sm leading-relaxed text-muted">
            Explore descriptive trends from voluntary numeric interaction counts and
            response times. Private message contents are never read or stored.
          </p>
        </div>

        <Button
          variant="primary"
          size="sm"
          onClick={() => void runAnalysis(SYNTHETIC_WEEK, true)}
          disabled={loading}
        >
          {loading ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
          ) : (
            <FlaskConical className="h-3.5 w-3.5" aria-hidden="true" />
          )}
          Analyze Synthetic Demo Week
        </Button>
      </div>

      <Card className="bg-surface-subtle/50 border-hairline">
        <CardContent className="flex items-start gap-3 p-4 text-sm">
          <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-accent" aria-hidden="true" />
          <p className="leading-relaxed text-muted">
            <strong className="font-semibold text-ink">Strict Boundary:</strong> Metadata
            patterns describe timing and volume only. They cannot reliably measure
            loneliness, mental health, or relationship quality.
          </p>
        </CardContent>
      </Card>

      {error && (
        <p className="text-sm text-red-700 dark:text-red-300" role="alert">
          {error}
        </p>
      )}

      {!result ? (
        <Card className="p-10 text-center space-y-3">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-mint text-[#0B1F1B]">
            <Users className="h-5 w-5" aria-hidden="true" />
          </div>
          <h3 className="text-lg font-semibold text-ink">No metadata loaded</h3>
          <p className="mx-auto max-w-md text-sm text-muted">
            Click <strong>Analyze Synthetic Demo Week</strong> above to preview how
            metadata-only interaction rhythm charts work via <code className="text-xs">/api/social/analyze</code>.
          </p>
        </Card>
      ) : (
        <div className="space-y-6 page-enter">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Card className="p-5">
              <div className="flex items-center justify-between gap-2">
                <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted whitespace-nowrap">
                  Total Events
                </p>
                {result.is_synthetic && <Badge variant="accent">Synthetic</Badge>}
              </div>
              <p className="mt-2 text-2xl font-semibold text-ink">
                {result.total_interactions}
              </p>
            </Card>
            <Card className="p-5">
              <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted">
                Avg / Day
              </p>
              <p className="mt-2 text-2xl font-semibold text-ink">
                {result.avg_daily_interactions}
              </p>
            </Card>
            <Card className="p-5">
              <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted">
                In / Out Ratio
              </p>
              <p className="mt-2 text-2xl font-semibold text-ink">
                {result.incoming_to_outgoing_ratio ?? "—"}
              </p>
            </Card>
            <Card className="p-5">
              <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted">
                Avg Response
              </p>
              <p className="mt-2 text-2xl font-semibold text-ink">
                {result.avg_response_minutes !== null
                  ? `${result.avg_response_minutes} min`
                  : "—"}
              </p>
            </Card>
          </div>

          <Card>
            <CardHeader>
              <CardTitle>Daily Interaction Metadata</CardTitle>
              <CardDescription>Outgoing vs. incoming counts (synthetic demo week).</CardDescription>
            </CardHeader>
            <CardContent className="h-[280px]">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={result.timeline}>
                  <CartesianGrid strokeDasharray="3 3" opacity={0.25} />
                  <XAxis dataKey="date" tick={{ fontSize: 11, fill: "rgb(var(--color-text-secondary))" }} />
                  <YAxis tick={{ fontSize: 11, fill: "rgb(var(--color-text-secondary))" }} />
                  <Tooltip contentStyle={{ backgroundColor: "rgb(var(--color-card))", borderColor: "rgb(var(--color-border))", borderRadius: 12, fontSize: 12 }} />
                  <Legend />
                  <Bar dataKey="outgoing_count" name="Outgoing" fill="rgb(var(--color-pine))" radius={[6, 6, 0, 0]} />
                  <Bar dataKey="incoming_count" name="Incoming" fill="rgb(var(--color-status-ok))" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Limitations</CardTitle>
            </CardHeader>
            <CardContent className="space-y-1.5 text-sm text-muted">
              {result.limitations.map((item) => (
                <p key={item}>• {item}</p>
              ))}
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}
