import type { ReactNode } from "react";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { AppShell } from "./app/AppShell.js";
import { useAsync } from "./lib/useAsync.js";
import { getVenue, getLiveRequest } from "./data/repo.js";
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

export function App() {
  return (
    <BrowserRouter>
      <Routes>
        {/* The doorbell (V7) opens full-screen from an SMS link — no nav chrome. */}
        <Route path="/requests/:id" element={<BookingRequestScreen />} />

        {/* Onboarding wizard (done once). */}
        <Route path="/onboarding" element={<OnboardingWizard />} />

        {/* Authenticated app. */}
        <Route path="/" element={<Shell><DashboardScreen /></Shell>} />
        <Route path="/calendar" element={<Shell><CalendarScreen /></Shell>} />
        <Route path="/earnings" element={<Shell><EarningsScreen /></Shell>} />
        <Route path="/settings" element={<Shell><SettingsScreen /></Shell>} />
        <Route path="/bookings/:id" element={<Shell><BookingDetailScreen /></Shell>} />
      </Routes>
    </BrowserRouter>
  );
}
