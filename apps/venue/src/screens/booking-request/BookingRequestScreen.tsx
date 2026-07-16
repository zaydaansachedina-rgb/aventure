import { useEffect, useRef, useState, type ReactNode } from "react";
import { Link, useParams } from "react-router-dom";
import { useSession } from "../../lib/session";
import { useAsync } from "../../lib/useAsync";
import { getRequest } from "../../data/queries";
import { supabase } from "../../lib/supabase";
import { dollars, longDateTime } from "../../lib/format";
import "./booking-request.css";

// V7 — Booking request (the doorbell). Real pending booking from Supabase, with
// its DB-computed response window driving the live countdown. Accept/Decline are
// real owner updates (RLS-gated to their venue).
function fmt(s: number) {
  const m = Math.floor(s / 60);
  const sec = s % 60;
  return m + ":" + String(sec).padStart(2, "0");
}

const noteIcon: Record<string, ReactNode> = {
  accessibility: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="4" r="2" /><path d="M19 13h-4l-1 7M5 9l4-1h4l1 4M9 8v4" /><circle cx="11" cy="18" r="3.5" /></svg>,
  occasion: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round"><path d="M12 21s-7-4.35-7-10a4 4 0 017-2.65A4 4 0 0119 11c0 5.65-7 10-7 10z" /></svg>,
  dietary: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round"><path d="M20 6L9 17l-5-5" /></svg>,
  other: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="9" /><path d="M12 8h.01M11 12h1v4h1" /></svg>,
};

export function BookingRequestScreen() {
  const { id } = useParams();
  const { venue } = useSession();
  const tz = venue?.timezone ?? "America/New_York";
  const state = useAsync(() => getRequest(id), [id, venue?.id]);
  const full = state.data;

  const [remaining, setRemaining] = useState<number | null>(null);
  const [status, setStatus] = useState<"live" | "accepted" | "declined">("live");
  const [working, setWorking] = useState(false);
  const tick = useRef<number | undefined>(undefined);

  // Seed the countdown from the DB deadline once the booking loads.
  useEffect(() => {
    if (!full?.booking.request_expires_at) return;
    const target = new Date(full.booking.request_expires_at).getTime();
    setRemaining(Math.max(0, Math.round((target - Date.now()) / 1000)));
  }, [full?.booking.request_expires_at]);

  useEffect(() => {
    if (status !== "live" || remaining === null) return;
    tick.current = window.setInterval(() => setRemaining((r) => (r === null || r <= 1 ? 0 : r - 1)), 1000);
    return () => window.clearInterval(tick.current);
  }, [status, remaining === null]);

  if (state.loading || !venue) return <div className="scr-req"><main className="stage"><p style={{ color: "var(--muted)" }}>Loading request…</p></main></div>;
  if (!full || full.booking.status !== "pending") {
    return (
      <div className="scr-req">
        <header className="topbar"><div className="wordmark"><span className="name">Aventure</span><span className="tag">For Venues</span></div></header>
        <main className="stage">
          <div className="kicker">Booking request</div>
          <section className="card"><h1>No live request</h1><p className="lede">There's no pending booking waiting on you right now.</p>
            <div className="actions"><Link className="btn btn-decline" to="/">Back to dashboard</Link></div></section>
        </main>
      </div>
    );
  }

  const b = full.booking;
  const elapsed = remaining !== null && remaining <= 0;
  const t = fmt(remaining ?? 0);

  async function resolve(next: "accepted" | "declined") {
    if (tick.current) window.clearInterval(tick.current);
    setWorking(true);
    const dbStatus = next === "accepted" ? "confirmed" : "declined";
    const { error } = await supabase
      .from("bookings")
      .update({ status: dbStatus, responded_at: new Date().toISOString() })
      .eq("id", b.id);
    setWorking(false);
    if (error) { alert(error.message); return; }
    setStatus(next);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  return (
    <div className="scr-req">
      <header className="topbar">
        <div className="wordmark"><span className="name">Aventure</span><span className="tag">For Venues</span></div>
      </header>

      <main className="stage">
        <div className="kicker">Booking request</div>

        <section className="card" aria-live="polite">
          <div className={`req-body${status !== "live" ? " hidden" : ""}`}>
            <h1>New booking request</h1>
            <p className="lede">A crew was just matched to your venue. Accept to lock it in.</p>

            <div className={`timer${elapsed ? " done" : ""}`}>
              <div className="ring num" aria-hidden="true">{elapsed ? "0:00" : t}</div>
              <div className="clock-text">
                <div className="big">
                  {elapsed ? <><span className="num">0:00</span> response window elapsed</> : <><span className="num">{t}</span> left to respond</>}
                </div>
                <div className="small">
                  {elapsed
                    ? "The window passed, but this request is still open — you can accept or decline it."
                    : "If you do not respond, we route this crew to the next venue so they never wait."}
                </div>
              </div>
            </div>

            <ul className="details">
              <li><span className="k">Experience</span><span className="v">{b.offering?.name ?? "—"}</span></li>
              <li><span className="k">Date and time</span><span className="v">{longDateTime(b.starts_at, tz)}</span></li>
              <li><span className="k">Group size</span><span className="v">{b.party_size} guests</span></li>
              <li><span className="k">Crew leader</span><span className="v">{b.crew_leader_name}</span></li>
            </ul>

            <div className="pay">
              <span className="badge" aria-hidden="true">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round"><path d="M20 6L9 17l-5-5" /></svg>
              </span>
              <div>
                <div className="amt num">{dollars(b.amount_cents)}</div>
                <div className="note">Already paid by the crew. You just accept.</div>
              </div>
            </div>

            {full.notes.length > 0 && (
              <div className="notes">
                <div className="nl">Notes from the crew</div>
                <ul>
                  {full.notes.map((n, i) => (
                    <li className={n.type === "accessibility" ? "access" : "allergy"} key={i}>
                      {noteIcon[n.type] ?? noteIcon.other}
                      {n.body}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            <div className="actions">
              <button type="button" className="btn btn-accept" disabled={working} onClick={() => resolve("accepted")}>Accept booking</button>
              <button type="button" className="btn btn-decline" disabled={working} onClick={() => resolve("declined")}>Decline</button>
            </div>
          </div>

          <div className={`resolved accepted${status === "accepted" ? " show" : ""}`}>
            <div className="mark" aria-hidden="true">
              <svg width="34" height="34" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round"><path d="M20 6L9 17l-5-5" /></svg>
            </div>
            <h2>Booked. We told the crew.</h2>
            <p>{b.crew_leader_name} and their group of {b.party_size} are confirmed for {b.offering?.name} on {longDateTime(b.starts_at, tz)}.</p>
            <Link className="link" to={`/bookings/${b.id}`}>
              View booking details
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12h14M13 6l6 6-6 6" /></svg>
            </Link>
          </div>

          <div className={`resolved declined${status === "declined" ? " show" : ""}`}>
            <div className="mark" aria-hidden="true">
              <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="M18 6L6 18M6 6l12 12" /></svg>
            </div>
            <h2>Declined.</h2>
            <p>We will route this crew to another venue. Nothing else for you to do here.</p>
            <Link className="link" to="/">
              Back to dashboard
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12h14M13 6l6 6-6 6" /></svg>
            </Link>
          </div>
        </section>
      </main>
    </div>
  );
}
