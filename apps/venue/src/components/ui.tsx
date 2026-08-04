// Small Golden Hour UI primitives shared across the venue screens.
import type { ReactNode } from "react";
import { cn } from "@aventure/shared/design";
import type { BookingStatus, PayoutStatus } from "@aventure/shared";

// p-6 sm:p-8, matching StepShell rather than the design system's §4 table.
//
// That table specifies 18px card padding, and §5 immediately after it defines the
// device as 390x844 -- it is a phone spec, and this is a desktop dashboard. The
// onboarding wizard was already built at 24/32px, so the app disagreed with
// itself: the wizard felt right and the dashboard felt cramped. This is the
// dashboard catching up, not a new opinion.
export function Card({ className, children }: { className?: string; children: ReactNode }) {
  return (
    <div className={cn("rounded-lg border border-divider bg-card p-6 shadow-sm sm:p-8", className)}>
      {children}
    </div>
  );
}

export function SectionHeading({ children, action }: { children: ReactNode; action?: ReactNode }) {
  return (
    <div className="mb-4 flex items-center justify-between">
      <h2 className="font-display text-lg font-semibold text-ink">{children}</h2>
      {action}
    </div>
  );
}

const BOOKING_PILL: Record<BookingStatus, { label: string; className: string }> = {
  pending: { label: "Awaiting you", className: "bg-primary/15 text-primary-dark" },
  confirmed: { label: "Confirmed", className: "bg-success/15 text-success" },
  declined: { label: "Declined", className: "bg-muted/15 text-muted-dark" },
  expired: { label: "Expired", className: "bg-muted/15 text-muted-dark" },
  arrived: { label: "Arrived", className: "bg-secondary/15 text-secondary" },
  completed: { label: "Completed", className: "bg-secondary/15 text-secondary" },
  no_show: { label: "No-show", className: "bg-error/15 text-error" },
  cancelled: { label: "Cancelled", className: "bg-muted/15 text-muted-dark" },
};

export function StatusPill({ status }: { status: BookingStatus }) {
  const s = BOOKING_PILL[status];
  return <span className={cn("inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold", s.className)}>{s.label}</span>;
}

const PAYOUT_PILL: Record<PayoutStatus, { label: string; className: string }> = {
  pending: { label: "Pending", className: "bg-primary/15 text-primary-dark" },
  in_transit: { label: "In transit", className: "bg-secondary/15 text-secondary" },
  paid: { label: "Paid", className: "bg-success/15 text-success" },
  failed: { label: "Failed", className: "bg-error/15 text-error" },
};

export function PayoutPill({ status }: { status: PayoutStatus }) {
  const s = PAYOUT_PILL[status];
  return <span className={cn("inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold", s.className)}>{s.label}</span>;
}

// A round monogram chip for roster members.
export function Avatar({ name, color }: { name: string; color: string | null }) {
  const initial = name.trim().charAt(0).toUpperCase() || "?";
  return (
    <span
      className="inline-flex h-8 w-8 items-center justify-center rounded-full text-sm font-semibold text-card"
      style={{ backgroundColor: color ?? "#7A6E68" }}
    >
      {initial}
    </span>
  );
}
