// Screen V6: Calendar and availability.
// A weekly-hours editor on the left (Cal.com pattern) and a real Mon to Sun week
// grid on the right (SavvyCal pattern): hour rows from 11:00 to 23:00, a "now"
// line on today's column, upcoming bookings placed in their day/time slot, and
// shaded hours outside each day's open window. A pause toggle stops incoming
// bookings, and dates can be blocked for closures. Edits are local for now
// (persistence isn't wired yet); state is seeded from the loaded data.
import { useEffect, useMemo, useState } from "react";
import { Button, cn } from "@aventure/shared/design";
import { useAsync } from "../../lib/useAsync.js";
import { getAvailability, getUpcomingBookings, getVenue } from "../../data/repo.js";
import type { AvailabilityRange, BookingSummary } from "../../data/repo.js";
import { formatTime } from "../../lib/format.js";
import { Card } from "../../components/ui.js";

const TZ = "America/New_York";
const DAY_NAMES = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
const DAY_SHORT = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

// Visible window of the grid. 11:00 to 23:00, one row per hour.
const CAL_START = 11;
const CAL_END = 23;
const ROW = 48; // px per hour
const TOTAL = (CAL_END - CAL_START) * ROW;

// ---- Time helpers -----------------------------------------------------------

// Venue-local calendar date as "YYYY-MM-DD".
function venueYmd(d: Date): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: TZ,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(d);
}

// Venue-local hour as a float (e.g. 18.5 for 6:30 PM), for grid placement.
function venueFractionalHour(d: Date): number {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: TZ,
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).formatToParts(d);
  const hh = Number(parts.find((p) => p.type === "hour")?.value ?? "0") % 24;
  const mm = Number(parts.find((p) => p.type === "minute")?.value ?? "0");
  return hh + mm / 60;
}

// "11:00" -> 11, "15:30" -> 15.5
function parseHmm(s: string): number {
  const [hh, mm] = s.split(":");
  return Number(hh ?? 0) + Number(mm ?? 0) / 60;
}

