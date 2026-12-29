import { useEffect, useState, type FormEvent } from "react";
import {
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  KeyRound,
  Loader2,
  Send,
  ShieldCheck,
  Sparkles,
} from "lucide-react";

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
import { fetchCoachStatus, sendCoachChat } from "@/services/api";
import type { CoachStatusResponse } from "@/types/modules";
import type { SavedPhenoAgeSummary } from "@/types/phenoage";

interface ChatMessage {
  role: "user" | "assistant";
  content: string;
  provider?: string;
  model?: string;
  validationStatus?: "passed" | "flagged";
  validationNotes?: string[];
  grounded?: boolean;
}

const STARTER_PROMPTS = [
  "Explain what PhenoAge measures and what it does not mean.",
  "Why does CRP use a natural logarithm in PhenoAge?",
  "Explain the caffeine half-life assumption in the Lifestyle Simulator.",
] as const;

function readSavedPhenoAge(): SavedPhenoAgeSummary | null {
  try {
    const raw = window.localStorage.getItem("agewell-last-phenoage");
    return raw ? (JSON.parse(raw) as SavedPhenoAgeSummary) : null;
  } catch {
    return null;
  }
}

export function CoachPage() {
  const [status, setStatus] = useState<CoachStatusResponse | null>(null);
  const [provider, setProvider] = useState<"auto" | "gemini" | "groq">("auto");
  const [consented, setConsented] = useState(false);
  const [attachContext, setAttachContext] = useState(true);

  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [draft, setDraft] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const savedPhenoAge = readSavedPhenoAge();

  useEffect(() => {
    void fetchCoachStatus()
      .then(setStatus)
      .catch(() => setStatus(null));
  }, []);

  const handleSend = async (text: string) => {
    const trimmed = text.trim();
    if (!trimmed) return;
    setError(null);

    if (!consented) {
      setError("Please check the consent box before sending a message to Gemini or Groq.");
      return;
    }

    const userMsg: ChatMessage = { role: "user", content: trimmed };
    setMessages((prev) => [...prev, userMsg]);
    setDraft("");
    setSending(true);

    try {
      const response = await sendCoachChat({
        message: trimmed,
        provider,
        user_consented: true,
        history: messages.map((m) => ({ role: m.role, content: m.content })),
        verified_context:
          attachContext && savedPhenoAge
            ? {
                phenoage_years: savedPhenoAge.phenoage_years,
                chronological_age_years: savedPhenoAge.chronological_age_years,
                age_delta_years: savedPhenoAge.age_delta_years,
                is_synthetic: savedPhenoAge.is_synthetic,
              }
            : null,
      });

      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          content: response.reply,
          provider: response.provider_used,
          model: response.model,
          validationStatus: response.validation_status,
          validationNotes: response.validation_notes,
          grounded: response.grounded_with_verified_data,
        },
      ]);
    } catch (err) {
      setError(err instanceof Error ? err.message : "AI Coach request failed.");
    } finally {
      setSending(false);
    }
  };

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    void handleSend(draft);
  };

  return (
    <div className="space-y-6">
      <div className="max-w-2xl">
        <div className="mb-2 flex flex-wrap items-center gap-2">
          <Badge variant={status?.any_configured ? "ok" : "warn"}>
            {status?.any_configured ? (
              <>
                <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                Provider Configured
              </>
            ) : (
              <>
                <KeyRound className="h-3 w-3" aria-hidden="true" />
                API Key Required
              </>
            )}
          </Badge>
          <Badge variant="accent">Gemini · Groq Modular</Badge>
        </div>
        <h2 className="text-2xl font-semibold tracking-tight text-ink">
          AI Health Coach
        </h2>
        <p className="mt-1.5 text-sm leading-relaxed text-muted">
          An educational assistant grounded strictly in validated application results.
          API keys stay on the FastAPI backend and every response passes a validation check.
        </p>
      </div>

      {/* Provider Status & Consent */}
      <Card>
        <CardHeader>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <span className="flex h-10 w-10 items-center justify-center rounded-full bg-mint text-[#0B1F1B]">
                <Sparkles className="h-4 w-4" aria-hidden="true" />
              </span>
              <div>
                <CardTitle>Provider &amp; Consent Controls</CardTitle>
                <CardDescription>
                  Select Gemini or Groq and confirm before sending prompts externally.
                </CardDescription>
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
              {status?.providers.map((p) => (
                <Badge key={p.id} variant={p.configured ? "ok" : "neutral"}>
                  {p.name}: {p.configured ? "Ready" : "Key missing"}
                </Badge>
              ))}
            </div>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          {status && !status.any_configured && (
            <div className="rounded-2xl border border-status-warn/30 bg-status-warn/5 p-4 text-xs leading-relaxed text-muted">
              <p className="font-semibold text-ink">Add your API keys securely on the backend:</p>
              <p className="mt-1">
                Create <code className="font-medium text-ink">d:\Projects\AGEWELL\.env</code>{" "}
                (already gitignored) with <code className="font-medium text-ink">GEMINI_API_KEY=...</code>{" "}
                and/or <code className="font-medium text-ink">GROQ_API_KEY=...</code>, then
                restart the backend. Keys are never exposed in frontend code.
              </p>
            </div>
          )}

          <div className="flex flex-wrap items-center gap-2">
            {(["auto", "gemini", "groq"] as const).map((opt) => (
              <Button
                key={opt}
                type="button"
                size="sm"
                variant={provider === opt ? "primary" : "secondary"}
                onClick={() => setProvider(opt)}
              >
                {opt === "auto" ? "Auto (Fallback)" : opt === "gemini" ? "Gemini" : "Groq"}
              </Button>
            ))}
          </div>

          <div className="space-y-2.5 text-sm">
            <label className="flex items-start gap-2.5 cursor-pointer">
              <input
                type="checkbox"
                checked={consented}
                onChange={(e) => setConsented(e.target.checked)}
                className="mt-1 h-4 w-4 accent-accent"
              />
              <span className="text-ink leading-snug">
                I consent to sending my question to the selected external AI API provider
                for educational explanations only.
              </span>
            </label>

            {savedPhenoAge && (
              <label className="flex items-start gap-2.5 cursor-pointer text-xs text-muted">
                <input
                  type="checkbox"
                  checked={attachContext}
                  onChange={(e) => setAttachContext(e.target.checked)}
                  className="mt-0.5 h-3.5 w-3.5 accent-accent"
                />
                <span>
                  Attach latest PhenoAge summary ({savedPhenoAge.phenoage_years.toFixed(1)} yrs
                  {savedPhenoAge.is_synthetic ? " · Synthetic Demo" : ""})
                </span>
              </label>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Conversation */}
      <Card>
        <CardContent className="p-5 space-y-4">
          {messages.length === 0 ? (
            <div className="space-y-4 py-4">
              <p className="text-sm text-muted">Try asking an educational question:</p>
              <div className="flex flex-wrap gap-2">
                {STARTER_PROMPTS.map((prompt) => (
                  <button
                    key={prompt}
                    type="button"
                    onClick={() => setDraft(prompt)}
                    className="rounded-full border border-hairline bg-surface-subtle px-4 py-2 text-left text-xs font-medium text-ink transition-colors hover:bg-mint-soft"
                  >
                    {prompt}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <div className="space-y-4 max-h-[420px] overflow-y-auto pr-1">
              {messages.map((msg, idx) => (
                <div
                  key={idx}
                  className={`rounded-2xl p-4 text-sm leading-relaxed ${
                    msg.role === "user"
                      ? "ml-auto max-w-[85%] bg-pine text-pine-ink"
                      : "mr-auto max-w-[92%] bg-surface-subtle text-ink border border-hairline/70"
                  }`}
                >
                  <p className="whitespace-pre-wrap">{msg.content}</p>
                  {msg.role === "assistant" && (
                    <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-hairline/60 pt-2 text-[11px] text-muted">
                      <span>
                        {msg.provider} · {msg.model}
                      </span>
                      {msg.validationStatus === "passed" ? (
                        <Badge variant="ok">
                          <ShieldCheck className="h-3 w-3" aria-hidden="true" />
                          Response Checked
                        </Badge>
                      ) : (
                        <Badge variant="warn">
                          <AlertTriangle className="h-3 w-3" aria-hidden="true" />
                          Caution Flagged
                        </Badge>
                      )}
                      {msg.grounded && <Badge variant="accent">Grounded</Badge>}
                    </div>
                  )}
                  {msg.validationNotes && msg.validationNotes.length > 0 && (
                    <div className="mt-2 text-xs text-amber-800 dark:text-amber-300">
                      {msg.validationNotes.map((note) => (
                        <p key={note}>• {note}</p>
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}

          {error && (
            <div role="alert" className="flex items-start gap-2 rounded-2xl border border-status-err/30 bg-status-err/10 p-3 text-xs text-red-700 dark:text-red-300">
              <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={onSubmit} className="flex gap-2">
            <Input
              placeholder="Ask about PhenoAge, lab markers, or simulator assumptions..."
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              disabled={sending}
              className="flex-1"
            />
            <Button type="submit" disabled={sending || !draft.trim()}>
              {sending ? (
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              ) : (
                <Send className="h-4 w-4" aria-hidden="true" />
              )}
              Send
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
