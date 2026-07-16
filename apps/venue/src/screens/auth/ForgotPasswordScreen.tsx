import { useState } from "react";
import { Link } from "react-router-dom";
import "./auth.css";

// V0c — Forgot password. Ported from design/screens/venue-auth-forgot/index.html.
// Stub only — real reset emails come with Supabase Auth.
const emailOk = (v: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.trim());

export function ForgotPasswordScreen() {
  const [email, setEmail] = useState("");
  const [emailInvalid, setEmailInvalid] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [sent, setSent] = useState(false);

  function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    const ok = emailOk(email);
    setEmailInvalid(!ok);
    if (!ok) return;
    setSubmitting(true);
    setTimeout(() => {
      setSent(true);
      setSubmitting(false);
    }, 700);
  }

  return (
    <div className="scr-auth">
      <main className="shell">
        <aside className="context">
          <div className="wordmark">
            <span className="name">Aventure</span>
            <span className="tag">for venues</span>
          </div>
          <h1>Reset your password</h1>
          <p className="lede">Enter your email and we'll send you a link to set a new one.</p>
        </aside>

        <section className="form-card">
          <h2>Forgot password</h2>
          <p className="sub">We'll email a reset link to the address on file.</p>
          <div className={`sent${sent ? " show" : ""}`}>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="M20 6L9 17l-5-5" /></svg>
            <span>If that email is on file, a reset link is on its way. Check your inbox.</span>
          </div>
          <form onSubmit={onSubmit} noValidate>
            <div className={`field${emailInvalid ? " invalid" : ""}`}>
              <label htmlFor="email">Email</label>
              <input
                type="email"
                id="email"
                name="email"
                autoComplete="email"
                inputMode="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                onBlur={() => { if (email.trim()) setEmailInvalid(!emailOk(email)); }}
              />
              <span className="error-msg">Enter a valid email address.</span>
            </div>
            <button type="submit" className="btn-primary" disabled={submitting}>
              {submitting ? "Sending…" : sent ? "Resend link" : "Send reset link"}
            </button>
          </form>
          <p className="back"><Link to="/login">Back to log in</Link></p>
        </section>
      </main>
    </div>
  );
}
