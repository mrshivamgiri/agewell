import { useEffect, useState } from "react";
import { Menu, X } from "lucide-react";
import { NavLink, Outlet, useLocation } from "react-router-dom";

import { BackendStatusBadge } from "@/components/BackendStatusBadge";
import { BrandMark } from "@/components/BrandMark";
import { ThemeToggle } from "@/components/ThemeToggle";
import { Button } from "@/components/ui/button";
import type { BackendHealthState } from "@/hooks/useBackendHealth";
import type { Theme } from "@/hooks/useTheme";
import { cn } from "@/lib/utils";
import { APP_NAV_ITEMS } from "@/utils/constants";

interface AppLayoutProps {
  theme: Theme;
  onToggleTheme: () => void;
  health: BackendHealthState;
}

export function AppLayout({ theme, onToggleTheme, health }: AppLayoutProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const location = useLocation();

  // Reset scroll cleanly when navigating between pages.
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "auto" });
  }, [location.pathname]);

  const currentNav =
    APP_NAV_ITEMS.find((item) => location.pathname.startsWith(item.path)) ??
    APP_NAV_ITEMS[0];

  return (
    <div className="min-h-screen bg-canvas text-ink">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-full focus:bg-pine focus:px-5 focus:py-2.5 focus:text-sm focus:font-medium focus:text-pine-ink"
      >
        Skip to main content
      </a>

      {/* Desktop Sidebar */}
      <aside
        aria-label="Primary navigation"
        className="fixed inset-y-0 left-0 z-30 hidden w-[264px] flex-col border-r border-hairline bg-surface lg:flex"
      >
        <div className="flex h-[74px] items-center justify-between px-5 border-b border-hairline/70">
          <BrandMark to="/" />
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-5 space-y-1">
          <p className="px-3 pb-2 text-[10px] font-semibold uppercase tracking-[0.16em] text-muted">
            Workspace
          </p>
          {APP_NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.id}
                to={item.path}
                className={({ isActive }) =>
                  cn(
                    "group flex items-center justify-between rounded-full px-3.5 py-2.5 text-[14px] font-medium transition-colors duration-150",
                    isActive
                      ? "bg-mint-soft text-ink"
                      : "text-muted hover:bg-surface-subtle hover:text-ink",
                  )
                }
              >
                {({ isActive }) => (
                  <>
                    <span className="flex items-center gap-3">
                      <span
                        className={cn(
                          "flex h-7 w-7 items-center justify-center rounded-full transition-colors",
                          isActive
                            ? "bg-mint text-[#0B1F1B]"
                            : "bg-transparent text-muted group-hover:text-ink",
                        )}
                      >
                        <Icon className="h-[15px] w-[15px]" aria-hidden="true" />
                      </span>
                      <span>{item.label}</span>
                    </span>
                    {item.status === "planned" && (
                      <span className="text-[10px] font-medium text-muted/80">
                        P{item.phase}
                      </span>
                    )}
                  </>
                )}
              </NavLink>
            );
          })}
        </nav>

        <div className="border-t border-hairline/70 p-4 space-y-3">
          <BackendStatusBadge health={health} compact />
          <p className="text-[11px] leading-relaxed text-muted">
            Educational platform only. Not medical advice or a diagnostic tool.
          </p>
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 z-50 lg:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="Navigation menu"
        >
          <div
            className="absolute inset-0 bg-[#0B1F1B]/35 backdrop-blur-sm"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="absolute inset-y-0 left-0 flex w-72 max-w-[85vw] flex-col bg-surface shadow-soft-lg border-r border-hairline">
            <div className="flex h-[72px] items-center justify-between px-5 border-b border-hairline/70">
              <BrandMark to="/" />
              <Button
                variant="ghost"
                size="icon"
                aria-label="Close navigation menu"
                onClick={() => setMobileMenuOpen(false)}
              >
                <X className="h-5 w-5" />
              </Button>
            </div>
            <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
              {APP_NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                return (
                  <NavLink
                    key={item.id}
                    to={item.path}
                    onClick={() => setMobileMenuOpen(false)}
                    className={({ isActive }) =>
                      cn(
                        "flex items-center justify-between rounded-full px-3.5 py-2.5 text-sm font-medium transition-colors",
                        isActive
                          ? "bg-mint-soft text-ink"
                          : "text-muted hover:bg-surface-subtle hover:text-ink",
                      )
                    }
                  >
                    {({ isActive }) => (
                      <>
                        <span className="flex items-center gap-3">
                          <span
                            className={cn(
                              "flex h-7 w-7 items-center justify-center rounded-full",
                              isActive ? "bg-mint text-[#0B1F1B]" : "text-muted",
                            )}
                          >
                            <Icon className="h-[15px] w-[15px]" aria-hidden="true" />
                          </span>
                          <span>{item.label}</span>
                        </span>
                        {item.status === "planned" && (
                          <span className="text-[10px] font-medium text-muted">
                            Phase {item.phase}
                          </span>
                        )}
                      </>
                    )}
                  </NavLink>
                );
              })}
            </nav>
            <div className="border-t border-hairline/70 p-4">
              <BackendStatusBadge health={health} />
            </div>
          </aside>
        </div>
      )}

      {/* Main Column */}
      <div className="lg:pl-[264px] flex min-h-screen flex-col">
        <header className="sticky top-0 z-20 flex h-[74px] items-center justify-between border-b border-hairline/70 bg-canvas/85 px-4 backdrop-blur-xl sm:px-6 lg:px-10">
          <div className="flex items-center gap-3">
            <Button
              variant="ghost"
              size="icon"
              className="lg:hidden"
              aria-label="Open navigation menu"
              onClick={() => setMobileMenuOpen(true)}
            >
              <Menu className="h-5 w-5" />
            </Button>
            <div className="flex items-center gap-2.5">
              <span className="hidden h-2 w-2 rounded-full bg-mint border border-accent/30 sm:inline-block" aria-hidden="true" />
              <h1 className="text-[16px] font-medium tracking-tight text-ink leading-tight">
                {currentNav.label}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-3">
            <div className="hidden sm:block">
              <BackendStatusBadge health={health} />
            </div>
            <ThemeToggle theme={theme} onToggle={onToggleTheme} />
          </div>
        </header>

        <main
          id="main-content"
          className="flex-1 w-full max-w-6xl mx-auto px-4 py-6 sm:px-6 sm:py-9 lg:px-10 page-enter"
          key={location.pathname}
        >
          <Outlet />
        </main>
      </div>
    </div>
  );
}
