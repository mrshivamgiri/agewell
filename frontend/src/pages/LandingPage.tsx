import {
  ArrowRight,
  CheckCircle2,
  Dna,
  Lock,
  Microscope,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { Link } from "react-router-dom";

import heroPortrait from "@/assets/hero-agewell.jpg";
import { BackendStatusBadge } from "@/components/BackendStatusBadge";
import { BrandMark } from "@/components/BrandMark";
import { ThemeToggle } from "@/components/ThemeToggle";
import { Badge } from "@/components/ui/badge";
import { PillAction } from "@/components/ui/button";
import type { BackendHealthState } from "@/hooks/useBackendHealth";
import type { Theme } from "@/hooks/useTheme";
import { APP_NAV_ITEMS } from "@/utils/constants";

interface LandingPageProps {
  theme: Theme;
  onToggleTheme: () => void;
  health: BackendHealthState;
}

const PRINCIPLES = [
  {
    icon: Microscope,
    title: "Science before speculation",
    description:
      "Calculations live in an isolated Python engine with documented units, ranges, and transparent limitations. Missing biomarkers are never invented.",
  },
  {
    icon: Lock,
    title: "Privacy by design",
    description:
      "Local SQLite storage by default, zero reading of private message contents, and explicit consent before any external AI API processing.",
  },
  {
    icon: Sparkles,
    title: "Honest AI explanations",
    description:
      "AI explains validated results in plain, calm language — never fabricating biomarkers, claiming diagnoses, or replacing medical care.",
  },
] as const;

const HEADER_LINKS = [
  { label: "Home", to: "/" },
  { label: "Dashboard", to: "/overview" },
  { label: "Bio Age", to: "/biological-age" },
  { label: "Lab Reports", to: "/lab-reports" },
  { label: "Privacy", to: "/privacy" },
] as const;

export function LandingPage({ theme, onToggleTheme, health }: LandingPageProps) {
  return (
    <div className="min-h-screen bg-canvas text-ink">
      {/* Calm editorial top bar */}
      <header className="sticky top-0 z-30 border-b border-hairline/70 bg-canvas/90 backdrop-blur-xl">
        <div className="mx-auto flex h-[76px] max-w-[1280px] items-center justify-between gap-4 px-5 sm:px-8">
          <BrandMark to="/" />

          <nav
            aria-label="Landing navigation"
            className="hidden items-center gap-7 md:flex"
          >
            {HEADER_LINKS.map((link) => (
              <Link
                key={link.to}
                to={link.to}
                className="text-[14px] font-medium text-muted transition-colors hover:text-ink"
              >
                {link.label}
              </Link>
            ))}
          </nav>

          <div className="flex items-center gap-2 sm:gap-3">
            <ThemeToggle theme={theme} onToggle={onToggleTheme} />
            <Link to="/overview">
              <PillAction label="Open App" icon={ArrowRight} compact />
            </Link>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-[1280px] px-5 pb-24 sm:px-8">
        {/* Split 50/50 Editorial Hero */}
        <section className="grid items-center gap-12 pb-20 pt-10 lg:grid-cols-[1.06fr_0.94fr] lg:gap-16 lg:pb-24 lg:pt-8 page-enter">
          {/* Left column */}
          <div className="max-w-xl">
            <p className="eyebrow-label mb-7">
              <span
                className="h-2 w-2 rounded-full bg-mint border border-accent/40"
                aria-hidden="true"
              />
              <span>Science-led health intelligence, a clearer approach</span>
            </p>

            <h1 className="text-[42px] font-medium leading-[1.04] tracking-[-0.032em] text-ink sm:text-[58px] lg:text-[64px]">
              A healthier life starts with understanding your biology.
            </h1>

            <p className="mt-7 max-w-lg text-[16px] leading-[1.65] text-muted sm:text-[17px]">
              From verified lab report extraction to transparent PhenoAge modeling,
              AGEWELL turns complex health data into calm, actionable clarity.
            </p>

            <div className="mt-9 flex flex-wrap items-center gap-3.5">
              <Link to="/overview">
                <PillAction label="Open Your Dashboard" icon={ArrowRight} tone="pine" />
              </Link>
              <Link to="/biological-age">
                <PillAction label="Calculate Bio Age" icon={Dna} tone="light" />
              </Link>
            </div>

            {/* Inline subtle trust checkmarks */}
            <ul className="mt-10 flex flex-wrap items-center gap-x-6 gap-y-3 text-[13px] text-muted">
              <li className="inline-flex items-center gap-2">
                <span className="flex h-5 w-5 items-center justify-center rounded-full bg-mint-soft text-accent border border-accent/20">
                  <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                </span>
                Science first
              </li>
              <li className="inline-flex items-center gap-2">
                <span className="flex h-5 w-5 items-center justify-center rounded-full bg-mint-soft text-accent border border-accent/20">
                  <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                </span>
                Clear methodology
              </li>
              <li className="inline-flex items-center gap-2">
                <span className="flex h-5 w-5 items-center justify-center rounded-full bg-mint-soft text-accent border border-accent/20">
                  <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                </span>
                Local-first privacy
              </li>
            </ul>
          </div>

          {/* Right column: editorial portrait with subtle floating status pill */}
          <div className="relative mx-auto w-full max-w-[540px] lg:max-w-none">
            <div className="relative overflow-hidden rounded-[28px] border border-hairline/70 bg-[#E6DDD0] shadow-soft-lg dark:shadow-dark-soft">
              <img
                src={heroPortrait}
                alt="Calm editorial wellness portrait representing healthy aging with AGEWELL"
                className="aspect-[4/5] w-full object-cover object-top lg:h-[600px] lg:aspect-auto"
              />

              {/* Subtle bottom-left floating card matching Avodent layout grammar */}
              <div className="absolute bottom-5 left-5 right-5 sm:right-auto">
                <div className="flex items-center gap-3.5 rounded-2xl border border-hairline/70 bg-surface/95 px-4 py-3 shadow-soft backdrop-blur-md">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-mint text-[#0B1F1B]">
                    <Dna className="h-[18px] w-[18px]" aria-hidden="true" />
                  </span>
                  <div className="min-w-0">
                    <p className="text-[14px] font-semibold tracking-tight text-ink">
                      PhenoAge · Levine (2018)
                    </p>
                    <p className="text-[12px] text-muted">
                      {health.state === "online"
                        ? `9 biomarkers · Live API (${health.latencyMs ?? 0}ms)`
                        : "9 validated biomarkers · Transparent math"}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* System Architecture Band */}
        <section className="rounded-[28px] border border-hairline bg-surface p-6 shadow-soft sm:p-9">
          <div className="mb-7 flex flex-wrap items-center justify-between gap-4 border-b border-hairline/70 pb-5">
            <div>
              <p className="eyebrow-label">
                <span className="h-1.5 w-1.5 rounded-full bg-accent" aria-hidden="true" />
                Live Architecture · All 8 Modules Ready
              </p>
              <h2 className="mt-2 text-2xl font-medium tracking-tight text-ink">
                Built clean, verifiable, and private.
              </h2>
            </div>
            <BackendStatusBadge health={health} />
          </div>

          <div className="grid gap-5 md:grid-cols-3">
            <div className="rounded-2xl bg-surface-subtle p-5 border border-hairline/60">
              <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted">
                Interface
              </p>
              <p className="mt-2 text-[17px] font-semibold text-ink">React + TypeScript</p>
              <p className="mt-1.5 text-sm leading-relaxed text-muted">
                Serene editorial design with strict typing, responsive layouts, and zero
                fabricated patient scores.
              </p>
            </div>
            <div className="rounded-2xl bg-surface-subtle p-5 border border-hairline/60">
              <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted">
                Backend &amp; PDFs
              </p>
              <p className="mt-2 text-[17px] font-semibold text-ink">FastAPI + PyMuPDF</p>
              <p className="mt-1.5 text-sm leading-relaxed text-muted">
                Local SQLite storage, structured PDF parsing, and human-in-the-loop
                confirmation before any math runs.
              </p>
            </div>
            <div className="rounded-2xl bg-surface-subtle p-5 border border-hairline/60">
              <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted">
                Scientific Engine
              </p>
              <p className="mt-2 text-[17px] font-semibold text-ink">agewell_engine</p>
              <p className="mt-1.5 text-sm leading-relaxed text-muted">
                {health.state === "online" && health.data?.scientific_engine_available
                  ? `Verified pure-Python engine (v${health.data.scientific_engine_version}) running documented PhenoAge math.`
                  : "Pure-Python calculation package isolated from HTTP and AI layers."}
              </p>
            </div>
          </div>
        </section>

        {/* Principles Section */}
        <section className="mt-24">
          <div className="mb-10 max-w-2xl">
            <p className="eyebrow-label mb-3">
              <span className="h-1.5 w-1.5 rounded-full bg-mint border border-accent/40" aria-hidden="true" />
              Core Principles
            </p>
            <h2 className="text-3xl font-medium tracking-[-0.025em] text-ink sm:text-[38px] sm:leading-[1.12]">
              Designed for rigor, calm, and clarity.
            </h2>
          </div>
          <div className="grid gap-5 md:grid-cols-3">
            {PRINCIPLES.map((principle) => {
              const Icon = principle.icon;
              return (
                <div
                  key={principle.title}
                  className="card-surface p-7 transition-transform duration-200 hover:-translate-y-0.5"
                >
                  <div className="mb-5 flex h-11 w-11 items-center justify-center rounded-full bg-mint text-[#0B1F1B]">
                    <Icon className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <h3 className="text-[18px] font-semibold tracking-tight text-ink">
                    {principle.title}
                  </h3>
                  <p className="mt-2.5 text-sm leading-relaxed text-muted">
                    {principle.description}
                  </p>
                </div>
              );
            })}
          </div>
        </section>

        {/* 8 Modules Grid */}
        <section className="mt-24">
          <div className="mb-10 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div className="max-w-2xl">
              <p className="eyebrow-label mb-3">
                <span className="h-1.5 w-1.5 rounded-full bg-mint border border-accent/40" aria-hidden="true" />
                Platform Modules
              </p>
              <h2 className="text-3xl font-medium tracking-[-0.025em] text-ink sm:text-[38px] sm:leading-[1.12]">
                Everything in one quiet workspace.
              </h2>
            </div>
            <Link
              to="/overview"
              className="text-sm font-medium text-accent hover:underline"
            >
              Launch workspace →
            </Link>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {APP_NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              return (
                <Link
                  key={item.id}
                  to={item.path}
                  className="group card-surface p-6 transition-all duration-150 hover:border-accent/40 hover:-translate-y-0.5"
                >
                  <div className="flex items-start justify-between gap-2">
                    <span className="flex h-10 w-10 items-center justify-center rounded-full bg-mint-soft text-accent transition-colors group-hover:bg-mint group-hover:text-[#0B1F1B]">
                      <Icon className="h-[18px] w-[18px]" aria-hidden="true" />
                    </span>
                    <Badge variant={item.status === "ready" ? "ok" : "neutral"}>
                      {item.status === "ready" ? (
                        <>
                          <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                          Ready
                        </>
                      ) : (
                        `Phase ${item.phase}`
                      )}
                    </Badge>
                  </div>
                  <h3 className="mt-5 text-[16px] font-semibold text-ink">{item.label}</h3>
                  <p className="mt-1.5 text-[13px] leading-relaxed text-muted">
                    {item.description}
                  </p>
                </Link>
              );
            })}
          </div>
        </section>

        {/* Signature Deep Pine Banner */}
        <section className="mt-24">
          <div className="flex flex-col items-start justify-between gap-8 rounded-[32px] bg-[#0B1F1B] p-8 text-white sm:flex-row sm:items-center sm:p-12 dark:border dark:border-hairline">
            <div className="flex items-start gap-4">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[#B7F4D8] text-[#0B1F1B]">
                <ShieldCheck className="h-6 w-6" aria-hidden="true" />
              </div>
              <div>
                <h3 className="text-2xl font-medium tracking-tight">
                  Your biology stays yours.
                </h3>
                <p className="mt-2 max-w-xl text-sm leading-relaxed text-[#C2D4CE]">
                  AGEWELL stores lab reports locally in SQLite and never sends personal
                  measurements to external AI APIs without your explicit consent.
                </p>
              </div>
            </div>
            <Link to="/privacy" className="shrink-0">
              <button
                type="button"
                className="group inline-flex h-12 items-center gap-3 rounded-full bg-white pl-6 pr-1.5 text-sm font-medium text-[#0B1F1B] transition-all hover:opacity-95 active:scale-[0.98]"
              >
                <span>Review Privacy</span>
                <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[#B7F4D8] text-[#0B1F1B] transition-transform group-hover:scale-105">
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </span>
              </button>
            </Link>
          </div>
        </section>
      </main>

      <footer className="border-t border-hairline/70 py-8">
        <div className="mx-auto flex max-w-[1280px] flex-col items-center justify-between gap-3 px-5 text-xs text-muted sm:flex-row sm:px-8">
          <p>AGEWELL · Educational health intelligence platform (Phases 1–5 Live)</p>
          <p>Not a medical device. Not a substitute for professional medical advice.</p>
        </div>
      </footer>
    </div>
  );
}
