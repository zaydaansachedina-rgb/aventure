// Screen V5 — Dashboard home. The screen a venue owner opens every day:
// a personalized greeting, a KPI strip (Navan pattern), the same week grid
// used on Calendar (paired with a Today $-total panel), and a "New request"
// entry point in the topbar when one is waiting.
import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { Button } from "@aventure/shared/design";
import { useAsync } from "../../lib/useAsync.js";
import { formatDayLong, formatMoney, formatTime, venueLocalHour } from "../../lib/format.js";
import { Card } from "../../components/ui.js";
import {
  getAvailability,
  getDashboardKpis,
  getLiveRequest,
  getTodaysBookings,
  getUpcomingBookings,
  getVenue,
} from "../../data/repo.js";
import {
  WeekGrid,
  computeWeek,
  formatWeekRange,
  seedHours,
  venueFractionalHour,
  venueYmd,
} from "../../components/WeekGrid.js";

function greetingWord(hour: number): string {
  if (hour < 12) return "morning";
  if (hour < 17) return "afternoon";
  return "evening";
}

export function DashboardScreen() {
  const venue = useAsync(getVenue, []);
  const kpis = useAsync(getDashboardKpis, []);
  // "Today" is the venue's today, not the browser's. Held until the venue row
  // supplies its timezone so a venue whose day rolls over at a different hour
  // than this browser does not see yesterday's schedule.
  //
  // The same tz is now handed to every clock on this screen. It is undefined for
  // the frame before the venue row lands, which the formatters absorb via their
  // fallback rather than rendering nothing.
  const tz = venue.data?.timezone;
  const bookings = useAsync(
    () => (tz ? getTodaysBookings(tz) : Promise.resolve([])),
    [tz],
  );
  const weekBookings = useAsync(getUpcomingBookings, []);
  const availability = useAsync(getAvailability, []);
  const request = useAsync(getLiveRequest, []);

  const [nowMs, setNowMs] = useState(() => Date.now());
  useEffect(() => {
    const id = setInterval(() => setNowMs(Date.now()), 60_000);
    return () => clearInterval(id);
  }, []);

  const week = useMemo(() => computeWeek(nowMs, tz), [nowMs, tz]);
  const nowFrac = venueFractionalHour(new Date(nowMs), tz);
  const hours = useMemo(() => seedHours(availability.data ?? []), [availability.data]);

  const today = new Date(nowMs).toISOString();
  // Good morning / afternoon / evening is the venue's hour, not the browser's:
  // an owner checking in from another country is still opening their venue's day.
  const localHour = venueLocalHour(today, tz);
  const firstName = venue.data?.contactName.split(" ")[0] ?? "";

  // Bucketed by the venue's own calendar day, exactly as WeekGrid places them,
  // so the empty state and the grid can never disagree about "this week".
  const weekYmds = useMemo(() => new Set(week.days.map((d) => d.ymd)), [week.days]);
  const weekCount = (weekBookings.data ?? []).filter((b) =>
    weekYmds.has(venueYmd(new Date(b.startsAt), tz)),
  ).length;
  const weekIsEmpty = !weekBookings.loading && !weekBookings.error && weekCount === 0;

  const todayTotalCents = (bookings.data ?? []).reduce((n, b) => n + b.amountCents, 0);
  const todayCount = bookings.data?.length ?? 0;

  return (
    <div className="flex flex-col gap-6">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-3xl font-semibold text-ink">
            {firstName ? `Good ${greetingWord(localHour)}, ${firstName}` : "Today"}
          </h1>
          <p className="mt-1 text-muted-dark">
            {formatDayLong(today, tz)}
            {todayCount > 0 ? ` · ${todayCount} booking${todayCount === 1 ? "" : "s"} on the calendar today` : ""}
          </p>
        </div>
        {request.data ? (
          <Link to={`/requests/${request.data.id}`}>
            <Button size="lg" className="gap-2">
              <span className="flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-ink px-1 text-[11px] font-bold text-primary">
                1
              </span>
              New request
            </Button>
          </Link>
        ) : null}
      </header>

      {/* KPI strip */}
      <section className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Kpi label="Bookings today" value={kpis.data ? String(kpis.data.bookingsToday) : "—"} />
        {/* Groups against the number the owner entered at onboarding, not a
            percentage against a stand-in. The previous version divided seats by
            a hardcoded 60; an owner who knows their own capacity spots that in
            seconds and stops trusting the rest of the strip. When capacity was
            never captured, say so rather than inventing a denominator. */}
        <Kpi
          label="Groups today"
          value={
            kpis.data
              ? kpis.data.groupsCapacity
                ? `${kpis.data.bookingsToday} of ${kpis.data.groupsCapacity}`
                : String(kpis.data.bookingsToday)
              : "—"
          }
          caption={
            kpis.data
              ? kpis.data.groupsCapacity
                ? `${kpis.data.seatsBookedToday} guests booked`
                : "Add your daily capacity in settings"
              : undefined
          }
        />
        {/* Both captions used to describe money changing hands. "Clears on your
            next payout" implies a payout run exists; nothing writes to
            public.payouts and venues.payouts_enabled is false. "Charged to the
            crew" was worse: no-shows are counted, never billed, and an owner
            reading that assumes a no-show already cost the crew something. Say
            what the number is instead of what we intend to do with it. */}
        <Kpi
          label="Revenue pending"
          value={kpis.data ? formatMoney(kpis.data.revenuePendingCents) : "—"}
          caption="Booked, not paid out yet"
        />
        <Kpi
          label="No-shows this week"
          value={kpis.data ? String(kpis.data.noShowsThisWeek) : "—"}
        />
      </section>

      {/* This week + Today */}
      <section className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,1.62fr)_minmax(280px,1fr)]">
        <Card className="p-0">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-divider px-5 pt-[18px] pb-[14px]">
            <div>
              <h2 className="font-display text-lg font-semibold text-ink">This week</h2>
              <p className="mt-1 text-xs text-muted">{formatWeekRange(week.days)}</p>
            </div>
            <div className="flex items-center gap-4 text-xs text-muted">
              <span className="inline-flex items-center gap-1.5">
                <i className="h-2.5 w-2.5 rounded-sm bg-secondary/30" />
                Confirmed
              </span>
              <span className="inline-flex items-center gap-1.5">
                <i className="h-2.5 w-2.5 rounded-sm bg-primary/30" />
                New request
              </span>
            </div>
          </div>
          {weekIsEmpty ? (
            // A new venue's first view of their dashboard used to be ~800px of
            // empty grid. Same voice as the Today card's empty state beside it.
            <div className="flex flex-col items-start gap-3 px-5 py-10">
              <p className="font-display text-base font-semibold text-ink">
                Nothing booked this week yet
              </p>
              <p className="max-w-md text-sm text-muted-dark">
                Confirmed crews and new requests land on this grid the moment they come in.
                Make sure your open hours are right so the matcher can send groups your way.
              </p>
              <Link to="/calendar" className="text-sm font-semibold text-secondary hover:underline">
                Check your hours
              </Link>
            </div>
          ) : (
            <WeekGrid
              days={week.days}
              hours={hours}
              blocked={[]}
              bookings={weekBookings.data ?? []}
              nowFrac={nowFrac}
              tz={tz}
            />
          )}
        </Card>

        <Card className="p-0">
          <div className="border-b border-divider px-5 pt-[18px] pb-[14px]">
            <h2 className="font-display text-lg font-semibold text-ink">Today</h2>
            <p className="mt-1 text-xs text-muted">{formatDayLong(today, tz)}</p>
          </div>

          {todayCount > 0 ? (
            <div className="mx-5 mt-4 flex items-baseline gap-2 rounded-xl border border-divider bg-cream px-3.5 py-3">
              <span className="text-xl font-bold tabular-nums text-ink">{formatMoney(todayTotalCents)}</span>
              <span className="text-xs text-muted">
                booked today across {todayCount} group{todayCount === 1 ? "" : "s"}
              </span>
            </div>
          ) : null}

          {bookings.loading ? (
            <p className="p-5 text-muted-dark">Loading…</p>
          ) : bookings.data && bookings.data.length > 0 ? (
            <ul className="mt-2 flex flex-col">
              {bookings.data.map((b) => (
                <li key={b.id} className="border-t border-divider first:border-t-0">
                  <Link
                    to={b.status === "pending" ? `/requests/${b.id}` : `/bookings/${b.id}`}
                    className="flex items-center gap-3 px-5 py-3.5 transition-colors hover:bg-cream"
                  >
                    <div className="w-14 shrink-0">
                      <p className="text-sm font-bold text-ink">{formatTime(b.startsAt, tz)}</p>
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold text-ink">{b.offeringName}</p>
                      <p className="truncate text-xs text-muted-dark">
                        {b.crewLeaderName} · {b.partySize} guests
                      </p>
                    </div>
                    <div className="flex shrink-0 flex-col items-end gap-1">
                      <p className="text-sm font-bold tabular-nums text-ink">{formatMoney(b.amountCents)}</p>
                      <span
                        className={
                          b.status === "pending"
                            ? "rounded-full bg-primary px-2.5 py-0.5 text-[10px] font-bold text-ink"
                            : "rounded-full bg-success/15 px-2.5 py-0.5 text-[10px] font-bold text-success"
                        }
                      >
                        {b.status === "pending" ? "New request" : "Confirmed"}
                      </span>
                    </div>
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <p className="p-5 text-muted-dark">
              No bookings today yet. They'll appear here the moment a crew is confirmed.
            </p>
          )}

          <div className="border-t border-divider px-5 py-3.5">
            <Link to="/calendar" className="text-sm font-semibold text-secondary hover:underline">
              Manage availability
            </Link>
          </div>
        </Card>
      </section>
    </div>
  );
}

function Kpi({ label, value, caption }: { label: string; value: string; caption?: string }) {
  return (
    <Card>
      <p className="text-sm text-muted-dark">{label}</p>
      <p className="mt-3 font-display text-2xl font-semibold text-ink">{value}</p>
      {caption ? <p className="mt-2 text-xs text-muted">{caption}</p> : null}
    </Card>
  );
}
