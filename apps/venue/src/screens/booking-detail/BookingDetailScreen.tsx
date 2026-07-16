import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import { useSession } from "../../lib/session";
import { useAsync } from "../../lib/useAsync";
import { getBookingDetail } from "../../data/queries";
import { supabase } from "../../lib/supabase";
import { dollars, longDateTime } from "../../lib/format";
import "./booking-detail.css";

// V8 — Booking detail. Real booking + roster + notes from Supabase. Mark-arrived
// is a real owner update. Founding venues keep every dollar (commission 0).
const statusLabel: Record<string, string> = {
  confirmed: "Confirmed", arrived: "Arrived", completed: "Completed", pending: "Pending",
};

export function BookingDetailScreen() {
  const { id } = useParams();
  const { venue } = useSession();
  const tz = venue?.timezone ?? "America/New_York";
  const state = useAsync(() => getBookingDetail(id), [id, venue?.id]);
  const [arrived, setArrived] = useState(false);
  const [working, setWorking] = useState(false);

  if (state.loading || !venue) return <div className="scr-detail"><p style={{ color: "var(--muted)" }}>Loading booking…</p></div>;
  if (!state.data) return <div className="scr-detail"><Link className="back" to="/">← Back to dashboard</Link><p style={{ color: "var(--muted)" }}>Booking not found.</p></div>;

  const { booking: b, roster, notes } = state.data;
  const isArrived = arrived || b.status === "arrived" || b.status === "completed";
  const commissionLine = b.commission_cents === 0
    ? "As a founding venue you keep every dollar. No commission netted."
    : `Commission ${dollars(b.commission_cents)} netted. You receive ${dollars(b.payout_amount_cents)}.`;

  async function markArrived() {
    setWorking(true);
    const { error } = await supabase.from("bookings").update({ status: "arrived", arrived_at: new Date().toISOString() }).eq("id", b.id);
    setWorking(false);
    if (error) { alert(error.message); return; }
    setArrived(true);
  }

  return (
    <div className="scr-detail">
      <Link className="back" to="/">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M15 6l-6 6 6 6" /></svg>
        Back to dashboard
      </Link>

      <header className="topbar">
        <div>
          <div className="title">
            <h1 className="greet">{b.offering?.name ?? "Booking"}</h1>
            <span className="pill confirmed"><i />{statusLabel[b.status] ?? b.status}</span>
          </div>
          <div className="sub">{longDateTime(b.starts_at, tz)}, party of {b.party_size}. Crew already paid.</div>
        </div>
      </header>

      <section className="layout">
        <div className="panel">
          <div className="panel-head">
            <h2 className="pt">Booking details</h2>
            <div className="ps">Everything you need for arrival day</div>
          </div>
          <div className="details">
            <div className="drow">
              <div className="dk">Date and time</div>
              <div className="dv">{longDateTime(b.starts_at, tz)}{b.arrival_at && <div className="note">Arrival {new Date(b.arrival_at).toLocaleTimeString("en-US", { timeZone: tz, hour: "numeric", minute: "2-digit" })}, before the session</div>}</div>
            </div>
            <div className="drow"><div className="dk">Experience</div><div className="dv">{b.offering?.name ?? "—"}</div></div>
            <div className="drow"><div className="dk">Group size</div><div className="dv num">{b.party_size} guests</div></div>
            <div className="drow"><div className="dk">Crew leader</div><div className="dv">{b.crew_leader_name}</div></div>
            {b.confirmation_reference && (
              <div className="drow"><div className="dk">Confirmation reference</div><div className="dv"><span className="ref num">{b.confirmation_reference}</span></div></div>
            )}
            <div className="drow">
              <div className="dk">Amount</div>
              <div className="dv">
                <div className="amt-line"><span className="big num">{dollars(b.amount_cents)}</span><span className="paid-tag">Crew already paid</span></div>
                <div className="note">{commissionLine}</div>
              </div>
            </div>
            {notes.length > 0 && (
              <div className="drow">
                <div className="dk">Notes</div>
                <div className="dv">
                  <div className="notes">
                    {notes.map((n, i) => (
                      <div className="n" key={i}><svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><circle cx="12" cy="12" r="9" /><path d="M9 12l2 2 4-4" /></svg>{n.body}</div>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>

        <div className="side">
          <div className="panel">
            <div className="panel-head">
              <h2 className="pt">Crew roster</h2>
              <div className="ps">{b.party_size} guests, led by {b.crew_leader_name}</div>
            </div>
            <div className="roster">
              {roster.map((m, i) => (
                <div className={`crew${m.is_leader ? " leader" : ""}`} key={i}>
                  <span className="ava" style={{ background: m.avatar_color ?? "var(--secondary)" }}>{m.display_name[0]}</span>
                  <div><div className="nm">{m.display_name}</div><div className="role">{m.is_leader ? "Crew leader" : "Crew member"}</div></div>
                  {m.is_leader && <span className="lead-tag">Leader</span>}
                </div>
              ))}
            </div>
          </div>

          <div className="panel">
            <div className="action">
              <h2 className="ah">Arrival</h2>
              <div className="as">
                {isArrived ? "Checked in. Nothing more to do until the session wraps." : "Tap when this crew checks in. Payout releases after the session wraps."}
              </div>
              <button className={`btn-arrive${isArrived ? " done" : ""}`} disabled={isArrived || working} onClick={markArrived}>
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M5 12l4 4 10-10" /></svg>
                {isArrived ? "Crew arrived" : working ? "Marking…" : "Mark crew arrived"}
              </button>
              <div className={`arrive-note${isArrived ? " show" : ""}`}>
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M5 12l4 4 10-10" /></svg>
                <span><b>Marked arrived.</b> Payout releases after the session.</span>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
