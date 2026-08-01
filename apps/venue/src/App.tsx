import type { ReactNode } from "react";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { AppShell } from "./app/AppShell.js";
import { useAsync } from "./lib/useAsync.js";
import { getVenue, getLiveRequest } from "./data/repo.js";
import { AuthProvider, useAuth } from "./lib/auth/AuthProvider.js";
import { LoginScreen } from "./screens/auth/LoginScreen.js";
import { OnboardingWizard } from "./onboarding/OnboardingWizard.js";
import { DashboardScreen } from "./screens/dashboard/DashboardScreen.js";
import { CalendarScreen } from "./screens/calendar/CalendarScreen.js";
import { EarningsScreen } from "./screens/earnings/EarningsScreen.js";
import { SettingsScreen } from "./screens/settings/SettingsScreen.js";
import { BookingDetailScreen } from "./screens/booking-detail/BookingDetailScreen.js";
import { BookingRequestScreen } from "./screens/booking-request/BookingRequestScreen.js";

// Wraps the authenticated daily-use screens in the left-nav shell.
function Shell({ children }: { children: ReactNode }) {
  const venue = useAsync(getVenue, []);
  const request = useAsync(getLiveRequest, []);
  return (
    <AppShell
      venueName={venue.data?.name ?? "Your venue"}
      isFounding={venue.data?.isFounding ?? false}
      pendingRequestId={request.data?.id ?? null}
    >
      {children}
    </AppShell>
  );
}

// Held while the session is read from storage. Without it, a cold start paints
// the dashboard for a frame before the guard redirects, which reads as a flash
// of someone else's data.
function Booting() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-cream font-sans">
      <p className="text-sm text-muted-dark">Loading...</p>
    </main>
  );
}

function Routed() {
  const { status } = useAuth();
  if (status === "loading") return <Booting />;

  return (
    <Routes>
      {/* The doorbell (V7) opens full-screen from an SMS link, no nav chrome.
          Public by design: it authenticates with a signed token in the URL, not
          a session, so a front-desk phone can answer inside a response window
          as short as 10 minutes. See AuthProvider's PUBLIC_PREFIXES. */}
      <Route path="/requests/:id" element={<BookingRequestScreen />} />

      <Route path="/login" element={<LoginScreen />} />

      {/* Onboarding wizard (done once). */}
      <Route path="/onboarding" element={<OnboardingWizard />} />

      {/* Authenticated app. */}
      <Route path="/" element={<Shell><DashboardScreen /></Shell>} />
      <Route path="/calendar" element={<Shell><CalendarScreen /></Shell>} />
      <Route path="/earnings" element={<Shell><EarningsScreen /></Shell>} />
      <Route path="/settings" element={<Shell><SettingsScreen /></Shell>} />
      <Route path="/bookings/:id" element={<Shell><BookingDetailScreen /></Shell>} />
    </Routes>
  );
}

export function App() {
  return (
    <BrowserRouter>
      {/* Inside the router: the guard needs useLocation/useNavigate. */}
      <AuthProvider>
        <Routed />
      </AuthProvider>
    </BrowserRouter>
  );
}
