// The authenticated venue app shell: a left navigation grouped by domain
// (Navan / established-business feel), matching the approved design
// reference (design/screens/venue-dashboard) — grouped nav with a Venue and
// a Finance section, Settings + venue-identity chip pinned to the bottom.
import type { ReactNode } from "react";
import { Link, useLocation } from "react-router-dom";
import { cn } from "@aventure/shared/design";
import { useAuth } from "../lib/auth/AuthProvider.js";
import {
  AvailabilityIcon,
  BookingsIcon,
  CalendarIcon,
  DashboardIcon,
  EarningsIcon,
  OfferingsIcon,
  SettingsIcon,
  VenueProfileIcon,
} from "../components/icons.js";

interface NavItem {
  to: string;
  label: string;
  icon: (props: { className?: string }) => ReactNode;
  isActive: (pathname: string, hash: string) => boolean;
  badge?: number;
}

function buildNav(pendingRequestId: string | null): { groups: NavItem[][]; foot: NavItem } {
  const groups: NavItem[][] = [
    [
      { to: "/", label: "Dashboard", icon: DashboardIcon, isActive: (p) => p === "/" },
      { to: "/calendar", label: "Calendar", icon: CalendarIcon, isActive: (p) => p === "/calendar" },
      {
        to: pendingRequestId ? `/requests/${pendingRequestId}` : "/calendar",
        label: "Bookings",
        icon: BookingsIcon,
        isActive: () => false, // /requests/:id renders full-screen, outside this shell
        badge: pendingRequestId ? 1 : undefined,
      },
    ],
    [
      {
        to: "/settings#offerings",
        label: "Offerings",
        icon: OfferingsIcon,
        isActive: (p, h) => p === "/settings" && h === "#offerings",
      },
      {
        // No standalone availability screen — hours live on the calendar.
        to: "/calendar",
        label: "Availability",
        icon: AvailabilityIcon,
        isActive: () => false,
      },
      {
        to: "/settings#venue-basics",
        label: "Venue profile",
        icon: VenueProfileIcon,
        isActive: (p, h) => p === "/settings" && h === "#venue-basics",
      },
    ],
    [
      { to: "/earnings", label: "Earnings", icon: EarningsIcon, isActive: (p) => p === "/earnings" },
    ],
  ];
  const foot: NavItem = {
    to: "/settings",
    label: "Settings",
    icon: SettingsIcon,
    isActive: (p, h) => p === "/settings" && h === "",
  };
  return { groups, foot };
}

function NavLinkItem({ item }: { item: NavItem }) {
  const location = useLocation();
  const active = item.isActive(location.pathname, location.hash);
  const IconComp = item.icon;
  return (
    <Link
      to={item.to}
      className={cn(
        "flex min-h-11 items-center gap-2.5 whitespace-nowrap rounded-[10px] px-2.5 py-2 text-sm font-medium transition-colors",
        active ? "bg-secondary/10 font-bold text-secondary" : "text-muted-dark hover:bg-card hover:text-ink",
      )}
    >
      <IconComp className="h-[18px] w-[18px] shrink-0" />
      <span>{item.label}</span>
      {item.badge ? (
        <span className="ml-auto flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-primary px-1 text-[11px] font-bold text-white">
          {item.badge}
        </span>
      ) : null}
    </Link>
  );
}

export function AppShell({
  venueName,
  isFounding,
  pendingRequestId,
  children,
}: {
  venueName: string;
  isFounding: boolean;
  pendingRequestId: string | null;
  children: ReactNode;
}) {
  const { signOut } = useAuth();
  const { groups, foot } = buildNav(pendingRequestId);
  const initials =
    venueName
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((w) => w.charAt(0).toUpperCase())
      .join("") || "V";

  return (
    <div className="min-h-screen bg-cream text-ink">
      <div className="mx-auto flex max-w-6xl flex-col md:flex-row">
        {/* Left nav */}
        {/* md:h-screen pins this column to the viewport, which is what makes the
            footer sit at the bottom. Without overflow-y-auto it also silently
            CLIPS: the nav is about 620px of content, so on a 13-inch laptop, or
            any browser with a bookmarks bar, the Settings link and the venue chip
            fall off the bottom edge with no way to scroll to them. Sign out is
            the last thing in the column and so the first thing to disappear.

            min-h-full rather than h-full on the inner column: h-full caps it at
            the viewport and hands the overflow nowhere, so the scroll never
            engages. min-h-full still fills a tall viewport (keeping the footer
            pinned) and is allowed to grow past a short one. */}
        <aside className="shrink-0 border-divider md:sticky md:top-0 md:flex md:h-screen md:w-60 md:flex-col md:overflow-y-auto md:border-r">
          {/* 26/22px were arbitrary. Everything vertical in this column is on
              the 24px section step now, so the nav lines up with the card rhythm
              in the content area instead of sitting a couple of pixels off it. */}
          <div className="flex flex-col gap-6 px-4 pt-6 pb-6 md:min-h-full">
            <div className="flex items-baseline gap-2 px-2">
              <p className="font-display text-xl font-bold text-ink">Aventure</p>
              <span className="rounded-full bg-secondary/10 px-1.5 py-0.5 text-[10px] font-medium uppercase tracking-wide text-secondary">
                For venues
              </span>
            </div>

            <nav className="flex flex-1 flex-col gap-6 overflow-x-auto md:overflow-visible">
              {groups.map((group, i) => (
                <div key={i} className="flex flex-col gap-0.5">
                  {i === 1 ? (
                    <p className="px-2.5 pb-1.5 text-[10px] font-medium uppercase tracking-wide text-muted">
                      Venue
                    </p>
                  ) : null}
                  {i === 2 ? (
                    <p className="px-2.5 pb-1.5 text-[10px] font-medium uppercase tracking-wide text-muted">
                      Finance
                    </p>
                  ) : null}
                  {group.map((item) => (
                    <NavLinkItem key={item.label} item={item} />
                  ))}
                </div>
              ))}
            </nav>

            <div className="flex flex-col gap-2.5">
              <NavLinkItem item={foot} />
              <div className="flex items-center gap-2.5 rounded-xl border border-divider bg-card p-2">
                <span className="flex h-[34px] w-[34px] shrink-0 items-center justify-center rounded-full bg-secondary font-display text-sm font-semibold text-white">
                  {initials}
                </span>
                <span className="min-w-0 flex-1 leading-tight">
                  <span className="block truncate text-[13px] font-bold text-ink">{venueName}</span>
                  <span className="block text-[11px] text-muted">
                    {isFounding ? "Founding venue" : "Venue partner"}
                  </span>
                </span>
                {/* No confirm step: signing out of a shared front-desk browser
                    should be one action, and nothing is lost by it. */}
                <button
                  type="button"
                  onClick={() => void signOut()}
                  className="shrink-0 rounded px-1.5 py-1 text-[11px] font-semibold text-muted-dark hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                >
                  Sign out
                </button>
              </div>
            </div>
          </div>
        </aside>

        {/* Content */}
        {/* px-5 (20px) and px-[34px] were both off the scale; 24 and 32 are the
            section and page steps, and 32 now matches Card's own sm:p-8 so a
            card's inner padding and the page gutter agree. */}
        <main className="min-w-0 flex-1 px-6 pt-6 pb-10 md:px-8 md:pt-6 md:pb-14">{children}</main>
      </div>
    </div>
  );
}
