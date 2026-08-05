// Screen V8 — Booking detail. The full picture for one confirmed booking:
// arrival, group size, crew roster, confirmation reference, crew leader, notes,
// the offering and time, plus the mark-arrived / mark-done completion actions.
// No backend here: the actions move a local status forward and are lost on
// reload, which the screen now says out loud. The schema intends mark-done to
// release that booking's payout, but nothing writes to public.payouts yet, so
// no copy on this screen may describe money as having moved.
import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import { Button } from "@aventure/shared/design";
import type { BookingStatus, NoteType } from "@aventure/shared";
import { useAsync } from "../../lib/useAsync.js";
import { formatDayLong, formatMoney, formatTime } from "../../lib/format.js";
import { Avatar, Card, SectionHeading, StatusPill } from "../../components/ui.js";
import { getBooking, getVenue } from "../../data/repo.js";
import type { BookingNoteView, RosterMemberView } from "../../data/repo.js";

const NOTE_LABEL: Record<NoteType, string> = {
  accessibility: "Accessibility",
  dietary: "Dietary",
  occasion: "Occasion",
  other: "Note",
};

export function BookingDetailScreen() {
  const { id } = useParams();
  const booking = useAsync(() => getBooking(id!), [id]);

  // Every time on this screen is a wall-clock time at the venue: doors, arrival,
  // the moment the owner taps "crew arrived". bookings rows carry instants, not
  // zones, so the zone has to come from the venue row. Loaded here rather than
  // drilled down from the shell, which is how DashboardScreen and CalendarScreen
  // already get it. Undefined for one frame; the formatters fall back.
  const venue = useAsync(getVenue, []);
  const tz = venue.data?.timezone;

  // The completion flow is local-only: it swaps the action buttons and shows a
  // confirmation. `override` wins over the loaded status once the owner acts.
  const [override, setOverride] = useState<BookingStatus | null>(null);
  const [arrivedAt, setArrivedAt] = useState<string | null>(null);

  const backLink = (
    <Link
      to="/"
      className="mb-4 inline-flex items-center gap-2 text-sm font-medium text-muted-dark transition-colors hover:text-ink"
    >
      <span aria-hidden="true">&larr;</span> Back to dashboard
    </Link>
  );

  if (booking.loading) {
    return (
      <div className="flex flex-col">
        {backLink}
        <p className="text-muted-dark">Loading booking…</p>
      </div>
    );
  }

  if (!booking.data) {
    return (
      <div className="flex flex-col">
        {backLink}
        <Card className="text-center">
          <h1 className="font-display text-2xl font-semibold text-ink">
            That booking isn't here
          </h1>
          <p className="mx-auto mt-2 max-w-sm text-muted-dark">
            This booking may have been cancelled, or the link is out of date.
            Head back to the dashboard to find today's crews.
          </p>
          <div className="mt-5 flex justify-center">
            <Link to="/">
              <Button>Back to dashboard</Button>
            </Link>
          </div>
        </Card>
      </div>
    );
  }

  const b = booking.data;
  const status = override ?? b.status;
  const isArrived = status === "arrived";
  const isCompleted = status === "completed";

  function markArrived() {
    setArrivedAt(formatTime(new Date().toISOString(), tz));
    setOverride("arrived");
  }

  function markDone() {
    setOverride("completed");
  }

  return (
    <div className="flex flex-col gap-6">
      <div>
        {backLink}
        <header className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <div className="flex flex-wrap items-center gap-3">
              <h1 className="font-display text-3xl font-semibold text-ink">
                {b.offeringName}
              </h1>
              <StatusPill status={status} />
            </div>
            {/* "Crew already paid." used to close this line. It was the same
                false claim the doorbell screen carried, and it survived here
                because that fix was applied to the one screen I was looking at
                instead of to the claim. Nothing charges anyone: there is no
                Stripe integration and every booking in the live database has a
                null payment_intent_id. The payout figure is in the details
                table below, where it is labelled as what the booking is worth
                rather than as money that has moved. */}
            <p className="mt-1 text-muted-dark">
              {formatDayLong(b.startsAt, tz)} at {formatTime(b.startsAt, tz)}, party of{" "}
              {b.partySize}.
            </p>
          </div>
          {b.confirmationReference ? (
            <div className="shrink-0 sm:text-right">
              <p className="text-xs font-semibold uppercase tracking-wide text-muted">
                Confirmation
              </p>
              <p className="mt-1 inline-block rounded-md border border-divider bg-cream px-2.5 py-1 font-semibold tracking-wide text-ink">
                {b.confirmationReference}
              </p>
            </div>
          ) : null}
        </header>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1.5fr_1fr] lg:items-start">
        {/* Details + notes */}
        <div className="flex flex-col gap-6">
          <section>
            <SectionHeading>Booking details</SectionHeading>
            <Card className="p-0">
              <dl className="divide-y divide-divider">
                <DetailRow
                  label="Arrival time"
                  value={
                    b.arrivalAt
                      ? formatTime(b.arrivalAt, tz)
                      : "No early arrival flagged"
                  }
                  hint={
                    b.arrivalAt
                      ? `Doors at ${formatTime(b.startsAt, tz)}`
                      : undefined
                  }
                />
                <DetailRow label="Group size" value={`${b.partySize} guests`} />
                <DetailRow label="Crew leader" value={b.crewLeaderName} />
                {/* The commission half of this is true and schema-backed:
                    venues.commission_rate defaults to 0 and bookings.commission_cents
                    with it, which is what "founding venue" buys. What is not yet
                    true is that the money arrives, so this says what the booking
                    is worth and points at the one screen that owns the answer. */}
                <DetailRow
                  label="Payout amount"
                  value={formatMoney(b.payoutAmountCents)}
                  hint="What this booking is worth to you. Founding venue, so no commission is taken. Payouts open when you connect your bank."
                />
              </dl>
            </Card>
          </section>

          <section>
            <SectionHeading>Notes from the crew</SectionHeading>
            <Card>
              {b.notes.length > 0 ? (
                <ul className="flex flex-col gap-3">
                  {b.notes.map((note, i) => (
                    <NoteItem key={i} note={note} />
                  ))}
                </ul>
              ) : (
                <p className="text-muted-dark">
                  No special notes. Nothing extra to prep for this crew.
                </p>
              )}
            </Card>
          </section>
        </div>

        {/* Roster + completion actions */}
        <div className="flex flex-col gap-6">
          <section>
            <SectionHeading>
              Crew roster
            </SectionHeading>
            <Card>
              {b.roster.length > 0 ? (
                <ul className="flex flex-col gap-2">
                  {b.roster.map((member, i) => (
                    <RosterRow key={i} member={member} />
                  ))}
                </ul>
              ) : (
                <p className="text-muted-dark">
                  The full roster lands closer to arrival day.
                </p>
              )}
            </Card>
          </section>

          <section>
            <SectionHeading>Arrival and completion</SectionHeading>
            <Card>
              {/* Three things were claimed here that do not happen: that the
                  payout "has been released", that it is "on its way to your
                  account", and that marking done is what releases it. Nothing
                  writes to public.payouts, venues.payouts_enabled is false, and
                  these buttons only move React state -- a reload puts the
                  booking back to where it started.

                  Green plus "released" is the strongest possible signal that
                  money moved, shown at the exact moment an owner has finished
                  the work and is deciding whether to trust us with the next
                  one. Success green is now reserved for the arrival, which
                  really did happen, and the note below says plainly that these
                  taps are not saved yet. */}
              {isCompleted ? (
                <div className="flex flex-col gap-2">
                  <p className="font-display text-lg font-semibold text-ink">
                    Session complete
                  </p>
                  <p className="text-sm text-muted-dark">
                    Marked done{arrivedAt ? `, crew arrived ${arrivedAt}` : ""}.
                    This booking is worth {formatMoney(b.payoutAmountCents)} to
                    you.
                  </p>
                </div>
              ) : isArrived ? (
                <div className="flex flex-col gap-3">
                  <div className="rounded-md border border-success/30 bg-success/10 px-3 py-2 text-sm text-ink">
                    <span className="font-semibold text-success">
                      Crew arrived{arrivedAt ? ` at ${arrivedAt}` : ""}.
                    </span>{" "}
                    Mark the session done when it wraps.
                  </div>
                  <Button onClick={markDone} className="w-full">
                    Mark session done
                  </Button>
                </div>
              ) : (
                <div className="flex flex-col gap-3">
                  <p className="text-sm text-muted-dark">
                    Tap when this crew checks in, then mark the session done
                    when it wraps.
                  </p>
                  <Button onClick={markArrived} className="w-full">
                    Mark crew arrived
                  </Button>
                  <Button
                    variant="secondary"
                    disabled
                    className="w-full"
                  >
                    Mark session done
                  </Button>
                </div>
              )}

              <p className="mt-3 border-t border-divider pt-3 text-xs text-muted-dark">
                Arrival and completion are not saved yet, so they reset if you
                reload. Payouts open once bank connection is live.
              </p>
            </Card>
          </section>
        </div>
      </div>
    </div>
  );
}

