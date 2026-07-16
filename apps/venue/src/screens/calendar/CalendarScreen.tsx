import { useEffect, useState } from "react";
import { useSession } from "../../lib/session";
import { useAsync } from "../../lib/useAsync";
import { getAvailability, listBookings } from "../../data/queries";
import { supabase } from "../../lib/supabase";
import { localHourFloat } from "../../lib/format";
import "./calendar.css";

// V6 — Calendar. Real weekly hours drive the grid live; toggling a day, blocking
// a date, and pausing bookings all write to Supabase. The week grid shows the
// week containing the next live booking, placing real bookings by venue-local time.
const CAL_START = 12, CAL_END = 22, HR = 48;
const hourRows = Array.from({ length: CAL_END - CAL_START + 1 }, (_, i) => CAL_START + i);
const DAY_NAMES = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
const LIVE = new Set(["pending", "confirmed", "arrived"]);

function fmtHour(h: number) {
  const hr = Math.floor(h), min = Math.round((h - hr) * 60);
  const ap = hr >= 12 ? "PM" : "AM";
  let h12 = hr % 12; if (h12 === 0) h12 = 12;
  return { t: h12 + (min ? ":" + String(min).padStart(2, "0") : ""), m: ap };
}
function fmtClock(t: string) {
  const [h, m] = t.split(":").map(Number) as [number, number];
  const ap = h >= 12 ? "PM" : "AM";
  return `${h % 12 || 12}:${String(m).padStart(2, "0")} ${ap}`;
}
function dayKey(iso: string, tz: string) {
  return new Intl.DateTimeFormat("en-CA", { timeZone: tz, year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date(iso));
}

export function CalendarScreen() {
  const { venue } = useSession();
  const tz = venue?.timezone ?? "America/New_York";
  const av = useAsync(() => (venue ? getAvailability(venue.id) : Promise.resolve({ hours: [], overrides: [] })), [venue?.id]);
  const bk = useAsync(() => (venue ? listBookings(venue.id) : Promise.resolve([])), [venue?.id]);

  const [openDays, setOpenDays] = useState<boolean[]>(Array(7).fill(false));
  const [blocked, setBlocked] = useState<{ id: string; date: string }[]>([]);
  const [blockDate, setBlockDate] = useState("");
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (!av.data) return;
    const days = Array(7).fill(false);
    for (const h of av.data.hours) days[h.day_of_week] = true;
    setOpenDays(days);
    setBlocked(av.data.overrides.filter((o) => o.is_closed).map((o) => ({ id: o.id, date: o.date })));
  }, [av.data]);
  useEffect(() => { if (venue) setPaused(!venue.acceptingBookings); }, [venue?.id]);

  if (!venue || av.loading || bk.loading) return <div className="scr-cal"><p style={{ color: "var(--muted)" }}>Loading calendar…</p></div>;

  const bookings = (bk.data ?? []).filter((b) => !["declined", "cancelled", "expired"].includes(b.status));
  const stdRange = av.data?.hours[0] ? { opens: av.data.hours[0].opens_at, closes: av.data.hours[0].closes_at } : { opens: "11:00", closes: "23:00" };
  const hoursLabel = `${fmtClock(stdRange.opens)} – ${fmtClock(stdRange.closes)}`;

  const todayKey = dayKey(new Date().toISOString(), tz);
  const nextLive = [...bookings].filter((b) => LIVE.has(b.status)).sort((a, b) => a.starts_at.localeCompare(b.starts_at))[0];
  const anchorKey = dayKey(nextLive?.starts_at ?? bookings[bookings.length - 1]?.starts_at ?? new Date().toISOString(), tz);
  const [ay, am, ad] = anchorKey.split("-").map(Number) as [number, number, number];
  const anchorUTC = new Date(Date.UTC(ay, am - 1, ad));
  const mondayOffset = (anchorUTC.getUTCDay() + 6) % 7;
  const week = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(anchorUTC);
    d.setUTCDate(d.getUTCDate() - mondayOffset + i);
    const key = new Intl.DateTimeFormat("en-CA", { timeZone: "UTC", year: "numeric", month: "2-digit", day: "2-digit" }).format(d);
    return { key, dow: i, dowLabel: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"][i], dd: d.getUTCDate(), today: key === todayKey };
  });
  const weekLabel = `${new Date(Date.UTC(ay, am - 1, ad - mondayOffset)).toLocaleDateString("en-US", { timeZone: "UTC", month: "short", day: "numeric" })} – ${new Date(Date.UTC(ay, am - 1, ad - mondayOffset + 6)).toLocaleDateString("en-US", { timeZone: "UTC", month: "short", day: "numeric" })}`;

  async function toggleDay(i: number, open: boolean) {
    const next = [...openDays]; next[i] = open; setOpenDays(next);
    if (open) await supabase.from("availability_hours").insert({ venue_id: venue!.id, day_of_week: i, opens_at: stdRange.opens, closes_at: stdRange.closes });
    else await supabase.from("availability_hours").delete().eq("venue_id", venue!.id).eq("day_of_week", i);
  }
  async function addBlocked() {
    if (!blockDate || blocked.some((b) => b.date === blockDate)) return;
    const { data, error } = await supabase.from("availability_overrides").insert({ venue_id: venue!.id, date: blockDate, is_closed: true }).select("id,date").single();
    if (error) return alert(error.message);
    setBlocked((b) => [...b, { id: data!.id, date: data!.date }].sort((x, y) => x.date.localeCompare(y.date)));
    setBlockDate("");
  }
  async function unblock(id: string) {
    await supabase.from("availability_overrides").delete().eq("id", id);
    setBlocked((b) => b.filter((x) => x.id !== id));
  }
  async function togglePause() {
    const next = !paused; setPaused(next);
    await supabase.from("venues").update({ accepting_bookings: !next }).eq("id", venue!.id);
  }
  const blockLabel = (iso: string) => new Date(iso + "T00:00").toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" });

  return (
    <div className="scr-cal">
      <header className="topbar">
        <div>
          <h1 className="greet">Calendar</h1>
          <div className="sub">Set your hours, block dates, and see every booking on one surface.</div>
        </div>
        <button className={`btn-pause${paused ? " paused" : ""}`} onClick={togglePause}>
          <span className="dot" /> {paused ? "Paused" : "Accepting bookings"}
        </button>
      </header>

      <div className={`pause-banner${paused ? " show" : ""}`}>
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><circle cx="12" cy="12" r="9" /><path d="M9.5 9.5h1.5v5M13 9.5h1.5v5" /></svg>
        <span><b>New bookings paused.</b> Crews can't book you until you switch back on. Bookings already confirmed stay on your calendar.</span>
      </div>

      <section className="layout">
        <div className="panel">
          <div className="panel-head"><div><h2 className="pt">Weekly hours</h2><div className="ps">Toggle a day to open or close it</div></div></div>
          <div className="ed-body">
            <div>
              {DAY_NAMES.map((dn, i) => (
                <div className={`ed-day${openDays[i] ? "" : " off"}`} key={dn}>
                  <label className="toggle">
                    <input type="checkbox" checked={openDays[i]} aria-label={`${dn} open`} onChange={(e) => toggleDay(i, e.target.checked)} />
                    <span className="track" /><span className="knob" />
                  </label>
                  <span className="ed-name">{dn}</span>
                  <span className="ed-hours">{openDays[i] ? hoursLabel : "Closed"}</span>
                </div>
              ))}
            </div>
            <div className="ed-sub">Block a date</div>
            <div className="ed-block">
              <input type="date" value={blockDate} aria-label="Date to block" onChange={(e) => setBlockDate(e.target.value)} />
              <button className="btn-block" onClick={addBlocked}>Block</button>
            </div>
            <div className="blocked-list">
              {blocked.map((o) => (
                <span className="chip" key={o.id}>{blockLabel(o.date)}<button aria-label={`Unblock ${blockLabel(o.date)}`} onClick={() => unblock(o.id)}>×</button></span>
              ))}
            </div>
            {blocked.length === 0 && <div className="ed-empty">No blocked dates. Holidays and private events go here.</div>}
          </div>
        </div>

        <div className="panel">
          <div className="panel-head">
            <div><h2 className="pt">{week.some((d) => d.today) ? "This week" : "Booking week"}</h2><div className="ps">{weekLabel}</div></div>
            <div className="legend"><span><i className="c" />Confirmed</span><span><i className="n" />New request</span></div>
          </div>
          <div className="cal-wrap">
            <div className="cal-head">
              <div />
              {week.map((d, i) => {
                const isClosed = !openDays[d.dow] || blocked.some((b) => b.date === d.key);
                return (
                  <div className={`dh${d.today ? " today" : ""}${isClosed ? " closed" : ""}`} key={i}>
                    <div className="dow">{d.dowLabel}</div><div className="dd num">{d.dd}</div>
                  </div>
                );
              })}
            </div>
            <div className="cal-body">
              <div className="cal-hours">
                {hourRows.map((h) => { const f = fmtHour(h); return <div className="hr" style={{ top: `${(h - CAL_START) * HR}px` }} key={h}>{f.t} {f.m}</div>; })}
              </div>
              {week.map((d, i) => {
                const isClosed = !openDays[d.dow] || blocked.some((b) => b.date === d.key);
                const dayBookings = bookings.filter((b) => dayKey(b.starts_at, tz) === d.key);
                return (
                  <div className={`cal-col${d.today ? " today" : ""}${isClosed ? " closed" : ""}`} key={i}>
                    {isClosed ? (
                      <span className="closed-tag">Closed</span>
                    ) : (
                      <>
                        {dayBookings.map((b) => {
                          const start = localHourFloat(b.starts_at, tz);
                          const dur = b.offering ? b.offering.duration_minutes / 60 : 1;
                          const f = fmtHour(start);
                          const isNew = b.status === "pending";
                          return (
                            <div className={`ev${isNew ? " new" : ""}`} style={{ top: `${(start - CAL_START) * HR}px`, height: `${Math.max(dur * HR - 3, 18)}px` }} key={b.id}>
                              <span className="et">{f.t}{isNew && <span className="ntag">NEW</span>}</span>
                              <span className="er">{(b.offering?.name ?? "Booking").replace("The ", "")} · {b.party_size}</span>
                            </div>
                          );
                        })}
                        {d.today && <div className="now" style={{ top: `${(localHourFloat(new Date().toISOString(), tz) - CAL_START) * HR}px` }} />}
                      </>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
