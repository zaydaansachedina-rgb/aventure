// Shared "This week" grid (SavvyCal pattern): a Mon-Sun calendar with hour
// rows, a live now-marker, placed bookings, and closed/blocked-day shading.
// Used by both the Calendar screen (paired with the weekly-hours editor) and
// the Dashboard (read-only, paired with the Today panel) so the two surfaces
// can't visually drift apart the way the Dashboard did before this rebuild.
import { cn } from "@aventure/shared/design";
import type { BookingSummary } from "../data/repo.js";
import { VENUE_TZ, formatTime } from "../lib/format.js";

const DAY_SHORT = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

// Visible window of the grid: 11:00 to 23:00, one row per hour.
export const CAL_START = 11;
export const CAL_END = 23;
export const ROW = 48; // px per hour
export const TOTAL = (CAL_END - CAL_START) * ROW;

// ---- Time helpers -----------------------------------------------------------
//
// Every one of these takes the venue's IANA zone. This grid decides which COLUMN
// a booking lands in and how far down the column it sits, so a wrong zone here
// is not a mislabelled clock, it is a 7pm booking drawn on the wrong evening.
// `tz` defaults to format.ts's fallback for the frame before the venue row
// resolves; see the comment on VENUE_TZ.

// Venue-local calendar date as "YYYY-MM-DD".
export function venueYmd(d: Date, tz: string = VENUE_TZ): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: tz,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(d);
}

// Venue-local hour as a float (e.g. 18.5 for 6:30 PM), for grid placement.
export function venueFractionalHour(d: Date, tz: string = VENUE_TZ): number {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: tz,
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).formatToParts(d);
  const hh = Number(parts.find((p) => p.type === "hour")?.value ?? "0") % 24;
  const mm = Number(parts.find((p) => p.type === "minute")?.value ?? "0");
  return hh + mm / 60;
}

// "11:00" -> 11, "15:30" -> 15.5
export function parseHmm(s: string): number {
  const [hh, mm] = s.split(":");
  return Number(hh ?? 0) + Number(mm ?? 0) / 60;
}

export function hourLabel(h: number): string {
  const ap = h >= 12 ? "PM" : "AM";
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${h12} ${ap}`;
}

// Label for a date, built from a "YYYY-MM-DD" without TZ drift.
export function ymdLabel(ymd: string): string {
  const [y, m, d] = ymd.split("-").map(Number);
  const date = new Date(Date.UTC(y ?? 2026, (m ?? 1) - 1, d ?? 1, 12));
  return new Intl.DateTimeFormat("en-US", {
    timeZone: "UTC",
    weekday: "short",
    month: "short",
    day: "numeric",
  }).format(date);
}

export interface WeekDay {
  index: number; // 0 = Mon ... 6 = Sun
  ymd: string;
  dom: number;
  isToday: boolean;
}

export function computeWeek(nowMs: number, tz: string = VENUE_TZ): { todayYmd: string; days: WeekDay[] } {
  const todayYmd = venueYmd(new Date(nowMs), tz);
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

export function formatWeekRange(days: WeekDay[]): string {
  const first = days[0];
  const last = days[days.length - 1];
  if (!first || !last) return "";
  return `${ymdLabel(first.ymd)} to ${ymdLabel(last.ymd)}`;
}

// ---- Grid ---------------------------------------------------------------

export interface DayHours {
  dayOfWeek: number; // 0 = Mon ... 6 = Sun
  open: boolean;
  opensAt: string;
  closesAt: string;
  /**
   * The availability_hours row behind this day, or null when the day is closed
   * and no row exists. Carried so the calendar can write a time change back to
   * a specific row: the table allows several rows per day (split shifts), and a
   * write keyed on (venue, day) would flatten them all into one.
   */
  id: string | null;
}

// Builds all 7 days (closed for any day missing from the source ranges) —
// shared by the Calendar editor and the Dashboard's read-only embed so a
// venue's hours render identically on both surfaces.
export function seedHours(
  ranges: { id?: string; dayOfWeek: number; opensAt: string; closesAt: string }[],
): DayHours[] {
  return Array.from({ length: 7 }, (_, i) => {
    const r = ranges.find((x) => x.dayOfWeek === i);
    return r
      ? {
          dayOfWeek: i,
          open: true,
          opensAt: r.opensAt,
          closesAt: r.closesAt,
          id: r.id ?? null,
        }
      : { dayOfWeek: i, open: false, opensAt: "11:00", closesAt: "23:00", id: null };
  });
}

export function WeekGrid({
  days,
  hours,
  blocked,
  bookings,
  nowFrac,
  tz,
}: {
  days: WeekDay[];
  hours: DayHours[];
  blocked: string[];
  bookings: BookingSummary[];
  nowFrac: number;
  /** venues.timezone. Undefined only while the venue row is still loading. */
  tz?: string;
}) {
  return (
    <div className="overflow-x-auto px-3 pb-4 pt-1">
      <div className="min-w-[520px] md:min-w-0">
        {/* Column headers */}
        <div className="grid" style={{ gridTemplateColumns: "52px repeat(7, minmax(0, 1fr))" }}>
          <div />
          {days.map((d) => (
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
        <div className="grid" style={{ gridTemplateColumns: "52px repeat(7, minmax(0, 1fr))" }}>
          {/* Hour gutter */}
          <div className="relative" style={{ height: TOTAL }}>
            {Array.from({ length: CAL_END - CAL_START + 1 }, (_, i) => CAL_START + i).map((h) => (
              <div
                key={h}
                className="absolute right-2 -translate-y-1/2 whitespace-nowrap text-[10px] text-muted"
                style={{ top: (h - CAL_START) * ROW }}
              >
                {hourLabel(h)}
              </div>
            ))}
          </div>

          {days.map((d) => {
            const dh = hours.find((x) => x.dayOfWeek === d.index) ?? {
              dayOfWeek: d.index,
              open: false,
              opensAt: "11:00",
              closesAt: "23:00",
              // No row exists for a day with no hours, which is what closed
              // means in this schema.
              id: null,
            };
            const isBlocked = blocked.includes(d.ymd);
            return (
              <DayColumn
                key={d.ymd}
                day={d}
                hours={dh}
                blocked={isBlocked}
                bookings={bookings}
                nowFrac={nowFrac}
                tz={tz}
              />
            );
          })}
        </div>
      </div>
    </div>
  );
}

function DayColumn({
  day,
  hours,
  blocked,
  bookings,
  nowFrac,
  tz,
}: {
  day: WeekDay;
  hours: DayHours;
  blocked: boolean;
  bookings: BookingSummary[];
  nowFrac: number;
  tz?: string;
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
    : bookings.filter((b) => venueYmd(new Date(b.startsAt), tz) === day.ymd);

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
            <BookingBlock key={b.id} booking={b} tz={tz} />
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

function BookingBlock({ booking, tz }: { booking: BookingSummary; tz?: string }) {
  const startFrac = venueFractionalHour(new Date(booking.startsAt), tz);
  const endFrac = booking.endsAt ? venueFractionalHour(new Date(booking.endsAt), tz) : startFrac + 1;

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
      title={`${formatTime(booking.startsAt, tz)} · ${booking.offeringName} · ${booking.partySize} guests`}
    >
      <div className="flex items-center gap-1 text-[11px] font-bold leading-tight text-ink">
        <span>{formatTime(booking.startsAt, tz)}</span>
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
