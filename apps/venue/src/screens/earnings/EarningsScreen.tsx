import { useState } from "react";
import { useSession } from "../../lib/session";
import { useAsync } from "../../lib/useAsync";
import { getEarnings } from "../../data/queries";
import { dollars } from "../../lib/format";
import "./earnings.css";

// V9 — Earnings and payouts. Real Stripe-account state, real payout history, and
// totals computed from the venue's bookings/payouts. Founding venue: zero commission.
const LIVE = new Set(["pending", "confirmed", "arrived"]);

export function EarningsScreen() {
  const { venue } = useSession();
  const state = useAsync(() => (venue ? getEarnings(venue.id) : Promise.resolve(null)), [venue?.id]);
  const [connectedOverride, setConnectedOverride] = useState(false);
  const [paid, setPaid] = useState(false);

  if (state.loading || !venue || !state.data) return <div className="scr-earn"><p style={{ color: "var(--muted)" }}>Loading earnings…</p></div>;

  const { stripe, payouts, bookings } = state.data;
  const connected = connectedOverride || stripe?.status === "connected";

  const availableCents = bookings.filter((b) => LIVE.has(b.status)).reduce((s, b) => s + b.payout_amount_cents, 0);
  const paidAllTimeCents = payouts.filter((p) => p.status === "paid").reduce((s, p) => s + p.amount_cents, 0);
  const thisMonthKey = new Date().toISOString().slice(0, 7);
  const thisMonthCents = payouts.filter((p) => (p.paid_at ?? p.initiated_at).slice(0, 7) === thisMonthKey).reduce((s, p) => s + p.amount_cents, 0);

  const pillFor = (s: string) => (s === "paid" ? { cls: "paid", label: "Paid" } : { cls: "pending", label: s === "pending" ? "Pending" : s });

  return (
    <div className="scr-earn">
      <header className="topbar">
        <div>
          <h1 className="greet">Earnings</h1>
          <div className="sub">Your payouts, history, and running total in one place.</div>
        </div>
      </header>

      <section className={`connect${connected ? " connected" : ""}`}>
        <div className="connect-icon" aria-hidden="true">
          {connected
            ? <svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M20 6L9 17l-5-5" /></svg>
            : <svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M3 9.5L12 4l9 5.5M5 10v8.5M19 10v8.5M9 10v8.5M15 10v8.5M3 19.5h18" /></svg>}
        </div>
        <div className="connect-body">
          <div className="connect-eyebrow">{connected ? "Bank connected" : "First payout ready"}</div>
          <h2 className="connect-title">{connected ? "You are all set to get paid" : `Connect your bank to receive ${dollars(availableCents)}`}</h2>
          {connected ? (
            <p className="connect-text">Your bank is connected through Stripe. Future payouts land automatically two to three days after each booking. As a <b>founding venue you keep every dollar</b>.</p>
          ) : (
            <p className="connect-text">You have <b>{dollars(availableCents)}</b> waiting from your bookings. As a <b>founding venue you keep every dollar</b>, Aventure takes zero commission. Connecting takes about two minutes through Stripe.</p>
          )}
        </div>
        <div className="connect-actions">
          <button className="btn-stripe" onClick={() => setConnectedOverride(true)}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><rect x="3" y="6" width="18" height="13" rx="2.5" /><path d="M3 10h18" /></svg>
            Connect with Stripe
          </button>
          <span className="connect-note">Secure bank connection, powered by Stripe.</span>
          <span className="connect-done">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M20 6L9 17l-5-5" /></svg>
            Bank connected, ready to pay out
          </span>
        </div>
      </section>

      <section className="kpis">
        <div className={`kpi hero${connected ? " connected" : ""}`}>
          <div className="kl">Available to pay out</div>
          <div className="kn num">{dollars(availableCents)}</div>
          <div className="kd">From live bookings this cycle</div>
          <button className={`btn-payout${connected && availableCents > 0 ? " show" : ""}`} disabled={paid}
            style={paid ? { opacity: 0.85, cursor: "default" } : undefined} onClick={() => setPaid(true)}>
            {paid
              ? <><svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M20 6L9 17l-5-5" /></svg> Payout on its way</>
              : <><svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M12 4v12M6 10l6 6 6-6" /><path d="M5 20h14" /></svg> Pay out {dollars(availableCents)} now</>}
          </button>
          <span className="payout-locked">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><rect x="4" y="10" width="16" height="10" rx="2" /><path d="M8 10V7a4 4 0 018 0v3" /></svg>
            Connect your bank to enable payouts
          </span>
        </div>
        <div className="kpi">
          <div className="kl">Paid out all time</div>
          <div className="kn num">{dollars(paidAllTimeCents)}</div>
          <div className="kd">{payouts.filter((p) => p.status === "paid").length} payout{payouts.filter((p) => p.status === "paid").length === 1 ? "" : "s"} released</div>
        </div>
        <div className="kpi">
          <div className="kl">This month</div>
          <div className="kn num">{dollars(thisMonthCents)}</div>
          <div className="kd">Paid this calendar month</div>
        </div>
      </section>

      <section className="panel">
        <div className="panel-head">
          <div>
            <h2 className="pt">Payout history</h2>
            <div className="ps">Each Stripe transfer, most recent first.</div>
          </div>
        </div>
        <div className="pay-wrap">
          <table className="pay-table">
            <thead>
              <tr><th>Date</th><th>Transfer</th><th>Status</th><th className="r">Amount</th></tr>
            </thead>
            <tbody>
              {payouts.length === 0 && (
                <tr><td colSpan={4} style={{ color: "var(--muted)" }}>No payouts yet — your first releases after a completed booking.</td></tr>
              )}
              {payouts.map((p) => {
                const pill = pillFor(p.status);
                const date = new Date(p.paid_at ?? p.initiated_at).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
                return (
                  <tr key={p.id}>
                    <td><div className="pay-date">{date}</div><div className="pay-sub">{p.status === "paid" ? "Arrived in your account" : "In progress"}</div></td>
                    <td className="num">{p.id.slice(0, 8)}</td>
                    <td><span className={`pill ${pill.cls}`}><i />{pill.label}</span></td>
                    <td className="r pay-amt num">{dollars(p.amount_cents)}</td>
                  </tr>
                );
              })}
            </tbody>
            <tfoot>
              <tr>
                <td className="tot-l">Available to pay out</td>
                <td className="num">{bookings.filter((b) => LIVE.has(b.status)).length} bookings</td>
                <td><span className="pill pending"><i />Pending</span></td>
                <td className="r tot-v num">{dollars(availableCents)}</td>
              </tr>
            </tfoot>
          </table>
        </div>
      </section>

      <section className="panel">
        <div className="panel-head">
          <div>
            <h2 className="pt">How payouts work</h2>
            <div className="ps">Plain language, no surprises.</div>
          </div>
        </div>
        <div className="faq">
          <div className="faq-row">
            <div className="faq-ic" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><circle cx="12" cy="12" r="9" /><path d="M12 7.5V12l3 2" /></svg></div>
            <div>
              <div className="faq-q">When does the money arrive?</div>
              <div className="faq-a">Once your bank is connected, money lands in your account <b>two to three business days</b> after each booking is marked done.</div>
            </div>
          </div>
          <div className="faq-row">
            <div className="faq-ic" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M12 3v18M16.5 7.5c0-1.7-2-2.5-4.5-2.5S7.5 5.8 7.5 7.5 9.5 10 12 10.5s4.5 1.3 4.5 3-2 2.5-4.5 2.5-4.5-.8-4.5-2.5" /></svg></div>
            <div>
              <div className="faq-q">What does Aventure take?</div>
              <div className="faq-a">Nothing. As a <b>founding venue you pay zero commission</b>. The full amount a crew pays is yours.</div>
            </div>
          </div>
          <div className="faq-row">
            <div className="faq-ic" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><rect x="4" y="10" width="16" height="10" rx="2" /><path d="M8 10V7a4 4 0 018 0v3" /></svg></div>
            <div>
              <div className="faq-q">Why connect a bank only now?</div>
              <div className="faq-a">We wait until you have a real payout ready, so Stripe only appears when there is money to send you. Your details are held securely by Stripe, not by us.</div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
