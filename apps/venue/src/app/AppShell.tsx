import type { ReactNode } from "react";
import { Link, useLocation } from "react-router-dom";
import { useSession } from "../lib/session.js";
import { supabase } from "../lib/supabase.js";
import { useAsync } from "../lib/useAsync.js";
import "./shell.css";

// Authenticated app shell (V5/V6/V8/V9/V10). Ported from the repeated sidebar
// markup in the venue-* dashboard prototypes; venue identity + booking links now
// come from the signed-in owner's real data. The Bookings nav routes to the
// live pending request (or nowhere if there isn't one).

// First letters of up to two name words, e.g. "The Vault" -> "TV".
function initials(name: string): string {
  return name.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]?.toUpperCase() ?? "").join("") || "AV";
}

function activeKey(pathname: string): string {
  if (pathname === "/") return "dashboard";
  if (pathname.startsWith("/calendar")) return "calendar";
  if (pathname.startsWith("/requests") || pathname.startsWith("/bookings")) return "bookings";
  if (pathname.startsWith("/onboarding/offerings")) return "offerings";
  if (pathname.startsWith("/onboarding/availability")) return "availability";
  if (pathname.startsWith("/earnings")) return "earnings";
  if (pathname.startsWith("/settings")) return "settings";
  return "";
}

export function AppShell({ children, mainMaxWidth = 1240 }: { children: ReactNode; mainMaxWidth?: number }) {
  const { pathname } = useLocation();
  const { venue } = useSession();
  const active = activeKey(pathname);
  const cls = (key: string) => `nav-item${active === key ? " active" : ""}`;

  // Live pending bookings: drives the Bookings badge + where the nav item lands.
  const pending = useAsync(async () => {
    if (!venue) return [] as { id: string }[];
    const { data } = await supabase.from("bookings").select("id").eq("venue_id", venue.id).eq("status", "pending").order("requested_at", { ascending: false });
    return (data ?? []) as { id: string }[];
  }, [venue?.id]);

  const pendingCount = pending.data?.length ?? 0;
  const firstPendingId = pending.data?.[0]?.id;
  const bookingsTo = firstPendingId ? `/requests/${firstPendingId}` : "/";
  const venueName = venue?.name ?? "Your venue";
  const venueSub = venue?.isFounding ? "Founding venue" : "Venue";

  return (
    <div className="scr-shell">
      <div className="app">
        <aside className="sidebar">
          <div className="wordmark"><span className="name">Aventure</span><span className="tag">For Venues</span></div>

          <nav className="nav">
            <div className="nav-group">
              <Link className={cls("dashboard")} to="/" aria-current={active === "dashboard" ? "page" : undefined}>
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><rect x="3" y="3" width="7" height="7" rx="1.5" /><rect x="14" y="3" width="7" height="7" rx="1.5" /><rect x="3" y="14" width="7" height="7" rx="1.5" /><rect x="14" y="14" width="7" height="7" rx="1.5" /></svg>
                <span className="lbl">Dashboard</span>
              </Link>
              <Link className={cls("calendar")} to="/calendar">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><rect x="3" y="4.5" width="18" height="16" rx="2.5" /><path d="M3 9h18M8 2.5v4M16 2.5v4" /></svg>
                <span className="lbl">Calendar</span>
              </Link>
              <Link className={cls("bookings")} to={bookingsTo}>
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M3 5.5h18M3 12h18M3 18.5h18" /></svg>
                <span className="lbl">Bookings</span>
                {pendingCount > 0 && <span className="count">{pendingCount}</span>}
              </Link>
            </div>

            <div className="nav-group">
              <span className="gl">Venue</span>
              <Link className={cls("offerings")} to="/onboarding/offerings">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M3 7l2-3h14l2 3M3 7v12.5A1.5 1.5 0 004.5 21h15a1.5 1.5 0 001.5-1.5V7M3 7h18M9 11a3 3 0 006 0" /></svg>
                <span className="lbl">Offerings</span>
              </Link>
              <Link className={cls("availability")} to="/onboarding/availability">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><circle cx="12" cy="12" r="9" /><path d="M12 7.5V12l3 2" /></svg>
                <span className="lbl">Availability</span>
              </Link>
              <a className="nav-item" href="#">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><circle cx="12" cy="8" r="3.2" /><path d="M5.5 20a6.5 6.5 0 0113 0" /></svg>
                <span className="lbl">Venue profile</span>
              </a>
            </div>

            <div className="nav-group">
              <span className="gl">Finance</span>
              <Link className={cls("earnings")} to="/earnings">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><rect x="3" y="6" width="18" height="13" rx="2.5" /><path d="M3 10h18M16.5 14.5h1.5" /></svg>
                <span className="lbl">Earnings</span>
              </Link>
            </div>
          </nav>

          <div className="nav-foot">
            <Link className={cls("settings")} to="/settings">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><circle cx="12" cy="12" r="3" /><path d="M12 2.5v3M12 18.5v3M21.5 12h-3M5.5 12h-3M18 6l-2 2M8 16l-2 2M18 18l-2-2M8 8L6 6" /></svg>
              <span className="lbl">Settings</span>
            </Link>
            <div className="venue-chip">
              <span className="ava">{initials(venueName)}</span>
              <span className="vt"><span className="vn">{venueName}</span><br /><span className="vs">{venueSub}</span></span>
            </div>
          </div>
        </aside>

        <main className="main" style={{ maxWidth: mainMaxWidth }}>{children}</main>
      </div>
    </div>
  );
}
