// Screen V7 — Booking request (the doorbell). The heart of the product.
// Opens full-screen from an SMS link (routed outside the app shell, no left nav).
// Calm, focused, big touch targets. Accept or Decline a crew that was just matched.
import { useEffect, useMemo, useState } from "react";
import type { ReactNode } from "react";
import { useParams, useSearchParams, Link } from "react-router-dom";
import { Button, cn } from "@aventure/shared/design";
import { useAsync } from "../../lib/useAsync.js";
import { getRequestByToken, respondToBooking } from "../../data/doorbell.js";
import type { DoorbellRequest } from "../../data/doorbell.js";
import type { BookingNoteView } from "../../data/repo.js";
import {
  formatCountdown,
  formatDayLong,
  formatMoney,
  formatTime,
} from "../../lib/format.js";

type Resolution = "pending" | "accepted" | "declined" | "expired";

// Note tags, by type. Each note is clearly labelled so the venue can scan it.
const NOTE_META: Record<
  BookingNoteView["type"],
  { label: string; pill: string }
> = {
  accessibility: { label: "Accessibility", pill: "bg-secondary/12 text-secondary" },
  dietary: { label: "Dietary", pill: "bg-success/12 text-success" },
  occasion: { label: "Occasion", pill: "bg-primary/12 text-primary-dark" },
  other: { label: "Note", pill: "bg-muted/15 text-muted-dark" },
};

export function BookingRequestScreen() {
  // The id in the path and the token in the query are BOTH required, and both
  // are checked server-side. The previous version called useParams() and threw
  // the result away, so with two pending bookings the SMS link for one rendered
  // the other, and a venue could accept the wrong crew.
  const { id } = useParams<{ id: string }>();
  const [search] = useSearchParams();
  const token = search.get("t") ?? "";

  const request = useAsync(
    () => (id && token ? getRequestByToken(id, token) : Promise.resolve(null)),
    [id, token],
  );

  const [resolution, setResolution] = useState<Resolution>("pending");
  const [confirmation, setConfirmation] = useState<string | null>(null);
  const [responding, setResponding] = useState(false);
  const [responseError, setResponseError] = useState<string | null>(null);

  // Every decision about whether this response is valid belongs to the server.
  // The countdown on this screen runs on the browser's clock, and a phone even
  // a few minutes slow would otherwise let a venue accept a booking the expiry
  // sweeper has already routed to a backup venue: two venues, one crew.
  async function respond(action: "accept" | "decline") {
    if (!id || !token || responding) return;
    setResponding(true);
    setResponseError(null);

    const { outcome, confirmationReference } = await respondToBooking(id, token, action);
    setResponding(false);

    switch (outcome) {
      case "accepted":
        setConfirmation(confirmationReference);
        setResolution("accepted");
        return;
      case "declined":
        setResolution("declined");
        return;
      case "already_answered":
        // Someone else on the same front-desk phone got there first. Show the
        // real result rather than an error: the booking is settled either way.
        setConfirmation(confirmationReference);
        setResolution(confirmationReference ? "accepted" : "declined");
        return;
      case "expired":
        setResolution("expired");
        return;
      case "not_found":
        setResolution("expired");
        return;
      default:
        setResponseError("That did not go through. Check your signal and try again.");
    }
  }

  return (
    <div className="min-h-screen bg-cream text-ink">
      <header className="flex items-center justify-between gap-3 border-b border-divider px-6 py-4">
        <div className="flex items-baseline gap-2">
          <span className="font-display text-xl font-bold text-ink">Aventure</span>
          <span className="rounded-full bg-secondary/10 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-secondary">
            for venues
          </span>
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-xl flex-col gap-4 px-5 pb-16 pt-9">
        <p className="text-center text-xs font-bold uppercase tracking-[0.09em] text-secondary">
          Booking request
        </p>

        {request.loading ? (
          <Card>
            <p className="py-8 text-center text-muted-dark">Opening the request…</p>
          </Card>
        ) : request.data ? (
          resolution === "accepted" ? (
            <AcceptedState request={request.data} confirmation={confirmation} />
          ) : resolution === "declined" ? (
            <DeclinedState />
          ) : resolution === "expired" ? (
            <ExpiredState />
          ) : (
            <>
              <PendingState
                request={request.data}
                onAccept={() => void respond("accept")}
                onDecline={() => void respond("decline")}
                busy={responding}
              />
              {responseError ? (
                <p role="alert" className="mt-4 text-center text-sm font-medium text-error">
                  {responseError}
                </p>
              ) : null}
            </>
          )
        ) : (
          // Reached when the link is incomplete or the token does not match.
          // It used to say "This request is no longer open", which was a guess
          // stated as fact: the same empty result is produced by a truncated
          // SMS link, and a venue told the request was closed will not try
          // again. Say what is actually known.
          <Card>
            <h1 className="font-display text-2xl font-semibold text-ink">
              We could not open this request
            </h1>
            <p className="mt-2 text-muted-dark">
              {token
                ? "This link may have been cut short, or it may belong to a different venue. Open the full link from your text message, or check your dashboard."
                : "This link is missing part of its address. Open the full link from your text message."}
            </p>
            <div className="mt-6">
              <Link to="/">
                <Button variant="secondary" size="lg" className="w-full">
                  Go to dashboard
                </Button>
              </Link>
            </div>
          </Card>
        )}
      </main>
    </div>
  );
}

