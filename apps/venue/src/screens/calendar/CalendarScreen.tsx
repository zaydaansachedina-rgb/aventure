// Screen V6: Calendar and availability.
// A weekly-hours editor on the left (Cal.com pattern) and a real Mon to Sun week
// grid on the right (SavvyCal pattern, shared with the Dashboard via WeekGrid):
// hour rows from 11:00 to 23:00, a "now" line on today's column, upcoming
// bookings placed in their day/time slot, and shaded hours outside each day's
// open window. A pause toggle stops incoming bookings, and dates can be
// blocked for closures. Edits are local for now (persistence isn't wired yet);
// state is seeded from the loaded data.
import { useEffect, useMemo, useState } from "react";
import { Button, cn } from "@aventure/shared/design";
import { useAsync } from "../../lib/useAsync.js";
import {
  blockDate,
  getAvailability,
  getBlockedDates,
  getUpcomingBookings,
  getVenue,
  setAcceptingBookings,
  setDayOpen,
  unblockDate,
  updateDayHours,
} from "../../data/repo.js";
import { Card } from "../../components/ui.js";
import {
  WeekGrid,
  computeWeek,
  formatWeekRange,
  seedHours,
  venueFractionalHour,
  ymdLabel,
  type DayHours,
} from "../../components/WeekGrid.js";

const DAY_NAMES = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
const DAY_SHORT = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

// Every edit on this screen writes. It used to write none of them: hours,
// blocked dates and the pause toggle were React state with a line of small print
// admitting so, while the settings screen persisted the day toggles for the same
// week. Two screens editing one thing, one of them saving, and nothing on either
// saying which.
//
// Saved per control rather than behind a page-level Save button. A week's hours
// are seven independent facts, and a venue fixing Tuesday should not have to
// re-submit Saturday. Time inputs commit on blur, not on keystroke, or every
// digit typed into an hour field would be a round trip.
type SaveState = "idle" | "saving" | "saved" | "error";

