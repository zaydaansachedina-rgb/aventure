// The authenticated venue app shell: a left navigation grouped by domain
// (Navan / established-business feel) with the active venue name at the top.
import type { ReactNode } from "react";
import { NavLink } from "react-router-dom";
import { cn } from "@aventure/shared/design";

const NAV = [
  { to: "/", label: "Dashboard", end: true },
  { to: "/calendar", label: "Calendar" },
  { to: "/earnings", label: "Earnings" },
  { to: "/settings", label: "Settings" },
];

export function AppShell({ venueName, children }: { venueName: string; children: ReactNode }) {
  return (
    <div className="min-h-screen bg-cream text-ink">
      <div className="mx-auto flex max-w-6xl flex-col md:flex-row">
        {/* Left nav */}
        <aside className="shrink-0 border-divider md:min-h-screen md:w-60 md:border-r">
          <div className="px-5 py-6">
            <p className="text-xs font-medium uppercase tracking-wide text-muted">Aventure for venues</p>
            <p className="mt-1 font-display text-xl font-semibold text-ink">{venueName}</p>
          </div>
          <nav className="flex gap-1 overflow-x-auto px-3 pb-3 md:flex-col md:overflow-visible md:pb-0">
            {NAV.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  cn(
                    "whitespace-nowrap rounded-md px-3 py-2 text-sm font-medium transition-colors",
                    isActive ? "bg-primary/15 text-primary-dark" : "text-muted-dark hover:bg-card hover:text-ink",
                  )
                }
              >
                {item.label}
              </NavLink>
            ))}
          </nav>
        </aside>

        {/* Content */}
        <main className="min-w-0 flex-1 px-5 py-6 md:px-8 md:py-8">{children}</main>
      </div>
    </div>
  );
}
