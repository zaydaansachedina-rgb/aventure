// Screen V5 — Dashboard home. The screen a venue owner opens every day:
// a live doorbell banner (if a request is waiting), a KPI strip (Navan pattern),
// and today's confirmed bookings.
import { Link } from "react-router-dom";
import { Button } from "@aventure/shared/design";
import { useAsync } from "../../lib/useAsync.js";
import { formatDayLong, formatMoney, formatTime } from "../../lib/format.js";
import { Avatar, Card, SectionHeading, StatusPill } from "../../components/ui.js";
import {
  getDashboardKpis,
  getLiveRequest,
  getTodaysBookings,
} from "../../data/repo.js";

export function DashboardScreen() {
  const kpis = useAsync(getDashboardKpis, []);
  const bookings = useAsync(getTodaysBookings, []);
  const request = useAsync(getLiveRequest, []);

  const today = new Date().toISOString();

  return (
    <div className="flex flex-col gap-6">
      <header>
        <h1 className="font-display text-3xl font-semibold text-ink">Today</h1>
        <p className="mt-1 text-muted-dark">{formatDayLong(today)}</p>
      </header>

      {/* Live doorbell */}
      {request.data ? (
        <Card className="border-primary/40 bg-primary/5">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-primary-dark">
                New booking request
              </p>
              <p className="mt-1 font-display text-lg font-semibold text-ink">
                {request.data.partySize} guests · {request.data.offeringName} ·{" "}
                {formatTime(request.data.startsAt)}
              </p>
              <p className="text-sm text-muted-dark">
                {request.data.crewLeaderName} · {formatMoney(request.data.payoutAmountCents)} payout · already paid
              </p>
            </div>
            <Link to={`/requests/${request.data.id}`}>
              <Button size="lg" className="w-full sm:w-auto">
                Review request
              </Button>
            </Link>
          </div>
        </Card>
      ) : null}

      {/* KPI strip */}
      <section className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Kpi label="Bookings today" value={kpis.data ? String(kpis.data.bookingsToday) : "—"} />
        <Kpi label="Occupancy" value={kpis.data ? `${kpis.data.occupancyPct}%` : "—"} />
        <Kpi
          label="Revenue pending"
          value={kpis.data ? formatMoney(kpis.data.revenuePendingCents) : "—"}
        />
        <Kpi label="No-shows this week" value={kpis.data ? String(kpis.data.noShowsThisWeek) : "—"} />
      </section>

      {/* Today's bookings */}
      <section>
        <SectionHeading action={<Link to="/calendar" className="text-sm font-medium text-secondary hover:underline">View calendar</Link>}>
          Today's bookings
        </SectionHeading>
        <Card className="p-0">
          {bookings.loading ? (
            <p className="p-5 text-muted-dark">Loading…</p>
          ) : bookings.data && bookings.data.length > 0 ? (
            <ul className="divide-y divide-divider">
              {bookings.data.map((b) => (
                <li key={b.id}>
                  <Link
                    to={`/bookings/${b.id}`}
                    className="flex items-center gap-4 p-4 transition-colors hover:bg-cream"
                  >
                    <div className="w-20 shrink-0">
                      <p className="font-semibold text-ink">{formatTime(b.startsAt)}</p>
                      <p className="text-xs text-muted">{b.endsAt ? formatTime(b.endsAt) : ""}</p>
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-medium text-ink">{b.offeringName}</p>
                      <p className="truncate text-sm text-muted-dark">
                        {b.partySize} guests · {b.crewLeaderName}
                      </p>
                    </div>
                    <div className="flex items-center gap-3">
                      <Avatar name={b.crewLeaderName} color="#2D6A4F" />
                      <StatusPill status={b.status} />
                    </div>
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <p className="p-5 text-muted-dark">No bookings today yet. They'll appear here the moment a crew is confirmed.</p>
          )}
        </Card>
      </section>
    </div>
  );
}

function Kpi({ label, value }: { label: string; value: string }) {
  return (
    <Card>
      <p className="text-sm text-muted-dark">{label}</p>
      <p className="mt-1 font-display text-2xl font-semibold text-ink">{value}</p>
    </Card>
  );
}
