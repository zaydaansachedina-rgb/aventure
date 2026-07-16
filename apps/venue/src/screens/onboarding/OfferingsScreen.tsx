import { useState } from "react";
import { useNavigate } from "react-router-dom";
import "./offerings.css";

// V2 — Offerings and prices. Ported from design/screens/venue-offerings/index.html.
// Stub only — no backend. Builds the offering list client-side.
interface Offering {
  id: number;
  name: string;
  price: string;
  capacity: string;
  duration: string;
  touched: Record<string, boolean>;
}

let nextId = 1;
const blankOffering = (): Offering => ({ id: nextId++, name: "", price: "", capacity: "", duration: "", touched: {} });

// Per-field validity: name required; price > 0; capacity/duration whole number >= 1.
function fieldOk(kind: string, value: string): boolean {
  const raw = value.trim();
  if (kind === "name") return raw !== "";
  const n = Number(raw);
  if (kind === "price") return raw !== "" && Number.isFinite(n) && n > 0;
  if (kind === "capacity" || kind === "duration") return raw !== "" && Number.isFinite(n) && n >= 1 && Number.isInteger(n);
  return true;
}

export function OfferingsScreen() {
  const navigate = useNavigate();
  const [offerings, setOfferings] = useState<Offering[]>([blankOffering()]);
  const [submitting, setSubmitting] = useState(false);

  function update(id: number, kind: keyof Offering, value: string) {
    setOfferings((rows) => rows.map((r) => (r.id === id ? { ...r, [kind]: value } : r)));
  }
  function touch(id: number, kind: string) {
    setOfferings((rows) => rows.map((r) => (r.id === id ? { ...r, touched: { ...r.touched, [kind]: true } } : r)));
  }
  function addRow() {
    setOfferings((rows) => [...rows, blankOffering()]);
  }
  function removeRow(id: number) {
    setOfferings((rows) => (rows.length <= 1 ? rows : rows.filter((r) => r.id !== id)));
  }

  function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    // Touch every field so errors show, then check validity.
    let allOk = true;
    setOfferings((rows) =>
      rows.map((r) => {
        const touched = { name: true, price: true, capacity: true, duration: true };
        (["name", "price", "capacity", "duration"] as const).forEach((k) => {
          if (!fieldOk(k, r[k])) allOk = false;
        });
        return { ...r, touched };
      }),
    );
    if (!allOk) return;
    setSubmitting(true);
    setTimeout(() => navigate("/onboarding/availability"), 700);
  }

  const showError = (r: Offering, kind: string) => r.touched[kind] && !fieldOk(kind, r[kind as keyof Offering] as string);

  return (
    <div className="scr-onb2">
      <main className="shell">
        <aside className="context">
          <div className="wordmark">
            <span className="name">Aventure</span>
            <span className="tag">for venues</span>
          </div>
          <h1>What you offer</h1>
          <p className="lede">List your experiences and set your own group price for each. You can add more later.</p>
          <ol className="stepper" aria-label="Onboarding progress">
            <li className="done"><span className="dot"><svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><path d="M20 6L9 17l-5-5" /></svg></span>Basics</li>
            <li className="active"><span className="dot">2</span>Offerings</li>
            <li><span className="dot">3</span>Availability</li>
            <li><span className="dot">4</span>Done</li>
          </ol>
        </aside>

        <section className="form-card">
          <h2>Your experiences and prices</h2>
          <p className="concierge">Setting this up with a venue in person? Add each experience they run, the price they charge a group, and how many people fit per booking. You can hand it over after.</p>

          <form onSubmit={onSubmit} noValidate>
            <div>
              {offerings.map((r, i) => (
                <div className="offering" key={r.id}>
                  <div className="offering-head">
                    <h3 className="offering-title">Offering {i + 1}</h3>
                    <button type="button" className={`btn-remove${offerings.length <= 1 ? " hidden" : ""}`} onClick={() => removeRow(r.id)}>
                      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="M18 6L6 18M6 6l12 12" /></svg>
                      Remove
                    </button>
                  </div>

                  <div className={`field${showError(r, "name") ? " invalid" : ""}`}>
                    <label>Experience name</label>
                    <input type="text" autoComplete="off" placeholder="e.g. The Lost Vault escape room" required
                      value={r.name} onChange={(e) => update(r.id, "name", e.target.value)} onBlur={() => touch(r.id, "name")} />
                    <span className="error-msg">Name this experience.</span>
                  </div>

                  <div className="row-grid">
                    <div className={`field money-field${showError(r, "price") ? " invalid" : ""}`}>
                      <label>Group price</label>
                      <div className="money-input">
                        <span className="affix">$</span>
                        <input type="number" inputMode="decimal" min="0" step="1" placeholder="240" required
                          value={r.price} onChange={(e) => update(r.id, "price", e.target.value)} onBlur={() => touch(r.id, "price")} />
                      </div>
                      <span className="help">What a group pays for this experience.</span>
                      <span className="error-msg">Enter a price above $0.</span>
                    </div>

                    <div className={`field${showError(r, "capacity") ? " invalid" : ""}`}>
                      <label>Capacity per booking</label>
                      <input type="number" inputMode="numeric" min="1" step="1" placeholder="6" required
                        value={r.capacity} onChange={(e) => update(r.id, "capacity", e.target.value)} onBlur={() => touch(r.id, "capacity")} />
                      <span className="help">Most people you can take at once.</span>
                      <span className="error-msg">Enter how many people fit.</span>
                    </div>
                  </div>

                  <div className={`field${showError(r, "duration") ? " invalid" : ""}`}>
                    <label>Session length (minutes)</label>
                    <input type="number" inputMode="numeric" min="1" step="5" placeholder="75" required
                      value={r.duration} onChange={(e) => update(r.id, "duration", e.target.value)} onBlur={() => touch(r.id, "duration")} />
                    <span className="help">How long one booking runs, start to finish. Sets the slot length on your calendar.</span>
                    <span className="error-msg">Enter the session length in minutes.</span>
                  </div>
                </div>
              ))}
            </div>

            <button type="button" className="btn-add" onClick={addRow}>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round"><path d="M12 5v14M5 12h14" /></svg>
              Add another offering
            </button>

            <button type="submit" className="btn-primary" disabled={submitting}>{submitting ? "Saving…" : "Continue"}</button>
          </form>
        </section>
      </main>
    </div>
  );
}
