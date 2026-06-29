// Screen V7 — Booking request (the doorbell). The heart of the product.
// Opens full-screen from an SMS link (routed outside the app shell, no left nav).
// Calm, focused, big touch targets. Accept or Decline a crew that was just matched.
import { useEffect, useMemo, useState } from "react";
import type { ReactNode } from "react";
import { useParams, Link } from "react-router-dom";
import { Button, cn } from "@aventure/shared/design";
import { useAsync } from "../../lib/useAsync.js";
import { getLiveRequest } from "../../data/repo.js";
import type { BookingNoteView, BookingRequest } from "../../data/repo.js";
import {
  formatCountdown,
  formatDayLong,
  formatMoney,
  formatTime,
} from "../../lib/format.js";

type Resolution = "pending" | "accepted" | "declined";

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
  // The mock returns one request regardless of id, but we read it to stay honest
  // to the /requests/:id route the SMS link points at.
  useParams();
  const request = useAsync(getLiveRequest, []);

  const [resolution, setResolution] = useState<Resolution>("pending");
  // A confirmation reference is minted the moment the venue accepts.
  const [confirmation, setConfirmation] = useState<string | null>(null);

  function accept() {
    setConfirmation(mintReference());
    setResolution("accepted");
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
          ) : (
            <PendingState
              request={request.data}
              onAccept={accept}
              onDecline={() => setResolution("declined")}
            />
          )
        ) : (
          <Card>
            <h1 className="font-display text-2xl font-semibold text-ink">
              This request is no longer open
            </h1>
            <p className="mt-2 text-muted-dark">
              It may have already been answered. Everything you need is on your dashboard.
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
}: {
  request: BookingRequest;
  onAccept: () => void;
  onDecline: () => void;
}) {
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
        <Countdown expiresAt={request.requestExpiresAt} />
      ) : null}

      <dl className="mt-1 flex flex-col">
        <DetailRow label="Experience" value={request.offeringName} />
        <DetailRow
          label="Date and time"
          value={`${formatDayLong(request.startsAt)}, ${formatTime(request.startsAt)}`}
        />
        <DetailRow
          label="Group size"
          value={`${request.partySize} ${request.partySize === 1 ? "guest" : "guests"}`}
        />
        <DetailRow label="Crew leader" value={request.crewLeaderName} />
      </dl>

      <PayBlock payoutAmountCents={request.payoutAmountCents} />

      {request.notes.length > 0 ? <Notes notes={request.notes} /> : null}

      <div className="mt-6 flex flex-col gap-3">
        <Button size="lg" className="w-full" onClick={onAccept} disabled={expired}>
          Accept booking
        </Button>
        <Button
          variant="secondary"
          size="lg"
          className="w-full"
          onClick={onDecline}
          disabled={expired}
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
  request: BookingRequest;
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
          {request.offeringName} on {formatDayLong(request.startsAt)} at{" "}
          {formatTime(request.startsAt)}.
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

function Countdown({ expiresAt }: { expiresAt: string }) {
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
            <p className="mt-0.5 text-[12.5px] leading-snug text-muted-dark">
              No response in time, so we routed this crew to the next venue. They never had to wait.
            </p>
          </>
        ) : (
          <>
            <p className="text-[13.5px] font-bold text-ink">
              <span className="tabular-nums">{remaining}</span> left to respond
            </p>
            <p className="mt-0.5 text-[12.5px] leading-snug text-muted-dark">
              Respond by {formatDayLong(expiresAt)} at {formatTime(expiresAt)}. If you do not,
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

function PayBlock({ payoutAmountCents }: { payoutAmountCents: number }) {
  return (
    <div className="mt-4 flex items-center gap-3 rounded-xl border border-success/20 bg-success/10 px-4 py-3.5">
      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-success text-card">
        <CheckIcon className="h-5 w-5" />
      </span>
      <div>
        <p className="text-[17px] font-bold tabular-nums text-ink">
          {formatMoney(payoutAmountCents)}
        </p>
        <p className="mt-px text-[12.5px] font-bold text-success">
          Already paid by the crew. You just accept.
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

// Mint a short, human-readable confirmation reference (e.g. "AVN-7K2Q").
function mintReference(): string {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let code = "";
  for (let i = 0; i < 4; i++) {
    code += alphabet[Math.floor(Math.random() * alphabet.length)];
  }
  return `AVN-${code}`;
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