function PendingState({
  request,
  onAccept,
  onDecline,
  busy = false,
}: {
  request: DoorbellRequest;
  onAccept: () => void;
  onDecline: () => void;
  busy?: boolean;
}) {
  // Display only. The server re-checks the window on every response, so a
  // wrong client clock changes what this screen looks like, never what it can
  // actually do.
  const expired = useCountdown(request.requestExpiresAt) === "expired";

  return (
    <Card>
      <h1 className="font-display text-[27px] font-semibold leading-tight text-ink">
        New booking request
      </h1>
      <p className="mt-1.5 text-[15px] text-muted-dark">
        A crew was just matched to your venue. Accept to lock it in.
      </p>

      {request.requestExpiresAt ? (
        <Countdown expiresAt={request.requestExpiresAt} tz={request.venueTimezone} />
      ) : null}

      <dl className="mt-1 flex flex-col">
        <DetailRow label="Experience" value={request.offeringName} />
        {/* The venue's own clock, from the token payload. This screen opens on a
            front-desk phone that may be set to anything, and "Friday, 7:00 PM"
            has to mean 7pm at THIS venue or the wrong booking gets accepted. */}
        <DetailRow
          label="Date and time"
          value={`${formatDayLong(request.startsAt, request.venueTimezone)}, ${formatTime(
            request.startsAt,
            request.venueTimezone,
          )}`}
        />
        <DetailRow
          label="Group size"
          value={`${request.partySize} ${request.partySize === 1 ? "guest" : "guests"}`}
        />
        <DetailRow label="Crew leader" value={request.crewLeaderName} />
      </dl>

      <PayBlock payoutAmountCents={request.payoutAmountCents} />

      {request.notes.length > 0 ? <Notes notes={request.notes} /> : null}

      {/* Disabled while a response is in flight: this screen lives on a phone
          on a counter, and a double tap must not fire two responses. The
          server is idempotent about it (the second gets already_answered), but
          the button should not invite the second tap. */}
      <div className="mt-6 flex flex-col gap-3">
        <Button size="lg" className="w-full" onClick={onAccept} disabled={expired || busy}>
          {busy ? "Sending..." : "Accept booking"}
        </Button>
        <Button
          variant="secondary"
          size="lg"
          className="w-full"
          onClick={onDecline}
          disabled={expired || busy}
        >
          Decline
        </Button>
      </div>
    </Card>
  );
}

