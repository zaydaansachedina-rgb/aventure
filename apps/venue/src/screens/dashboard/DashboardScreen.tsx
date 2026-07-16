import { Link } from "react-router-dom";
import { useSession } from "../../lib/session";
import { useAsync } from "../../lib/useAsync";
import { listBookings, type BookingRow } from "../../data/queries";
import { dollars, localHourFloat } from "../../lib/format";
import "./dashboard.css";

// V5 — Dashboard. Real data: the signed-in owner's venue, its bookings, and
// KPIs computed from them. The week grid shows the week containing the next
// live/upcoming booking so real activity is actually visible.
const CAL_START = 12, CAL_END = 22, HR = 48; // noon–10pm window (10 rows, matches CSS)
const hourRows = Array.from({ length: CAL_END - CAL_START + 1 }, (_, i) => CAL_START + i);
const LIVE = new Set(["pending", "confirmed", "arrived"]);

// Venue-local calendar-day key (YYYY-MM-DD) for grouping bookings into columns.
function dayKey(iso: string, tz: string): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: tz, year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date(iso));
}
function fmtHour(h: number) {
  const hr = Math.floor(h), min = Math.round((h - hr) * 60);
  const ap = hr >= 12 ? "PM" : "AM";
  let h12 = hr % 12; if (h12 === 0) h12 = 12;
  return { t: h12 + (min ? ":" + String(min).padStart(2, "0") : ""), m: ap };
}

