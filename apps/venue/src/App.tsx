import type { ReactNode } from "react";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { AppShell } from "./app/AppShell.js";
import { SessionProvider, useSession } from "./lib/session.js";

// Auth (V0a/b/c)
import { SignupScreen } from "./screens/auth/SignupScreen.js";
import { LoginScreen } from "./screens/auth/LoginScreen.js";
import { ForgotPasswordScreen } from "./screens/auth/ForgotPasswordScreen.js";

// Onboarding (V1–V4)
import { BasicsScreen } from "./screens/onboarding/BasicsScreen.js";
import { OfferingsScreen } from "./screens/onboarding/OfferingsScreen.js";
import { AvailabilityScreen } from "./screens/onboarding/AvailabilityScreen.js";
import { DoneScreen } from "./screens/onboarding/DoneScreen.js";

// Authenticated app (V5–V10)
import { DashboardScreen } from "./screens/dashboard/DashboardScreen.js";
import { CalendarScreen } from "./screens/calendar/CalendarScreen.js";
import { BookingRequestScreen } from "./screens/booking-request/BookingRequestScreen.js";
import { BookingDetailScreen } from "./screens/booking-detail/BookingDetailScreen.js";
import { EarningsScreen } from "./screens/earnings/EarningsScreen.js";
import { SettingsScreen } from "./screens/settings/SettingsScreen.js";

// Gate: no session -> bounce to login. Waits for the initial getSession() so we
// don't flash the login screen for an already-signed-in owner on refresh.
function RequireAuth({ children }: { children: ReactNode }) {
  const { session, loading } = useSession();
  if (loading) return null;
  if (!session) return <Navigate to="/login" replace />;
  return <>{children}</>;
}

// Wraps the authenticated daily-use screens in the left-nav shell.
function Shell({ children, mainMaxWidth }: { children: ReactNode; mainMaxWidth?: number }) {
  return (
    <RequireAuth>
      <AppShell mainMaxWidth={mainMaxWidth}>{children}</AppShell>
    </RequireAuth>
  );
}

export function App() {
  return (
    <SessionProvider>
      <BrowserRouter>
        <Routes>
          {/* Auth (V0a/b/c) — full-screen, no app shell. */}
          <Route path="/signup" element={<SignupScreen />} />
          <Route path="/login" element={<LoginScreen />} />
          <Route path="/forgot-password" element={<ForgotPasswordScreen />} />

          {/* Onboarding (V1–V4) — full-screen, no app shell. */}
          <Route path="/onboarding/basics" element={<BasicsScreen />} />
          <Route path="/onboarding/offerings" element={<OfferingsScreen />} />
          <Route path="/onboarding/availability" element={<AvailabilityScreen />} />
          <Route path="/onboarding/done" element={<DoneScreen />} />

          {/* Booking request (V7) — the doorbell, full-screen, but owner-only. */}
          <Route path="/requests/:id" element={<RequireAuth><BookingRequestScreen /></RequireAuth>} />

          {/* Authenticated app (V5, V6, V8, V9, V10). */}
          <Route path="/" element={<Shell><DashboardScreen /></Shell>} />
          <Route path="/calendar" element={<Shell mainMaxWidth={1320}><CalendarScreen /></Shell>} />
          <Route path="/bookings/:id" element={<Shell mainMaxWidth={980}><BookingDetailScreen /></Shell>} />
          <Route path="/earnings" element={<Shell mainMaxWidth={1180}><EarningsScreen /></Shell>} />
          <Route path="/settings" element={<Shell><SettingsScreen /></Shell>} />
        </Routes>
      </BrowserRouter>
    </SessionProvider>
  );
}