function AcceptedState({
  request,
  confirmation,
}: {
  request: DoorbellRequest;
  confirmation: string | null;
}) {
  return (
    <Card>
      <div className="px-1 py-1 text-center">
        <Mark tone="success">
          <CheckIcon className="h-8 w-8" />
        </Mark>
        <h2 className="font-display text-[23px] font-semibold text-ink">
          Booked. We told the crew.
        </h2>
        <p className="mx-auto mt-2 max-w-[42ch] text-[15px] text-muted-dark">
          {request.crewLeaderName} and a group of {request.partySize} are confirmed for{" "}
          {request.offeringName} on {formatDayLong(request.startsAt, request.venueTimezone)} at{" "}
          {formatTime(request.startsAt, request.venueTimezone)}.
        </p>

        {confirmation ? (
          <div className="mx-auto mt-5 inline-flex flex-col items-center rounded-xl border border-divider bg-cream px-6 py-4">
            <span className="text-[11px] font-bold uppercase tracking-wider text-muted-dark">
              Confirmation
            </span>
            <span className="mt-1 font-display text-xl font-semibold tabular-nums text-ink">
              {confirmation}
            </span>
          </div>
        ) : null}

        <div className="mt-6">
          <Link
            to="/"
            className="inline-flex items-center gap-2 rounded-md px-2 py-2.5 text-sm font-bold text-secondary hover:underline"
          >
            Back to dashboard
            <ArrowIcon className="h-4 w-4" />
          </Link>
        </div>
      </div>
    </Card>
  );
}

// Distinct from DeclinedState: the venue did not turn this crew away, the
// window closed. Saying "declined" here would misreport what happened to the
// person reading it.
function ExpiredState() {
  return (
    <Card>
      <div className="px-1 py-1 text-center">
        <Mark tone="muted">
          <XIcon className="h-7 w-7" />
        </Mark>
        <h2 className="font-display text-[23px] font-semibold text-ink">
          This one timed out.
        </h2>
        <p className="mx-auto mt-2 max-w-[42ch] text-[15px] text-muted-dark">
          We already sent it on to another venue so the crew was not left
          waiting. Nothing went wrong on your end.
        </p>
        <div className="mt-6">
          <Link
            to="/"
            className="inline-flex items-center gap-2 rounded-md px-2 py-2.5 text-sm font-bold text-secondary hover:underline"
          >
            Back to dashboard
            <ArrowIcon className="h-4 w-4" />
          </Link>
        </div>
      </div>
    </Card>
  );
}

function DeclinedState() {
  return (
    <Card>
      <div className="px-1 py-1 text-center">
        <Mark tone="muted">
          <XIcon className="h-7 w-7" />
        </Mark>
        <h2 className="font-display text-[23px] font-semibold text-ink">Declined.</h2>
        <p className="mx-auto mt-2 max-w-[42ch] text-[15px] text-muted-dark">
          We will route this crew to another venue. Nothing else for you to do here.
        </p>
        <div className="mt-6">
          <Link
            to="/"
            className="inline-flex items-center gap-2 rounded-md px-2 py-2.5 text-sm font-bold text-secondary hover:underline"
          >
            Back to dashboard
            <ArrowIcon className="h-4 w-4" />
          </Link>
        </div>
      </div>
    </Card>
  );
}

// ---- Pieces ----------------------------------------------------------------

function Countdown({ expiresAt, tz }: { expiresAt: string; tz: string }) {
  const remaining = useCountdown(expiresAt);
  const done = remaining === "expired";

  return (
    <div
      className={cn(
        "mt-5 mb-1 flex items-center gap-3.5 rounded-xl border border-divider bg-cream p-4",
        done ? "border-l-[3px] border-l-muted" : "border-l-[3px] border-l-primary",
      )}
    >
      <div
        className={cn(
          "flex h-14 w-14 shrink-0 items-center justify-center rounded-full text-sm font-bold tabular-nums",
          done ? "bg-muted/15 text-muted-dark" : "bg-primary/12 text-ink",
        )}
      >
        {done ? "0m" : remaining}
      </div>
      <div>
        {done ? (
          <>
            <p className="text-[13.5px] font-bold text-ink">Request timed out</p>
            <p className="mt-1 text-[12.5px] leading-snug text-muted-dark">
              No response in time, so we routed this crew to the next venue. They never had to wait.
            </p>
          </>
        ) : (
          <>
            <p className="text-[13.5px] font-bold text-ink">
              <span className="tabular-nums">{remaining}</span> left to respond
            </p>
            <p className="mt-1 text-[12.5px] leading-snug text-muted-dark">
              Respond by {formatDayLong(expiresAt, tz)} at {formatTime(expiresAt, tz)}. If you do
              not,
              we route this crew to the next venue so they never wait.
            </p>
          </>
        )}
      </div>
    </div>
  );
}

function DetailRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-baseline justify-between gap-4 border-t border-divider py-3 first:border-t-0">
      <dt className="shrink-0 text-[13px] font-medium text-muted-dark">{label}</dt>
      <dd className="text-right text-[15px] font-bold text-ink">{value}</dd>
    </div>
  );
}

// States what the booking is WORTH, not that it has been collected.
//
// This block used to read "Already paid by the crew. You just accept." over a
// green tick. Nothing charges anyone: there is no Stripe integration, payment
// was deferred to first payout at the 2026-06-23 office hours, and every booking
// in the live database has a null payment_intent_id.
//
// So the one screen a venue reads at the moment of commitment was telling them
// the money was in, about money, in green, next to a checkmark. They accept on
// that basis, run the session, and find out afterwards. Of everything this
// product could get wrong with a supply-side partner, a false claim about
// payment at the point of commitment is the most expensive.
//
// Neutral surface, not success green: green plus a tick reads as "settled", and
// nothing is settled yet.
function PayBlock({ payoutAmountCents }: { payoutAmountCents: number }) {
  return (
    <div className="mt-4 flex items-center gap-3 rounded-xl border border-divider bg-cream px-4 py-3.5">
      <div>
        <p className="text-[17px] font-bold tabular-nums text-ink">
          {formatMoney(payoutAmountCents)}
        </p>
        <p className="mt-px text-[12.5px] text-muted-dark">
          Your payout for this booking, before any commission.
        </p>
      </div>
    </div>
  );
}

function Notes({ notes }: { notes: BookingNoteView[] }) {
  return (
    <div className="mt-4 rounded-xl border border-divider bg-cream p-4">
      <p className="mb-2.5 text-[11px] font-bold uppercase tracking-wider text-muted-dark">
        Notes from the crew
      </p>
      <ul className="flex flex-col gap-2.5">
        {notes.map((note, i) => {
          const meta = NOTE_META[note.type];
          return (
            <li key={i} className="flex items-start gap-2.5 text-[14px] leading-snug text-ink">
              <span
                className={cn(
                  "mt-px shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide",
                  meta.pill,
                )}
              >
                {meta.label}
              </span>
              <span>{note.body}</span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

function Card({ children }: { children: ReactNode }) {
  return (
    <section
      aria-live="polite"
      className="rounded-2xl border border-divider bg-card p-7 shadow-sm"
    >
      {children}
    </section>
  );
}

function Mark({ tone, children }: { tone: "success" | "muted"; children: ReactNode }) {
  return (
    <span
      className={cn(
        "mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full",
        tone === "success" ? "bg-success/12 text-success" : "bg-muted/15 text-muted-dark",
      )}
    >
      {children}
    </span>
  );
}

// ---- Helpers ---------------------------------------------------------------

// A live countdown to the response deadline. Ticks every second so the label
// refreshes as the window closes; returns formatCountdown's coarse string
// ("2h 5m", "9m", "expired").
function useCountdown(toIso: string | null): string {
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    if (!toIso) return;
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, [toIso]);

  return useMemo(
    () => (toIso ? formatCountdown(toIso, now) : ""),
    [toIso, now],
  );
}

// ---- Icons (inline, stroke = currentColor) ---------------------------------

function CheckIcon({ className }: { className?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2.5}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M20 6 9 17l-5-5" />
    </svg>
  );
}

function XIcon({ className }: { className?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2.2}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M18 6 6 18M6 6l12 12" />
    </svg>
  );
}

function ArrowIcon({ className }: { className?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2.2}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M5 12h14M13 6l6 6-6 6" />
    </svg>
  );
}
