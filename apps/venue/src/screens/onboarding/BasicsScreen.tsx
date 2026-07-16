import { useRef, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import "./basics.css";

// V1 — Account and venue basics. Ported from
// design/screens/venue-onboarding-basics/index.html. Stub only — no backend.
const SAMPLE_ADDRESSES = [
  "12 Greenpoint Ave, Brooklyn, NY 11222",
  "880 Mission St, San Francisco, CA 94103",
  "245 W 4th St, Austin, TX 78701",
  "1500 Pearl St, Boulder, CO 80302",
  "77 Newbury St, Boston, MA 02116",
  "330 N State St, Chicago, IL 60654",
  "1100 Congress Ave, Austin, TX 78701",
  "600 E Grand Ave, Chicago, IL 60611",
];

const digits = (s: string) => (s.match(/\d/g) || []).length;

export function BasicsScreen() {
  const navigate = useNavigate();
  const [params] = useSearchParams();

  const [venueName, setVenueName] = useState(params.get("venue") || "");
  const [venueType, setVenueType] = useState("");
  const [venueTypeOther, setVenueTypeOther] = useState("");
  const [address, setAddress] = useState("");
  const [contactName, setContactName] = useState("");
  const [sms, setSms] = useState("");

  const [invalid, setInvalid] = useState<Record<string, boolean>>({});
  const [addrOpen, setAddrOpen] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const [verifyLabel, setVerifyLabel] = useState("Verify number");
  const [verifyShown, setVerifyShown] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const blurTimer = useRef<number | undefined>(undefined);

  const isOther = venueType === "Other";
  const setFieldInvalid = (k: string, v: boolean) => setInvalid((p) => ({ ...p, [k]: v }));

  function checkField(k: string, value: string, required = true) {
    let ok = true;
    if (k === "sms") ok = digits(value) >= 10;
    else if (required) ok = value.trim() !== "";
    setFieldInvalid(k, !ok);
    return ok;
  }

  const matches = address.trim()
    ? SAMPLE_ADDRESSES.filter((a) => a.toLowerCase().includes(address.trim().toLowerCase())).slice(0, 5)
    : [];

  function onVerify() {
    if (digits(sms) < 10) {
      checkField("sms", sms);
      return;
    }
    setVerifying(true);
    setVerifyLabel("Sending…");
    setTimeout(() => {
      setVerifyShown(true);
      setVerifyLabel("Resend test");
      setVerifying(false);
    }, 700);
  }

  function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    const results = [
      checkField("venue-name", venueName),
      checkField("venue-type", venueType),
      isOther ? checkField("venue-type-other", venueTypeOther) : true,
      checkField("venue-address", address),
      checkField("contact-name", contactName),
      checkField("sms", sms),
    ];
    if (results.includes(false)) return;
    setSubmitting(true);
    setTimeout(() => navigate("/onboarding/offerings"), 700);
  }

  const fieldCls = (k: string) => `field${invalid[k] ? " invalid" : ""}`;

  return (
    <div className="scr-onb1">
      <main className="shell">
        <aside className="context">
          <div className="wordmark">
            <span className="name">Aventure</span>
            <span className="tag">for venues</span>
          </div>
          <h1>Let's set up your venue</h1>
          <p className="lede">A few basics to get you on the map. You can change any of this later.</p>
          <ol className="stepper" aria-label="Onboarding progress">
            <li className="active"><span className="dot">1</span>Basics</li>
            <li><span className="dot">2</span>Offerings</li>
            <li><span className="dot">3</span>Availability</li>
            <li><span className="dot">4</span>Done</li>
          </ol>
        </aside>

        <section className="form-card">
          <h2>Account and venue basics</h2>
          <p className="concierge">Setting this up with a venue in person? You can fill it in on their behalf, then hand it over.</p>

          <form onSubmit={onSubmit} noValidate>
            <div className={fieldCls("venue-name")}>
              <label htmlFor="venue-name">Venue name</label>
              <input type="text" id="venue-name" autoComplete="organization" required value={venueName}
                onChange={(e) => setVenueName(e.target.value)} onBlur={() => checkField("venue-name", venueName)} />
              <span className="error-msg">Enter the venue name.</span>
            </div>

            <div className={fieldCls("venue-type")}>
              <label htmlFor="venue-type">Venue type</label>
              <select id="venue-type" required value={venueType}
                onChange={(e) => { setVenueType(e.target.value); if (e.target.value !== "Other") setFieldInvalid("venue-type-other", false); }}
                onBlur={() => checkField("venue-type", venueType)}>
                <option value="" disabled hidden>Choose a type</option>
                <option>Escape room</option>
                <option>Bouldering gym</option>
                <option>Axe throwing</option>
                <option>Arcade</option>
                <option value="Other">Other</option>
              </select>
              <span className="error-msg">Choose a venue type.</span>
            </div>

            <div className={`${fieldCls("venue-type-other")}${isOther ? "" : " hidden"}`}>
              <label htmlFor="venue-type-other">Tell us the type</label>
              <input type="text" id="venue-type-other" value={venueTypeOther}
                onChange={(e) => setVenueTypeOther(e.target.value)}
                onBlur={() => { if (isOther) checkField("venue-type-other", venueTypeOther); }} />
              <span className="error-msg">Describe the venue type.</span>
            </div>

            <div className={fieldCls("venue-address")}>
              <label htmlFor="venue-address">Address</label>
              <div className="search-field">
                <svg className="search-icon" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><circle cx="11" cy="11" r="7" /><path d="M21 21l-4.3-4.3" /></svg>
                <input type="text" id="venue-address" autoComplete="off" role="combobox" aria-autocomplete="list"
                  aria-expanded={addrOpen} aria-controls="address-suggestions"
                  placeholder="Start typing the venue address" required value={address}
                  onChange={(e) => { setAddress(e.target.value); setAddrOpen(e.target.value.trim() !== ""); }}
                  onFocus={() => { if (address.trim()) setAddrOpen(true); }}
                  onBlur={() => { blurTimer.current = window.setTimeout(() => setAddrOpen(false), 120); }}
                  onKeyDown={(e) => { if (e.key === "Escape") setAddrOpen(false); }} />
                <ul className={`suggestions${addrOpen ? " show" : ""}`} id="address-suggestions" role="listbox">
                  {addrOpen && matches.length === 0 && (
                    <li className="empty">No demo matches. Real address search arrives with the backend.</li>
                  )}
                  {matches.map((a) => (
                    <li key={a} role="option" onMouseDown={(ev) => {
                      ev.preventDefault();
                      setAddress(a);
                      setAddrOpen(false);
                      window.clearTimeout(blurTimer.current);
                      checkField("venue-address", a);
                    }}>
                      <svg className="pin" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M12 21s-7-6-7-11a7 7 0 0 1 14 0c0 5-7 11-7 11z" /><circle cx="12" cy="10" r="2.5" /></svg>
                      <span>{a}</span>
                    </li>
                  ))}
                </ul>
              </div>
              <span className="error-msg">Enter the venue address.</span>
            </div>

            <div className={fieldCls("contact-name")}>
              <label htmlFor="contact-name">Contact name</label>
              <input type="text" id="contact-name" autoComplete="name" required value={contactName}
                onChange={(e) => setContactName(e.target.value)} onBlur={() => checkField("contact-name", contactName)} />
              <span className="error-msg">Enter a contact name.</span>
            </div>

            <div className={fieldCls("sms")}>
              <label htmlFor="sms-number">Mobile number for bookings</label>
              <div className="doorbell-row">
                <input type="tel" id="sms-number" inputMode="tel" autoComplete="tel" placeholder="(555) 123 4567"
                  required value={sms} onChange={(e) => setSms(e.target.value)} onBlur={() => checkField("sms", sms)} />
                <button type="button" className="btn-verify" disabled={verifying} onClick={onVerify}>{verifyLabel}</button>
              </div>
              <span className="help">This is where we text you when a crew wants to book. Tap the text to accept. Get it right and you never miss a group.</span>
              <span className="error-msg">Enter a valid mobile number (at least 10 digits).</span>
              <span className={`verify-state${verifyShown ? " show" : ""}`}>Test text sent. Reply YES to confirm this number receives bookings.</span>
            </div>

            <button type="submit" className="btn-primary" disabled={submitting}>{submitting ? "Saving…" : "Continue"}</button>
          </form>
        </section>
      </main>
    </div>
  );
}