export function CalendarScreen() {
  const availability = useAsync(getAvailability, []);
  const bookings = useAsync(getUpcomingBookings, []);
  const venue = useAsync(getVenue, []);
  const blockedDates = useAsync(getBlockedDates, []);

  const [hours, setHours] = useState<DayHours[] | null>(null);
  const [paused, setPaused] = useState<boolean | null>(null);
  const [blockDraft, setBlockDraft] = useState("");
  const [save, setSave] = useState<SaveState>("idle");
  const [saveError, setSaveError] = useState<string | null>(null);

  const venueId = venue.data?.id ?? null;

  // One wrapper around every write so no call site can forget to report a
  // failure. A silent catch here would put back exactly the problem this screen
  // had: an owner believing their hours are stored when they are not.
  async function persist(work: () => Promise<void>, revert?: () => void) {
    setSave("saving");
    setSaveError(null);
    try {
      await work();
      setSave("saved");
    } catch (e) {
      revert?.();
      setSave("error");
      setSaveError(e instanceof Error ? e.message : "That did not save.");
    }
  }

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

  // The grid's columns and the now-line are placed in the VENUE's zone, not the
  // browser's. Undefined for the frame before the venue row lands; WeekGrid
  // falls back for that frame rather than rendering an empty week.
  const tz = venue.data?.timezone;
  const week = useMemo(() => computeWeek(nowMs, tz), [nowMs, tz]);
  const nowFrac = venueFractionalHour(new Date(nowMs), tz);

  function toggleDay(dayOfWeek: number) {
    if (!venueId || !hours) return;
    const day = hours.find((d) => d.dayOfWeek === dayOfWeek);
    if (!day) return;
    const next = !day.open;

    // Optimistic, with the previous row kept so a failed write can put it back.
    // Leaving a rejected toggle flipped on screen is the same lie in miniature.
    const before = hours;
    setHours(hours.map((d) => (d.dayOfWeek === dayOfWeek ? { ...d, open: next } : d)));

    void persist(
      async () => {
        const id = await setDayOpen(venueId, dayOfWeek, next, {
          opensAt: day.opensAt,
          closesAt: day.closesAt,
        });
        // Opening a day creates a row; the editor needs its id to be able to
        // save a time change straight afterwards without a refetch.
        setHours((prev) =>
          prev
            ? prev.map((d) => (d.dayOfWeek === dayOfWeek ? { ...d, open: next, id } : d))
            : prev,
        );
      },
      () => setHours(before),
    );
  }

  // Typing only. Nothing is written until the field is left, or every keystroke
  // in a time input becomes its own UPDATE.
  function setDayTime(dayOfWeek: number, field: "opensAt" | "closesAt", value: string) {
    setHours((prev) =>
      prev ? prev.map((d) => (d.dayOfWeek === dayOfWeek ? { ...d, [field]: value } : d)) : prev,
    );
  }

  function commitDayTime(dayOfWeek: number) {
    const day = hours?.find((d) => d.dayOfWeek === dayOfWeek);
    if (!day?.id || !day.open) return;

    const saved = availability.data?.find((r) => r.id === day.id);
    if (saved && saved.opensAt === day.opensAt && saved.closesAt === day.closesAt) return;

    void persist(async () => {
      await updateDayHours(day.id!, day.opensAt, day.closesAt);
      await availability.refetch();
    });
  }

  function addBlock() {
    if (!venueId || !blockDraft) return;
    const ymd = blockDraft;
    setBlockDraft("");
    void persist(async () => {
      await blockDate(venueId, ymd);
      await blockedDates.refetch();
    });
  }

  function removeBlock(id: string) {
    void persist(async () => {
      await unblockDate(id);
      await blockedDates.refetch();
    });
  }

  const isPaused = paused ?? false;
  const blocked = blockedDates.data ?? [];
  // The grid shades by date string; the list needs row ids to unblock. Same
  // data, two shapes.
  const blockedYmds = useMemo(() => blocked.map((b) => b.date), [blocked]);

  function togglePause() {
    if (!venueId) return;
    const next = !isPaused;
    const before = isPaused;
    setPaused(next);
    void persist(
      // accepting_bookings is the inverse of "paused": pausing means no longer
      // accepting. Getting this backwards would silently reopen a venue that
      // just closed itself.
      () => setAcceptingBookings(venueId, !next),
      () => setPaused(before),
    );
  }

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
          onClick={togglePause}
          disabled={!venueId}
          aria-pressed={isPaused}
          className={cn(
            "inline-flex h-11 items-center gap-2 rounded-md border px-4 text-sm font-bold text-ink transition-colors",
            isPaused
              ? "border-primary/45 bg-primary/10 hover:bg-primary/15"
              : "border-divider bg-card hover:bg-cream",
          )}
        >
          <span className={cn("h-2.5 w-2.5 rounded-full", isPaused ? "bg-primary" : "bg-success")} />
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

      {/* 440px, not 400px. The weekly-hours rows carry a toggle, a day label and
          two time inputs, and at 400px that came to 361px of content in 360px of
          space -- before the browser reserved room for the native time picker's
          icon. Every child is shrink-0, so it escaped the card rather than
          compressing. The right column is minmax(0,1fr) and absorbs the change. */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[440px_minmax(0,1fr)]">
        {/* ---- Weekly-hours editor + date blocking ---- */}
        <Card className="p-0">
          <div className="border-b border-divider px-5 pt-[18px] pb-[14px]">
            <h2 className="font-display text-lg font-semibold text-ink">Weekly hours</h2>
            <p className="mt-1 text-xs text-muted">Toggle a day to open or close it.</p>
          </div>

          <div className="px-5 py-2">
            {(hours ?? []).map((d) => (
              <div
                key={d.dayOfWeek}
                // flex-wrap is the safety net, not the fix. The widths below fit,
                // but time inputs render differently across browsers and locales
                // (24-hour formats are wider, and a bumped default font size
                // widens everything). If it ever runs out of room again, the
                // times drop to a second line instead of hanging outside the card.
                className="flex flex-wrap items-center gap-x-3 gap-y-2 border-t border-divider py-[11px] first:border-t-0"
              >
                <Toggle
                  checked={d.open}
                  onChange={() => toggleDay(d.dayOfWeek)}
                  label={`${DAY_NAMES[d.dayOfWeek]} open`}
                />
                <span
                  className={cn("w-9 shrink-0 text-sm font-semibold", d.open ? "text-ink" : "text-muted")}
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
                      onBlur={() => commitDayTime(d.dayOfWeek)}
                      className="h-11 w-[124px] shrink-0 rounded-md border border-divider bg-card px-3 text-sm text-ink tabular-nums focus-visible:border-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-secondary/30"
                    />
                    <span className="shrink-0 text-xs text-muted">to</span>
                    <input
                      type="time"
                      aria-label={`${DAY_NAMES[d.dayOfWeek]} closes at`}
                      value={d.closesAt}
                      onChange={(e) => setDayTime(d.dayOfWeek, "closesAt", e.target.value)}
                      onBlur={() => commitDayTime(d.dayOfWeek)}
                      className="h-11 w-[124px] shrink-0 rounded-md border border-divider bg-card px-3 text-sm text-ink tabular-nums focus-visible:border-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-secondary/30"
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
                value={blockDraft}
                onChange={(e) => setBlockDraft(e.target.value)}
                className="h-11 min-w-0 flex-1 rounded-md border border-divider bg-card px-3 text-sm text-ink focus-visible:border-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-secondary/30"
              />
              <Button variant="secondary" onClick={addBlock} disabled={!blockDraft || !venueId}>
                Block
              </Button>
            </div>

            {blockedDates.loading ? (
              <p className="mt-3 text-xs text-muted">Loading blocked dates…</p>
            ) : blocked.length > 0 ? (
              <div className="mt-3 flex flex-wrap gap-2">
                {blocked.map((b) => (
                  <span
                    key={b.id}
                    className="inline-flex items-center gap-1.5 rounded-full border border-divider bg-cream py-1 pl-3 pr-1.5 text-xs text-ink"
                  >
                    {ymdLabel(b.date)}
                    <button
                      type="button"
                      onClick={() => removeBlock(b.id)}
                      aria-label={`Unblock ${ymdLabel(b.date)}`}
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

          {/* This line has said three different things. First "Changes are saved
              locally for now", a developer's note shipped to a venue. Then an
              accurate but useless split telling the owner which half of the
              screen persisted. Now everything here writes, so it reports the
              write instead of apologising for its absence.

              Idle shows nothing. A permanent "changes save automatically" badge
              is indistinguishable from a decoration, and this screen has already
              taught its owner not to trust reassuring text on it. */}
          {save !== "idle" ? (
            <p
              role="status"
              className={cn(
                "border-t border-divider px-5 py-3 text-xs",
                save === "error" ? "font-medium text-error" : "text-muted-dark",
              )}
            >
              {save === "saving"
                ? "Saving…"
                : save === "saved"
                  ? "Saved."
                  : (saveError ?? "That did not save.")}
            </p>
          ) : null}
        </Card>

        {/* ---- Week grid ---- */}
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
                Awaiting you
              </span>
            </div>
          </div>

          <WeekGrid
            days={week.days}
            hours={hours ?? []}
            blocked={blockedYmds}
            bookings={bookings.data ?? []}
            nowFrac={nowFrac}
            tz={tz}
          />
        </Card>
      </div>
    </div>
  );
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
