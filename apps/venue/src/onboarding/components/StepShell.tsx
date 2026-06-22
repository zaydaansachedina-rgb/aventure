import type { ReactNode } from "react";
import { Button } from "@aventure/shared/design";

interface StepShellProps {
  headline: string;
  subline?: string;
  children: ReactNode;
  onBack?: () => void;
  onNext: () => void;
  nextLabel?: string;
  nextDisabled?: boolean;
  submitting?: boolean;
}

// One centered card per step. Back is low-emphasis text on the left, the primary
// CTA is full-width on mobile and auto-width on larger screens.
export function StepShell({
  headline,
  subline,
  children,
  onBack,
  onNext,
  nextLabel = "Continue",
  nextDisabled = false,
  submitting = false,
}: StepShellProps) {
  return (
    <div className="w-full rounded-lg border border-divider bg-card p-6 shadow-sm sm:p-8">
      <h1 className="font-display text-2xl font-semibold text-ink sm:text-3xl">
        {headline}
      </h1>
      {subline ? <p className="mt-2 text-muted-dark">{subline}</p> : null}

      <div className="mt-6 flex flex-col gap-5">{children}</div>

      <div className="mt-8 flex flex-col-reverse items-stretch gap-3 sm:flex-row sm:items-center sm:justify-between">
        {onBack ? (
          <Button variant="ghost" onClick={onBack} disabled={submitting}>
            Back
          </Button>
        ) : (
          <span className="hidden sm:block" />
        )}
        <Button
          size="lg"
          onClick={onNext}
          disabled={nextDisabled || submitting}
          className="w-full sm:w-auto"
        >
          {submitting ? "Saving..." : nextLabel}
        </Button>
      </div>
    </div>
  );
}
