import { useState } from "react";
import { useNavigate } from "react-router-dom";
import "./availability.css";

// V3 — Availability. Ported from design/screens/venue-availability/index.html.
// Stub only — no backend, all local state.
type Range = { from: string; to: string };
interface Day {
  key: string;
  name: string;
  open: boolean;
  ranges: Range[];
}
interface Override {
  id: number;
  iso: string;
  mode: "open" | "closed";
  from: string;
  to: string;
}

// Weekly-hours model: Mon-Fri 10:00-18:00, Sat 10:00-16:00, Sun closed.
const DEFAULT_DAYS: Day[] = [
  { key: "mon", name: "Monday", open: true, ranges: [{ from: "10:00", to: "18:00" }] },
  { key: "tue", name: "Tuesday", open: true, ranges: [{ from: "10:00", to: "18:00" }] },
  { key: "wed", name: "Wednesday", open: true, ranges: [{ from: "10:00", to: "18:00" }] },
  { key: "thu", name: "Thursday", open: true, ranges: [{ from: "10:00", to: "18:00" }] },
  { key: "fri", name: "Friday", open: true, ranges: [{ from: "10:00", to: "18:00" }] },
  { key: "sat", name: "Saturday", open: true, ranges: [{ from: "10:00", to: "16:00" }] },
  { key: "sun", name: "Sunday", open: false, ranges: [{ from: "10:00", to: "16:00" }] },
];