function DetailRow({
  label,
  value,
  hint,
}: {
  label: string;
  value: string;
  hint?: string;
}) {
  return (
    <div className="flex flex-col gap-1 px-5 py-4 sm:flex-row sm:items-baseline sm:gap-4">
      <dt className="w-40 shrink-0 text-sm text-muted-dark">{label}</dt>
      <dd className="font-semibold text-ink">
        {value}
        {hint ? (
          <span className="mt-1 block text-sm font-normal text-muted-dark">
            {hint}
          </span>
        ) : null}
      </dd>
    </div>
  );
}

function NoteItem({ note }: { note: BookingNoteView }) {
  return (
    <li className="flex items-start gap-3">
      <span className="mt-0.5 shrink-0 rounded-full bg-secondary/12 px-2.5 py-0.5 text-xs font-semibold text-secondary">
        {NOTE_LABEL[note.type]}
      </span>
      <span className="text-sm text-ink">{note.body}</span>
    </li>
  );
}

function RosterRow({ member }: { member: RosterMemberView }) {
  return (
    <li
      className={
        member.isLeader
          ? "flex items-center gap-3 rounded-lg border border-secondary/30 bg-secondary/[0.07] px-3 py-2.5"
          : "flex items-center gap-3 rounded-lg border border-divider bg-cream px-3 py-2.5"
      }
    >
      <Avatar name={member.displayName} color={member.avatarColor} />
      <div className="min-w-0 flex-1">
        <p className="truncate font-medium text-ink">{member.displayName}</p>
        <p className="text-xs text-muted-dark">
          {member.isLeader ? "Crew leader" : "Crew member"}
        </p>
      </div>
      {member.isLeader ? (
        <span className="shrink-0 rounded-full bg-secondary/12 px-2.5 py-0.5 text-xs font-semibold uppercase tracking-wide text-secondary">
          Leader
        </span>
      ) : null}
    </li>
  );
}
