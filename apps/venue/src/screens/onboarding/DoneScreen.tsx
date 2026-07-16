import { Link } from "react-router-dom";
import "./done.css";

// V4 — You're all set. Ported from design/screens/venue-onboarding-done/index.html.
// Static confirmation; CTA lands on the dashboard (V5).
const Check = ({ size }: { size: number }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><path d="M20 6L9 17l-5-5" /></svg>
);

export function DoneScreen() {
  return (
    <div className="scr-onb4">
      <main className="shell">
        <aside className="context">
          <div className="wordmark">
            <span className="name">Aventure</span>
            <span className="tag">for venues</span>
          </div>
          <h1>You're all set</h1>
          <p className="lede">Your venue is live and ready for its first crew. From here, bookings come to you.</p>
          <ol className="stepper" aria-label="Onboarding progress">
            <li className="done"><span className="dot"><Check size={12} /></span>Basics</li>
            <li className="done"><span className="dot"><Check size={12} /></span>Offerings</li>
            <li className="done"><span className="dot"><Check size={12} /></span>Availability</li>
            <li className="active"><span className="dot">4</span>Done</li>
          </ol>
        </aside>

        <section className="form-card">
          <div className="success-mark" aria-hidden="true">
            <svg width="34" height="34" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round"><path d="M20 6L9 17l-5-5" /></svg>
          </div>

          <h2>Your venue is ready</h2>
          <p className="sub">Nothing else to do today. Here's how a booking will reach you.</p>

          <p className="doorbell-line">When a crew wants to come, we'll text you. Tap to accept. That's it.</p>

          <ul className="recap" aria-label="What's set up">
            <li>
              <span className="check" aria-hidden="true"><Check size={13} /></span>
              <span className="label"><strong>Account and basics</strong><span className="detail">Your venue is on the map.</span></span>
            </li>
            <li>
              <span className="check" aria-hidden="true"><Check size={13} /></span>
              <span className="label"><strong>Offerings and prices</strong><span className="detail">Crews see what you do and what it costs.</span></span>
            </li>
            <li>
              <span className="check" aria-hidden="true"><Check size={13} /></span>
              <span className="label"><strong>Availability</strong><span className="detail">We only send bookings for times you're open.</span></span>
            </li>
          </ul>

          <p className="reassure">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="M20 6L9 17l-5-5" /></svg>
            Zero fees until we're actually sending you paying groups. As a founding venue, you keep every dollar of your first bookings.
          </p>

          <Link className="btn-primary" to="/">Go to your dashboard</Link>
        </section>
      </main>
    </div>
  );
}
