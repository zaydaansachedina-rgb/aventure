// Screen V9 — Earnings & payouts. A payout-history view with a summary rail
// carrying ONE hero number (Monarch Money pattern): the paid-out total, with
// pending and a running total as quiet secondary figures. Stripe Connect lives
// here and ONLY here, surfaced by a real payout being ready (ElevenReader
// "payouts disabled" pattern), never during onboarding.
import { useState } from "react";
import { Button } from "@aventure/shared/design";
import { useAsync } from "../../lib/useAsync.js";
import { formatDay, formatMoney } from "../../lib/format.js";
import { Card, SectionHeading, PayoutPill } from "../../components/ui.js";
import { getEarnings } from "../../data/repo.js";
import type { EarningsSummary } from "../../data/repo.js";

export function EarningsScreen() {
  const earnings = useAsync(getEarnings, []);

  return (
    <div className="flex flex-col gap-6">
      <header>
        <h1 className="font-display text-3xl font-semibold text-ink">Earnings</h1>
        <p className="mt-1 text-muted-dark">Your payouts, history, and running total in one place.</p>
      </header>

      {earnings.loading ? (
        <Card>
          <p className="text-muted-dark">Loading…</p>
        </Card>
      ) : earnings.error ? (
        <Card>
          <p className="text-error">We couldn't load your earnings just now. Please try again.</p>
        </Card>
      ) : earnings.data ? (
        <EarningsBody data={earnings.data} />
      ) : null}
    </div>
  );
}

function EarningsBody({ data }: { data: EarningsSummary }) {
  const connected = data.stripeStatus === "connected";
  const runningTotalCents = data.paidTotalCents + data.pendingTotalCents;

  return (
    <>
      {/* Stripe Connect surfaces here only, and only when a payout is ready. */}
      {!connected ? <ConnectBankCard pendingCents={data.pendingTotalCents} /> : null}

      {/* Summary rail — one hero number (paid out all time). */}
      <Card>
        <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-muted-dark">
              Paid out all time
            </p>
            <p className="mt-2 font-display text-5xl font-semibold text-ink">
              {formatMoney(data.paidTotalCents)}
            </p>
            <p className="mt-3 max-w-prose text-sm text-muted-dark">
              As a founding venue you keep every dollar. We take zero commission, so each payout is
              the full booking price (no fees skimmed off).
            </p>
          </div>
          <dl className="flex gap-8">
            <Figure label="Pending" value={formatMoney(data.pendingTotalCents)} />
            <Figure label="Running total" value={formatMoney(runningTotalCents)} />
          </dl>
        </div>
        {connected ? (
          <p className="mt-4 border-t border-divider pt-4 text-sm font-medium text-success">
            Bank connected, payouts are on.
          </p>
        ) : null}
      </Card>

      {/* Payout history */}
      <section>
        <SectionHeading>Payout history</SectionHeading>
        <Card className="p-0">
          {data.payouts.length > 0 ? (
            <ul className="divide-y divide-divider">
              {data.payouts.map((p) => (
                <li key={p.id} className="flex items-center gap-4 p-4">
                  <div className="min-w-0 flex-1">
                    <p className="font-semibold text-ink">{formatDay(p.paidAt ?? p.initiatedAt)}</p>
                    <p className="truncate text-sm text-muted-dark">
                      {p.bookingReference
                        ? `Booking ${p.bookingReference}`
                        : "Multiple bookings"}
                    </p>
                  </div>
                  <PayoutPill status={p.status} />
                  <p className="w-24 shrink-0 text-right font-semibold tabular-nums text-ink">
                    {formatMoney(p.amountCents)}
                  </p>
                </li>
              ))}
            </ul>
          ) : (
            <p className="p-5 text-muted-dark">
              No payouts yet. Your first one lands here the moment a booking is paid.
            </p>
          )}
        </Card>
      </section>
    </>
  );
}

function Figure({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-xs font-semibold uppercase tracking-wide text-muted-dark">{label}</dt>
      <dd className="mt-1 font-display text-2xl font-semibold text-ink tabular-nums">{value}</dd>
    </div>
  );
}

// Calm but prominent "connect your bank" hero, shown when Stripe is not yet
// connected. No backend: the button just flips to a friendly coming-soon note.
function ConnectBankCard({ pendingCents }: { pendingCents: number }) {
  const [requested, setRequested] = useState(false);

  return (
    <Card className="border-primary/40 bg-primary/5">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-primary-dark">
            First payout ready
          </p>
          <p className="mt-1 font-display text-xl font-semibold text-ink">
            Connect your bank to get paid
          </p>
          <p className="mt-2 max-w-prose text-sm text-muted-dark">
            You have {formatMoney(pendingCents)} waiting from this week's bookings. This is the first
            time we need your bank details (we held off until you actually had money to collect).
            Connecting takes about two minutes through Stripe.
          </p>
        </div>
        <div className="shrink-0">
          {requested ? (
            <p className="max-w-xs text-sm font-medium text-success">
              Bank connection is coming soon. We'll email you the moment it opens.
            </p>
          ) : (
            <Button size="lg" className="w-full sm:w-auto" onClick={() => setRequested(true)}>
              Connect with Stripe
            </Button>
          )}
        </div>
      </div>
    </Card>
  );
}
