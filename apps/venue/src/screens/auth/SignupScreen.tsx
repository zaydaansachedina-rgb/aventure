import { useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import "./auth.css";

// V0a — Create account (invite landing). Ported from
// design/screens/venue-auth-create/index.html. Stub only — no backend.
const emailOk = (v: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.trim());

export function SignupScreen() {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  // Founding phase is invite-only: no ?invite → show the gentle no-token state.
  const hasInvite = params.has("invite");
  // Stub: a real token resolves to the venue name server-side. Demo reads ?venue=.
  const invitedVenue = params.get("venue") || "Greenpoint Escape Co.";

  const [venueName, setVenueName] = useState(invitedVenue);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [venueInvalid, setVenueInvalid] = useState(false);
  const [emailInvalid, setEmailInvalid] = useState(false);
  const [pwInvalid, setPwInvalid] = useState(false);
  const [showPw, setShowPw] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    const vOk = venueName.trim() !== "";
    const eOk = emailOk(email);
    const pOk = password.length >= 8;
    setVenueInvalid(!vOk);
    setEmailInvalid(!eOk);
    setPwInvalid(!pOk);
    if (!vOk || !eOk || !pOk) return;
    setSubmitting(true);
    // Carry the venue name into onboarding (V1) so it stays pre-filled.
    setTimeout(
      () => navigate(`/onboarding/basics?venue=${encodeURIComponent(venueName.trim())}`),
      700,
    );
  }

  return (
    <div className="scr-auth">
      <main className="shell">
        <aside className="context">
          <div className="wordmark">
            <span className="name">Aventure</span>
            <span className="tag">for venues</span>
          </div>
          <span className="badge-founding">
            <span className="dot" />
            Founding venue
          </span>
          <h1>{hasInvite ? `Let's get ${invitedVenue} set up` : "Let's get your venue set up"}</h1>
          <p className="lede">
            Thanks for the chat. Your account takes about a minute, and your venue is already
            filled in.
          </p>
          <p className="reassure">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="M20 6L9 17l-5-5" /></svg>
            Zero fees until we're actually sending you paying groups.
          </p>
        </aside>

        {hasInvite ? (
          <section className="form-card">
            <h2>Create your account</h2>
            <p className="sub">You're one of Aventure's founding venues.</p>
            <form onSubmit={onSubmit} noValidate>
              <div className={`field${venueInvalid ? " invalid" : ""}`}>
                <label htmlFor="venue-name">Venue name</label>
                <input
                  type="text"
                  id="venue-name"
                  name="venue-name"
                  autoComplete="organization"
                  required
                  value={venueName}
                  onChange={(e) => setVenueName(e.target.value)}
                  onBlur={() => setVenueInvalid(venueName.trim() === "")}
                />
                <span className="help">Pre-filled from your invite. Fix it if it's not quite right.</span>
                <span className="error-msg">Enter your venue name.</span>
              </div>
              <div className={`field${emailInvalid ? " invalid" : ""}`}>
                <label htmlFor="email">Work email</label>
                <input
                  type="email"
                  id="email"
                  name="email"
                  autoComplete="email"
                  inputMode="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  onBlur={() => setEmailInvalid(!emailOk(email))}
                />
                <span className="error-msg">Enter a valid email address.</span>
              </div>
              <div className={`field${pwInvalid ? " invalid" : ""}`}>
                <label htmlFor="password">Create a password</label>
                <div className="pw-row">
                  <input
                    type={showPw ? "text" : "password"}
                    id="password"
                    name="password"
                    autoComplete="new-password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    onBlur={() => setPwInvalid(password.length < 8)}
                  />
                  <button
                    type="button"
                    className="pw-toggle"
                    aria-label={showPw ? "Hide password" : "Show password"}
                    onClick={() => setShowPw((s) => !s)}
                  >
                    {showPw ? "Hide" : "Show"}
                  </button>
                </div>
                <span className="help">At least 8 characters.</span>
                <span className="error-msg">Use at least 8 characters.</span>
              </div>
              <button type="submit" className="btn-primary" disabled={submitting}>
                {submitting ? "Creating your account…" : "Create account"}
              </button>
            </form>
            <p className="alt">
              Already have an account? <Link to="/login">Log in</Link>
            </p>
          </section>
        ) : (
          <section className="no-token">
            <h2>You'll need an invite</h2>
            <p>
              Aventure is invite-only for founding venues right now. If you spoke with our team, use
              the link in the email Ryan sent you. No link yet? Just reply to that email and we'll
              sort it out.
            </p>
          </section>
        )}
      </main>
    </div>
  );
}
