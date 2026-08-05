// Screen V9 — Earnings & payouts. A summary rail (Available to pay out /
// Paid out all time / This month), payout history, and a plain-language
// "How payouts work" explainer. Stripe Connect lives here and ONLY here,
// surfaced by a real payout being ready (ElevenReader "payouts disabled"
// pattern), never during onboarding.
import { useState } from "react";
import { Button } from "@aventure/shared/design";
import { useAsync } from "../../lib/useAsync.js";
import { formatDay, formatMoney } from "../../lib/format.js";
import { Card, SectionHeading, PayoutPill } from "../../components/ui.js";
import { BankIcon, ClockIcon, DollarIcon, LockIcon } from "../../components/icons.js";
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
      ) : (
        // getEarnings() returns null until there is a payments integration, and
        // the branch here used to be `: null` -- so this page rendered a heading,
        // a subheading promising "payouts, history and running total", and then
        // nothing at all. A venue clicking Earnings saw a blank screen, which
        // reads as broken rather than as empty.
        //
        // An empty state has to say which of the two it is and what happens
        // next, or the owner is left deciding whether to report a bug.
        <Card>
          <div className="max-w-md">
            <p className="font-display text-lg font-semibold text-ink">
              No earnings yet
            </p>
            <p className="mt-2 text-sm text-muted-dark">
              This fills in after your first completed booking. You will see each
              payout, what it was for, and a running total.
            </p>
            <p className="mt-3 text-sm text-muted-dark">
              You do not need to set up bank details now. We ask for those when
              your first payout is actually due.
            </p>
          </div>
        </Card>
      )}
    </div>
  );
}

function EarningsBody({ data }: { data: EarningsSummary }) {
  const connected = data.stripeStatus === "connected";

  return (
    <>
      {/* Stripe Connect surfaces here only, and only when a payout is ready. */}
      {!connected ? <ConnectBankCard pendingCents={data.pendingTotalCents} /> : null}

      {/* Summary rail */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-[1.3fr_1fr_1fr]">
        <Card className="bg-secondary text-white">
          <p className="text-xs font-semibold uppercase tracking-wide text-white/70">
            Available to pay out
          </p>
          <p className="mt-3 font-display text-4xl font-semibold tabular-nums">
            {formatMoney(data.pendingTotalCents)}
          </p>
          <p className="mt-2 text-sm text-white/80">
            {connected ? "Bank connected, payouts are on." : "Connect your bank to enable payouts."}
          </p>
        </Card>
        <Card>
          <p className="text-xs font-semibold uppercase tracking-wide text-muted-dark">
            Paid out all time
          </p>
          <p className="mt-3 font-display text-3xl font-semibold tabular-nums text-ink">
            {formatMoney(data.paidTotalCents)}
          </p>
          <p className="mt-2 text-sm text-muted-dark">
            {data.paidTotalCents === 0 ? "No payouts yet, this is your first." : "All confirmed payouts."}
          </p>
        </Card>
        <Card>
          <p className="text-xs font-semibold uppercase tracking-wide text-muted-dark">This month</p>
          <p className="mt-3 font-display text-3xl font-semibold tabular-nums text-ink">
            {formatMoney(data.thisMonthTotalCents)}
          </p>
          <p className="mt-2 text-sm text-muted-dark">Founding venue — zero commission.</p>
        </Card>
      </section>

      {/* Payout history */}
      <section>
        <SectionHeading>Payout history</SectionHeading>
        <Card className="p-0">
          {data.payouts.length > 0 ? (
            <ul className="divide-y divide-divider">
              {data.payouts.map((p) => (
                <li key={p.id} className="flex items-center gap-4 px-5 py-4">
                  <div className="min-w-0 flex-1">
                    {/* The one formatter in this app still on the fallback zone.
                        EarningsBody is unreachable today: getEarnings() returns
                        null unconditionally until there is a payments
                        integration, so this list never renders. Loading the
                        venue row here would buy a query on every Earnings view
                        to date rows that do not exist. Pass the venue's timezone
                        in the same change that wires getEarnings to payouts;
                        a payout date in the wrong zone can be off by a day. */}
                    <p className="font-semibold text-ink">{formatDay(p.paidAt ?? p.initiatedAt)}</p>
                    <p className="truncate text-sm text-muted-dark">
                      {p.bookingReference ? `Booking ${p.bookingReference}` : "Multiple bookings"}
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

      {/* How payouts work */}
      <section>
        <SectionHeading>How payouts work</SectionHeading>
        <Card className="divide-y divide-divider p-0">
          <ExplainerRow
            icon={<ClockIcon className="h-5 w-5" />}
            title="When does the money arrive?"
          >
            Once your bank is connected, your first payout sends right away. After that, money lands
            in your account two to three business days after each booking is marked done.
          </ExplainerRow>
          <ExplainerRow icon={<DollarIcon className="h-5 w-5" />} title="What does Aventure take?">
            Nothing. As a founding venue you pay zero commission — the full amount a crew pays is
            yours. We lock this in for your founding period.
          </ExplainerRow>
          <ExplainerRow icon={<LockIcon className="h-5 w-5" />} title="Why connect a bank only now?">
            We don't ask for bank details during onboarding. We wait until you have a real payout
            ready, so the only time Stripe appears is when there's money to send you. Your details
            are held securely by Stripe, not by us.
          </ExplainerRow>
        </Card>
      </section>
    </>
  );
}

function ExplainerRow({
  icon,
  title,
  children,
}: {
  icon: React.ReactNode;
  title: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex gap-3.5 p-4">
      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-cream text-muted-dark">
        {icon}
      </span>
      <div className="min-w-0">
        <p className="font-semibold text-ink">{title}</p>
        <p className="mt-1 text-sm text-muted-dark">{children}</p>
      </div>
    </div>
  );
}

// Calm but prominent "connect your bank" hero, shown when Stripe is not yet
// connected. No backend: the button just flips to a friendly coming-soon note.
function ConnectBankCard({ pendingCents }: { pendingCents: number }) {
  const [requested, setRequested] = useState(false);

  return (
    <Card className="border-primary/40 bg-primary/5 p-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex gap-3.5">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-primary/15 text-primary-dark">
            <BankIcon className="h-5 w-5" />
          </span>
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-primary-dark">
              First payout ready
            </p>
            <p className="mt-1 font-display text-xl font-semibold text-ink">
              Connect your bank to receive {formatMoney(pendingCents)}
            </p>
            <p className="mt-2 max-w-prose text-sm text-muted-dark">
              You have {formatMoney(pendingCents)} waiting from this week's bookings. This is the first
              time we need your bank details (we held off until you actually had money to collect). As
              a founding venue you keep every dollar — Aventure takes zero commission. Connecting takes
              about two minutes through Stripe.
            </p>
          </div>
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