export function DashboardScreen() {
  const { venue } = useSession();
  const tz = venue?.timezone ?? "America/New_York";
  const state = useAsync(() => (venue ? listBookings(venue.id) : Promise.resolve([])), [venue?.id]);
  const bookings = state.data ?? [];

  if (!venue || state.loading) return <div className="scr-dash"><p style={{ color: "var(--muted)" }}>Loading your dashboard…</p></div>;

  const todayKey = dayKey(new Date().toISOString(), tz);

  // Anchor the displayed week to the next live booking, else the latest booking, else today.
  const nextLive = [...bookings].filter((b) => LIVE.has(b.status)).sort((a, b) => a.starts_at.localeCompare(b.starts_at))[0];
  const anchorIso = nextLive?.starts_at ?? bookings[bookings.length - 1]?.starts_at ?? new Date().toISOString();
  const anchorKey = dayKey(anchorIso, tz);
  const [ay, am, ad] = anchorKey.split("-").map(Number) as [number, number, number];
  const anchorUTC = new Date(Date.UTC(ay, am - 1, ad));
  const mondayOffset = (anchorUTC.getUTCDay() + 6) % 7; // 0=Mon
  const week = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(anchorUTC);
    d.setUTCDate(d.getUTCDate() - mondayOffset + i);
    const key = new Intl.DateTimeFormat("en-CA", { timeZone: "UTC", year: "numeric", month: "2-digit", day: "2-digit" }).format(d);
    return { key, dow: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"][i], dd: d.getUTCDate(), today: key === todayKey };
  });
  const weekLabel = `${new Date(Date.UTC(ay, am - 1, ad - mondayOffset)).toLocaleDateString("en-US", { timeZone: "UTC", month: "short", day: "numeric" })} – ${new Date(Date.UTC(ay, am - 1, ad - mondayOffset + 6)).toLocaleDateString("en-US", { timeZone: "UTC", month: "short", day: "numeric" })}`;

  // KPIs from real data.
  const active = bookings.filter((b) => !["declined", "cancelled", "expired"].includes(b.status));
  const bookingsToday = active.filter((b) => dayKey(b.starts_at, tz) === todayKey).length;
  const pendingCount = bookings.filter((b) => b.status === "pending").length;
  const revenuePendingCents = bookings.filter((b) => LIVE.has(b.status)).reduce((s, b) => s + b.payout_amount_cents, 0);
  const completedCount = bookings.filter((b) => b.status === "completed").length;

  // Right rail: upcoming live bookings (soonest first); fall back to recent.
  const nowIso = new Date().toISOString();
  const upcoming = active.filter((b) => LIVE.has(b.status) && b.starts_at >= nowIso).sort((a, b) => a.starts_at.localeCompare(b.starts_at));
  const railList = upcoming.length ? upcoming : [...active].sort((a, b) => b.starts_at.localeCompare(a.starts_at)).slice(0, 5);
  const railLabel = upcoming.length ? "Upcoming" : "Recent";
  const railTotalCents = railList.reduce((s, b) => s + b.amount_cents, 0);

  const greetHour = Number(new Intl.DateTimeFormat("en-US", { timeZone: tz, hour: "2-digit", hour12: false }).format(new Date()));
  const greetWord = greetHour < 12 ? "Good morning" : greetHour < 18 ? "Good afternoon" : "Good evening";

  function rowLink(b: BookingRow) {
    return b.status === "pending" ? `/requests/${b.id}` : `/bookings/${b.id}`;
  }
  function pill(b: BookingRow) {
    if (b.status === "pending") return { cls: "new", label: "New request" };
    if (b.status === "completed") return { cls: "confirmed", label: "Completed" };
    return { cls: "confirmed", label: "Confirmed" };
  }

  return (
    <div className="scr-dash">
      <header className="topbar">
        <div>
          <h1 className="greet">{greetWord}, {venue.name}</h1>
          <div className="sub">{bookingsToday} {bookingsToday === 1 ? "booking" : "bookings"} on the calendar today</div>
        </div>
        {pendingCount > 0 && (
          <div className="topbar-actions">
            <Link className="btn-request" to={`/requests/${bookings.find((b) => b.status === "pending")!.id}`}>
              <span className="pip">{pendingCount}</span> New request
            </Link>
          </div>
        )}
      </header>

      <section className="kpis">
        <div className="kpi">
          <div className="kl">Bookings today</div>
          <div className="kn num">{bookingsToday}</div>
          <div className="kd">Across all experiences</div>
        </div>
        <div className="kpi">
          <div className="kl">Pending requests</div>
          <div className="kn num">{pendingCount}</div>
          <div className="kd">{pendingCount ? "Awaiting your response" : "You're all caught up"}</div>
        </div>
        <div className="kpi">
          <div className="kl">Revenue pending</div>
          <div className="kn num">{dollars(revenuePendingCents)}</div>
          <div className="kd">Clears on your next payout</div>
        </div>
        <div className="kpi">
          <div className="kl">Completed</div>
          <div className="kn num">{completedCount}</div>
          <div className="kd">Sessions wrapped</div>
        </div>
      </section>

      <section className="grid">
        <div className="panel">
          <div className="panel-head">
            <div>
              <h2 className="pt">{week.some((d) => d.today) ? "This week" : "Booking week"}</h2>
              <div className="ps">{weekLabel}</div>
            </div>
            <div className="legend">
              <span><i className="c" />Confirmed</span>
              <span><i className="n" />New request</span>
            </div>
          </div>
          <div className="cal-wrap">
            <div className="cal-head">
              <div className="ch-corner" />
              {week.map((d, i) => (
                <div className={`dh${d.today ? " today" : ""}`} key={i}>
                  <div className="dow">{d.dow}</div>
                  <div className="dd num">{d.dd}</div>
                </div>
              ))}
            </div>
            <div className="cal-body">
              <div className="cal-hours">
                {hourRows.map((h) => {
                  const f = fmtHour(h);
                  return <div className="hr" style={{ top: `${(h - CAL_START) * HR}px` }} key={h}>{f.t} {f.m}</div>;
                })}
              </div>
              {week.map((d, i) => {
                const dayBookings = active.filter((b) => dayKey(b.starts_at, tz) === d.key);
                return (
                  <div className={`cal-col${d.today ? " today" : ""}`} key={i}>
                    {dayBookings.map((b) => {
                      const start = localHourFloat(b.starts_at, tz);
                      const dur = b.offering ? b.offering.duration_minutes / 60 : 1;
                      const top = (start - CAL_START) * HR;
                      const h = Math.max(dur * HR - 3, 18);
                      const f = fmtHour(start);
                      const isNew = b.status === "pending";
                      return (
                        <div className={`ev${isNew ? " new" : ""}`} style={{ top: `${top}px`, height: `${h}px` }} key={b.id}>
                          <span className="et">{f.t}{isNew && <span className="ntag">NEW</span>}</span>
                          <span className="er">{(b.offering?.name ?? "Booking").replace("The ", "")} · {b.party_size}</span>
                        </div>
                      );
                    })}
                    {d.today && <div className="now" style={{ top: `${(localHourFloat(new Date().toISOString(), tz) - CAL_START) * HR}px` }} />}
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        <div className="panel today-list">
          <div className="panel-head">
            <div>
              <h2 className="pt">{railLabel}</h2>
              <div className="ps">{railList.length} {railList.length === 1 ? "booking" : "bookings"}</div>
            </div>
          </div>
          <div className="tl-summary">
            <span className="hero num">{dollars(railTotalCents)}</span>
            <span className="ht">across {railList.length} {railList.length === 1 ? "group" : "groups"}</span>
          </div>
          <div>
            {railList.length === 0 && <div style={{ padding: "18px 20px", color: "var(--muted)", fontSize: 14 }}>No bookings yet. When a crew books you, it shows up here.</div>}
            {railList.map((b) => {
              const f = fmtHour(localHourFloat(b.starts_at, tz));
              const p = pill(b);
              return (
                <Link className={`booking${b.status === "pending" ? " is-new" : ""}`} to={rowLink(b)} key={b.id}>
                  <div className="b-time"><div className="t num">{f.t}</div><div className="m">{f.m}</div></div>
                  <div className="b-main">
                    <div className="room">{b.offering?.name ?? "Booking"}</div>
                    <div className="meta">{b.crew_leader_name} · {b.party_size} guests</div>
                  </div>
                  <div className="b-right">
                    <div className="b-amt num">{dollars(b.amount_cents)}</div>
                    <span className={`pill ${p.cls}`}>{p.label}</span>
                  </div>
                </Link>
              );
            })}
          </div>
          <div className="tl-foot"><Link to="/calendar">Manage availability</Link></div>
        </div>
      </section>
    </div>
  );
}