function hourLabel(h: number): string {
  const ap = h >= 12 ? "PM" : "AM";
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${h12} ${ap}`;
}

// Label for a blocked-date chip, built from a "YYYY-MM-DD" without TZ drift.
function ymdLabel(ymd: string): string {
  const [y, m, d] = ymd.split("-").map(Number);
  const date = new Date(Date.UTC(y ?? 2026, (m ?? 1) - 1, d ?? 1, 12));
  return new Intl.DateTimeFormat("en-US", {
    timeZone: "UTC",
    weekday: "short",
    month: "short",
    day: "numeric",
  }).format(date);
}

// ---- Local state shapes -----------------------------------------------------

interface DayHours {
  dayOfWeek: number; // 0 = Mon ... 6 = Sun
  open: boolean;
  opensAt: string;
  closesAt: string;
}

function seedHours(ranges: AvailabilityRange[]): DayHours[] {
  return Array.from({ length: 7 }, (_, i) => {
    const r = ranges.find((x) => x.dayOfWeek === i);
    return r
      ? { dayOfWeek: i, open: true, opensAt: r.opensAt, closesAt: r.closesAt }
      : { dayOfWeek: i, open: false, opensAt: "11:00", closesAt: "23:00" };
  });
}

// The seven columns of the current week, in venue-local time.
interface WeekDay {
  index: number; // 0 = Mon ... 6 = Sun
  ymd: string;
  dom: number;
  isToday: boolean;
}

function computeWeek(nowMs: number): { todayYmd: string; days: WeekDay[] } {
  const todayYmd = venueYmd(new Date(nowMs));
  const [ty, tm, td] = todayYmd.split("-").map(Number);
  const anchor = new Date(Date.UTC(ty ?? 2026, (tm ?? 1) - 1, td ?? 1, 12));
  const mon0 = (anchor.getUTCDay() + 6) % 7; // 0 = Mon
  const monday = new Date(anchor);
  monday.setUTCDate(anchor.getUTCDate() - mon0);

  const days = Array.from({ length: 7 }, (_, i): WeekDay => {
    const d = new Date(monday);
    d.setUTCDate(monday.getUTCDate() + i);
    const ymd = `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}-${String(
      d.getUTCDate(),
    ).padStart(2, "0")}`;
    return { index: i, ymd, dom: d.getUTCDate(), isToday: ymd === todayYmd };
  });
  return { todayYmd, days };
}

// ============================================================================

export function CalendarScreen() {
  const availability = useAsync(getAvailability, []);
  const bookings = useAsync(getUpcomingBookings, []);
  const venue = useAsync(getVenue, []);

  // Local-only state, seeded once from the loaded data.
  const [hours, setHours] = useState<DayHours[] | null>(null);
  const [paused, setPaused] = useState<boolean | null>(null);
  const [blocked, setBlocked] = useState<string[]>([]);
  const [blockDate, setBlockDate] = useState("");

  // A "now" timestamp that ticks each minute so the marker stays live.
  const [nowMs, setNowMs] = useState(() => Date.now());

  useEffect(() => {
    if (hours === null && availability.data) setHours(seedHours(availability.data));
  }, [availability.data, hours]);

  useEffect(() => {
    if (paused === null && venue.data) setPaused(!venue.data.acceptingBookings);
  }, [venue.data, paused]);

  useEffect(() => {
    const id = setInterval(() => setNowMs(Date.now()), 60_000);
    return () => clearInterval(id);
  }, []);

  const week = useMemo(() => computeWeek(nowMs), [nowMs]);
  const nowFrac = venueFractionalHour(new Date(nowMs));

  function toggleDay(dayOfWeek: number) {
    setHours((prev) =>
      prev
        ? prev.map((d) => (d.dayOfWeek === dayOfWeek ? { ...d, open: !d.open } : d))
        : prev,
    );
  }

  function setDayTime(dayOfWeek: number, field: "opensAt" | "closesAt", value: string) {
    setHours((prev) =>
      prev ? prev.map((d) => (d.dayOfWeek === dayOfWeek ? { ...d, [field]: value } : d)) : prev,
    );
  }

  function addBlock() {
    if (blockDate && !blocked.includes(blockDate)) {
      setBlocked((prev) => [...prev, blockDate].sort());
    }
    setBlockDate("");
  }

  function removeBlock(ymd: string) {
    setBlocked((prev) => prev.filter((b) => b !== ymd));
  }

  const isPaused = paused ?? false;

  return (
    <div className="flex flex-col gap-6">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-3xl font-semibold text-ink">Calendar</h1>
          <p className="mt-1 text-muted-dark">
            Set your hours, block dates, and see every booking on one surface.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setPaused((p) => !(p ?? false))}
          aria-pressed={isPaused}
          className={cn(
            "inline-flex h-11 items-center gap-2 rounded-md border px-4 text-sm font-bold text-ink transition-colors",
            isPaused
              ? "border-primary/45 bg-primary/10 hover:bg-primary/15"
              : "border-divider bg-card hover:bg-cream",
          )}
        >
          <span
            className={cn("h-2.5 w-2.5 rounded-full", isPaused ? "bg-primary" : "bg-success")}
          />
          {isPaused ? "Paused" : "Accepting bookings"}
        </button>
      </header>

      {isPaused ? (
        <Card className="border-primary/40 bg-primary/5">
          <div className="flex items-start gap-3">
            <span className="mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-primary/20 text-xs font-bold text-primary-dark">
              !
            </span>
            <p className="text-sm text-ink">
              <span className="font-semibold">New bookings paused.</span> Crews cannot book you
              until you switch back on. Bookings already confirmed stay on your calendar.
            </p>
          </div>
        </Card>
      ) : null}

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-[300px_minmax(0,1fr)]">
        {/* ---- Weekly-hours editor + date blocking ---- */}
        <Card className="p-0">
          <div className="border-b border-divider px-5 py-4">
            <h2 className="font-display text-lg font-semibold text-ink">Weekly hours</h2>
            <p className="mt-0.5 text-xs text-muted">Toggle a day to open or close it.</p>
          </div>

          <div className="px-5 py-2">
            {(hours ?? []).map((d) => (
              <div
                key={d.dayOfWeek}
                className="flex items-center gap-3 border-t border-divider py-3 first:border-t-0"
              >
                <Toggle
                  checked={d.open}
                  onChange={() => toggleDay(d.dayOfWeek)}
                  label={`${DAY_NAMES[d.dayOfWeek]} open`}
                />
                <span
                  className={cn(
                    "w-16 shrink-0 text-sm font-semibold",
                    d.open ? "text-ink" : "text-muted",
                  )}
                >
                  {DAY_SHORT[d.dayOfWeek]}
                </span>
                {d.open ? (
                  <div className="ml-auto flex items-center gap-1.5">
                    <input
                      type="time"
                      aria-label={`${DAY_NAMES[d.dayOfWeek]} opens at`}
                      value={d.opensAt}
                      onChange={(e) => setDayTime(d.dayOfWeek, "opensAt", e.target.value)}
                      className="h-9 rounded-md border border-divider bg-card px-2 text-xs text-ink tabular-nums focus-visible:border-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-secondary/30"
                    />
                    <span className="text-xs text-muted">to</span>
                    <input
                      type="time"
                      aria-label={`${DAY_NAMES[d.dayOfWeek]} closes at`}
                      value={d.closesAt}
                      onChange={(e) => setDayTime(d.dayOfWeek, "closesAt", e.target.value)}
                      className="h-9 rounded-md border border-divider bg-card px-2 text-xs text-ink tabular-nums focus-visible:border-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-secondary/30"
                    />
                  </div>
                ) : (
                  <span className="ml-auto text-sm text-muted">Closed</span>
                )}
              </div>
            ))}
          </div>

          <div className="border-t border-divider px-5 py-4">
            <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted">
              Block a date
            </p>
            <div className="flex gap-2">
              <input
                type="date"
                aria-label="Date to block"
                value={blockDate}
                onChange={(e) => setBlockDate(e.target.value)}
                className="h-11 min-w-0 flex-1 rounded-md border border-divider bg-card px-3 text-sm text-ink focus-visible:border-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-secondary/30"
              />
              <Button variant="secondary" onClick={addBlock} disabled={!blockDate}>
                Block
              </Button>
            </div>

            {blocked.length > 0 ? (
              <div className="mt-3 flex flex-wrap gap-2">
                {blocked.map((ymd) => (
                  <span
                    key={ymd}
                    className="inline-flex items-center gap-1.5 rounded-full border border-divider bg-cream py-1 pl-3 pr-1.5 text-xs text-ink"
                  >
                    {ymdLabel(ymd)}
                    <button
                      type="button"
                      onClick={() => removeBlock(ymd)}
                      aria-label={`Unblock ${ymdLabel(ymd)}`}
                      className="flex h-4 w-4 items-center justify-center rounded-full text-muted hover:bg-error/10 hover:text-error"
                    >
                      ×
                    </button>
                  </span>
                ))}
              </div>
            ) : (
              <p className="mt-3 text-xs text-muted">
                No blocked dates. Holidays and private events go here.
              </p>
            )}
          </div>

          <p className="border-t border-divider px-5 py-3 text-xs text-muted">
            Changes are saved locally for now.
          </p>
        </Card>

        {/* ---- Week grid ---- */}
        <Card className="p-0">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-divider px-5 py-4">
            <div>
              <h2 className="font-display text-lg font-semibold text-ink">This week</h2>
              <p className="mt-0.5 text-xs text-muted">{formatWeekRange(week.days)}</p>
            </div>
            <div className="flex items-center gap-4 text-xs text-muted">
              <span className="inline-flex items-center gap-1.5">
                <i className="h-2.5 w-2.5 rounded-sm bg-secondary/30" />
                Confirmed
              </span>
              <span className="inline-flex items-center gap-1.5">
                <i className="h-2.5 w-2.5 rounded-sm bg-primary/30" />
                Awaiting you
              </span>
            </div>
          </div>

          <div className="overflow-x-auto px-3 pb-4 pt-1">
            <div className="min-w-[520px] md:min-w-0">
              {/* Column headers */}
              <div
                className="grid"
                style={{ gridTemplateColumns: "52px repeat(7, minmax(0, 1fr))" }}
              >
                <div />
                {week.days.map((d) => (
                  <div key={d.ymd} className="border-b border-divider pb-2.5 pt-1.5 text-center">
                    <div
                      className={cn(
                        "text-[11px] font-medium uppercase tracking-wide",
                        d.isToday ? "text-secondary" : "text-muted",
                      )}
                    >
                      {DAY_SHORT[d.index]}
                    </div>
                    <div
                      className={cn(
                        "mx-auto mt-1 flex h-6 w-6 items-center justify-center rounded-full text-sm font-semibold tabular-nums",
                        d.isToday ? "bg-secondary text-card" : "text-ink",
                      )}
                    >
                      {d.dom}
                    </div>
                  </div>
                ))}
              </div>

              {/* Grid body */}
              <div
                className="grid"
                style={{ gridTemplateColumns: "52px repeat(7, minmax(0, 1fr))" }}
              >
                {/* Hour gutter */}
                <div className="relative" style={{ height: TOTAL }}>
                  {Array.from({ length: CAL_END - CAL_START + 1 }, (_, i) => CAL_START + i).map(
                    (h) => (
                      <div
                        key={h}
                        className="absolute right-2 -translate-y-1/2 whitespace-nowrap text-[10px] text-muted"
                        style={{ top: (h - CAL_START) * ROW }}
                      >
                        {hourLabel(h)}
                      </div>
                    ),
                  )}
                </div>

                {week.days.map((d) => {
                  const dh =
                    (hours ?? []).find((x) => x.dayOfWeek === d.index) ?? {
                      dayOfWeek: d.index,
                      open: false,
                      opensAt: "11:00",
                      closesAt: "23:00",
                    };
                  const isBlocked = blocked.includes(d.ymd);
                  return (
                    <DayColumn
                      key={d.ymd}
                      day={d}
                      hours={dh}
                      blocked={isBlocked}
                      bookings={bookings.data ?? []}
                      nowFrac={nowFrac}
                    />
                  );
                })}
              </div>
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
}

// ---- Sub-components ---------------------------------------------------------

function formatWeekRange(days: WeekDay[]): string {
  const first = days[0];
  const last = days[days.length - 1];
  if (!first || !last) return "";
  return `${ymdLabel(first.ymd)} to ${ymdLabel(last.ymd)}`;
}

function Toggle({
  checked,
  onChange,
  label,
}: {
  checked: boolean;
  onChange: () => void;
  label: string;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={onChange}
      className={cn(
        "relative h-6 w-10 shrink-0 rounded-full transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-secondary/40",
        checked ? "bg-secondary" : "bg-divider",
      )}
    >
      <span
        className={cn(
          "absolute top-0.5 left-0.5 h-5 w-5 rounded-full bg-card shadow-sm transition-transform",
          checked ? "translate-x-4" : "translate-x-0",
        )}
      />
    </button>
  );
}

function DayColumn({
  day,
  hours,
  blocked,
  bookings,
  nowFrac,
}: {
  day: WeekDay;
  hours: DayHours;
  blocked: boolean;
  bookings: BookingSummary[];
  nowFrac: number;
}) {
  const closed = !hours.open || blocked;
  const openH = parseHmm(hours.opensAt);
  const closeH = parseHmm(hours.closesAt);

  // Shaded hours before opening and after closing, clamped to the window.
  const topShade = Math.max(0, Math.min(openH, CAL_END) - CAL_START) * ROW;
  const botStart = Math.max(CAL_START, Math.min(closeH, CAL_END));
  const botShade = Math.max(0, CAL_END - botStart) * ROW;

  const dayBookings = closed
    ? []
    : bookings.filter((b) => venueYmd(new Date(b.startsAt)) === day.ymd);

  return (
    <div
      className={cn(
        "relative border-l border-divider last:border-r",
        day.isToday && !closed && "bg-secondary/[0.04]",
        closed && "bg-muted/[0.06]",
      )}
      style={{
        height: TOTAL,
        backgroundImage: closed
          ? undefined
          : "repeating-linear-gradient(to bottom, #ECE4D8 0 1px, transparent 1px 48px)",
      }}
    >
      {closed ? (
        <span className="absolute left-1/2 top-2.5 -translate-x-1/2 text-[10px] tracking-wide text-muted">
          {blocked ? "Blocked" : "Closed"}
        </span>
      ) : (
        <>
          {topShade > 0 ? (
            <div className="absolute inset-x-0 top-0 bg-muted/[0.06]" style={{ height: topShade }} />
          ) : null}
          {botShade > 0 ? (
            <div
              className="absolute inset-x-0 bg-muted/[0.06]"
              style={{ top: TOTAL - botShade, height: botShade }}
            />
          ) : null}

          {dayBookings.map((b) => (
            <BookingBlock key={b.id} booking={b} />
          ))}

          {day.isToday && nowFrac >= CAL_START && nowFrac <= CAL_END ? (
            <div
              className="absolute inset-x-0 z-10 border-t-2 border-primary"
              style={{ top: (nowFrac - CAL_START) * ROW }}
            >
              <span className="absolute -left-1 -top-[5px] h-2 w-2 rounded-full bg-primary" />
            </div>
          ) : null}
        </>
      )}
    </div>
  );
}

function BookingBlock({ booking }: { booking: BookingSummary }) {
  const startFrac = venueFractionalHour(new Date(booking.startsAt));
  const endFrac = booking.endsAt
    ? venueFractionalHour(new Date(booking.endsAt))
    : startFrac + 1;

  const top = (Math.max(CAL_START, startFrac) - CAL_START) * ROW;
  const rawHeight = (Math.min(CAL_END, endFrac) - Math.max(CAL_START, startFrac)) * ROW;
  const height = Math.max(22, rawHeight - 3);

  const isPending = booking.status === "pending";
  const name = booking.offeringName.replace(/^The /, "");

  return (
    <div
      className={cn(
        "absolute left-1 right-1 overflow-hidden rounded-lg border-l-[3px] px-1.5 py-1",
        isPending ? "border-primary bg-primary/[0.14]" : "border-secondary bg-secondary/[0.12]",
      )}
      style={{ top, height }}
      title={`${formatTime(booking.startsAt)} · ${booking.offeringName} · ${booking.partySize} guests`}
    >
      <div className="flex items-center gap-1 text-[11px] font-bold leading-tight text-ink">
        <span>{formatTime(booking.startsAt)}</span>
        {isPending ? (
          <span className="ml-auto rounded-full border border-primary/50 px-1 text-[8px] font-bold uppercase tracking-wide text-primary-dark">
            New
          </span>
        ) : null}
      </div>
      <div className="mt-0.5 truncate text-[10px] leading-tight text-ink">
        {name} · {booking.partySize}
      </div>
    </div>
  );
}