const IconAdd = () => (<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round"><path d="M12 5v14M5 12h14" /></svg>);
const IconX = ({ size = 15 }: { size?: number }) => (<svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round"><path d="M18 6L6 18M6 6l12 12" /></svg>);

// A range is bad if both filled and close <= open.
const rangeBad = (r: Range) => !!(r.from && r.to && r.to <= r.from);
const dayHasError = (d: Day) => d.open && d.ranges.some(rangeBad);

function formatDate(iso: string) {
  const [y, m, d] = iso.split("-").map(Number) as [number, number, number];
  return new Date(y, m - 1, d).toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" });
}

let nextOvrId = 1;

export function AvailabilityScreen() {
  const navigate = useNavigate();
  const [days, setDays] = useState<Day[]>(DEFAULT_DAYS);
  const [showErrors, setShowErrors] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  // Override add-row state
  const [ovrDate, setOvrDate] = useState("");
  const [ovrMode, setOvrMode] = useState<"open" | "closed">("closed");
  const [ovrFrom, setOvrFrom] = useState("10:00");
  const [ovrTo, setOvrTo] = useState("16:00");
  const [ovrError, setOvrError] = useState(false);
  const [overrides, setOverrides] = useState<Override[]>([]);

  function mutateDay(key: string, fn: (d: Day) => Day) {
    setDays((ds) => ds.map((d) => (d.key === key ? fn(d) : d)));
  }
  function toggleDay(key: string, open: boolean) {
    mutateDay(key, (d) => ({ ...d, open }));
  }
  function setRange(key: string, idx: number, field: "from" | "to", value: string) {
    mutateDay(key, (d) => ({ ...d, ranges: d.ranges.map((r, i) => (i === idx ? { ...r, [field]: value } : r)) }));
  }
  function addRange(key: string) {
    mutateDay(key, (d) => ({ ...d, ranges: [...d.ranges, { from: "19:00", to: "22:00" }] }));
  }
  function removeRange(key: string, idx: number) {
    mutateDay(key, (d) => (d.ranges.length > 1 ? { ...d, ranges: d.ranges.filter((_, i) => i !== idx) } : d));
  }

  function addOverride() {
    const timesBad = ovrMode === "open" && !!ovrFrom && !!ovrTo && ovrTo <= ovrFrom;
    if (!ovrDate || timesBad) {
      setOvrError(true);
      return;
    }
    setOvrError(false);
    setOverrides((list) => [...list, { id: nextOvrId++, iso: ovrDate, mode: ovrMode, from: ovrFrom, to: ovrTo }]);
    setOvrDate("");
    setOvrMode("closed");
  }

  function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setShowErrors(true);
    if (days.some(dayHasError)) return;
    setSubmitting(true);
    setTimeout(() => navigate("/onboarding/done"), 700);
  }

  return (
    <div className="scr-onb3">
      <main className="shell">
        <aside className="context">
          <div className="wordmark">
            <span className="name">Aventure</span>
            <span className="tag">for venues</span>
          </div>
          <h1>When are you open?</h1>
          <p className="lede">These hours tell our booking engine when to send you crews. Set them once, change them anytime.</p>
          <ol className="stepper" aria-label="Onboarding progress">
            <li className="done"><span className="dot"><svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><path d="M20 6L9 17l-5-5" /></svg></span>Basics</li>
            <li className="done"><span className="dot"><svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><path d="M20 6L9 17l-5-5" /></svg></span>Offerings</li>
            <li className="active"><span className="dot">3</span>Availability</li>
            <li><span className="dot">4</span>Done</li>
          </ol>
        </aside>

        <section className="form-card">
          <h2>Weekly hours</h2>
          <p className="concierge">Setting this up for a venue in person? Fill in their normal week, then hand it over to fine-tune.</p>

          <form onSubmit={onSubmit} noValidate>
            <span className="section-label">Standard week</span>
            <div className="week">
              {days.map((day) => {
                const hasError = showErrors && dayHasError(day);
                return (
                  <div className={`day-row${day.open ? "" : " off"}${hasError ? " has-error" : ""}`} key={day.key}>
                    <div className="day-head">
                      <label className="toggle">
                        <input type="checkbox" checked={day.open} aria-label={`${day.name} open`}
                          onChange={(e) => toggleDay(day.key, e.target.checked)} />
                        <span className="track" /><span className="knob" />
                      </label>
                      <span className="day-name">{day.name}</span>
                    </div>
                    <div className="day-body">
                      <span className="closed-label">Closed</span>
                      <div className="ranges">
                        {day.ranges.map((r, i) => (
                          <div className={`range${showErrors && rangeBad(r) ? " invalid" : ""}`} key={i}>
                            <input type="time" className="from" value={r.from} aria-label="Opens at"
                              onChange={(e) => setRange(day.key, i, "from", e.target.value)} />
                            <span className="dash">to</span>
                            <input type="time" className="to" value={r.to} aria-label="Closes at"
                              onChange={(e) => setRange(day.key, i, "to", e.target.value)} />
                            <button type="button" className="icon-btn remove" aria-label="Remove this time range"
                              onClick={() => removeRange(day.key, i)}><IconX /></button>
                          </div>
                        ))}
                      </div>
                      <span className="range-error">Closing time must be later than opening time.</span>
                      <button type="button" className="add-range" onClick={() => addRange(day.key)}><IconAdd /> Add hours</button>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="overrides">
              <span className="section-label">Date overrides</span>
              <span className="help">Holidays, private events, or one-off closures. These beat the weekly hours for that day.</span>

              <div className="ovr-add">
                <input type="date" value={ovrDate} aria-label="Override date" onChange={(e) => setOvrDate(e.target.value)} />
                <div className="seg" role="group" aria-label="Open or closed on this date">
                  <button type="button" className={ovrMode === "closed" ? "sel" : ""} aria-pressed={ovrMode === "closed"} onClick={() => setOvrMode("closed")}>Closed</button>
                  <button type="button" className={ovrMode === "open" ? "sel" : ""} aria-pressed={ovrMode === "open"} onClick={() => setOvrMode("open")}>Open</button>
                </div>
                <span className={`ovr-times${ovrMode === "open" ? "" : " hidden"}`}>
                  <input type="time" value={ovrFrom} aria-label="Override open time" onChange={(e) => setOvrFrom(e.target.value)} />
                  <span className="dash">to</span>
                  <input type="time" value={ovrTo} aria-label="Override close time" onChange={(e) => setOvrTo(e.target.value)} />
                </span>
                <button type="button" className="btn-add-ovr" onClick={addOverride}>Add date</button>
              </div>
              <span className={`ovr-error${ovrError ? " show" : ""}`}>Pick a date, and make sure the close time is after the open time.</span>

              {overrides.length === 0 && <p className="overrides-empty">No date overrides yet.</p>}
              <ul className="ovr-list">
                {overrides.map((o) => (
                  <li key={o.id}>
                    <span className="ovr-date">{formatDate(o.iso)}</span>
                    <span className={`ovr-pill ${o.mode}`}>{o.mode === "open" ? "Open" : "Closed"}</span>
                    <span className="ovr-meta">{o.mode === "open" ? `${o.from} to ${o.to}` : "Closed all day"}</span>
                    <button type="button" className="ovr-remove" aria-label="Remove override"
                      onClick={() => setOverrides((list) => list.filter((x) => x.id !== o.id))}><IconX /></button>
                  </li>
                ))}
              </ul>
            </div>

            <div className="note">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10" /><path d="M12 16v-4M12 8h.01" /></svg>
              <span>Running an escape room or other slot-based venue? These hours set the bookable window. The exact start times come from each offering you listed.</span>
            </div>

            <button type="submit" className="btn-primary" disabled={submitting}>{submitting ? "Saving…" : "Continue"}</button>
          </form>
        </section>
      </main>
    </div>
  );
}
