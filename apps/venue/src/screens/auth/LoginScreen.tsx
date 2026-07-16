import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { supabase } from "../../lib/supabase";
import "./auth.css";

// V0b — Log in. Ported from design/screens/venue-auth-login/index.html.
// Now authenticates against Supabase Auth. Pre-filled with the seeded demo
// owner (The Vault) so a real session is one click away.
const emailOk = (v: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.trim());

export function LoginScreen() {
  const navigate = useNavigate();
  const [email, setEmail] = useState("owner@thevault.test");
  const [password, setPassword] = useState("vaultdemo123");
  const [emailInvalid, setEmailInvalid] = useState(false);
  const [pwInvalid, setPwInvalid] = useState(false);
  const [showPw, setShowPw] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    const eOk = emailOk(email);
    const pOk = password.trim() !== "";
    setEmailInvalid(!eOk);
    setPwInvalid(!pOk);
    setAuthError(null);
    if (!eOk || !pOk) return;
    setSubmitting(true);
    const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
    if (error) {
      setAuthError(error.message);
      setSubmitting(false);
      return;
    }
    // Real session established; RLS now returns this owner's venue (V5).
    navigate("/");
  }

  return (
    <div className="scr-auth">
      <main className="shell">
        <aside className="context">
          <div className="wordmark">
            <span className="name">Aventure</span>
            <span className="tag">for venues</span>
          </div>
          <h1>Welcome back</h1>
          <p className="lede">Log in to see today's bookings and manage your calendar.</p>
        </aside>

        <section className="form-card">
          <h2>Log in</h2>
          <p className="sub">Use the email you set up your venue with.</p>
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
                onBlur={() => setEmailInvalid(!emailOk(email))}
              />
              <span className="error-msg">Enter a valid email address.</span>
            </div>
            <div className={`field${pwInvalid ? " invalid" : ""}`}>
              <div className="field-head">
                <label htmlFor="password">Password</label>
                <Link to="/forgot-password">Forgot password?</Link>
              </div>
              <div className="pw-row">
                <input
                  type={showPw ? "text" : "password"}
                  id="password"
                  name="password"
                  autoComplete="current-password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  onBlur={() => setPwInvalid(password.trim() === "")}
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
              <span className="error-msg">Enter your password.</span>
            </div>
            {authError && (
              <p className="error-msg" style={{ display: "block", marginBottom: 14 }}>{authError}</p>
            )}
            <button type="submit" className="btn-primary" disabled={submitting}>
              {submitting ? "Logging in…" : "Log in"}
            </button>
          </form>
          <p className="note">
            Founding venues join by invite. If you spoke with our team and don't have an account
            yet, use the link Ryan emailed you.
          </p>
        </section>
      </main>
    </div>
  );
}
