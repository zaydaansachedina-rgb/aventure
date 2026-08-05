import { Button } from "@aventure/shared/design";
import type { OnboardingDraft } from "../types.js";

interface AllSetStepProps {
  draft: OnboardingDraft;
  onViewPayouts: () => void;
  onStartOver: () => void;
  onFinish: () => void;
  finishing?: boolean;
}

export function AllSetStep({
  draft,
  onViewPayouts,
  onStartOver,
  onFinish,
  finishing = false,
}: AllSetStepProps) {
  const name = draft.venueName.trim() || "Your venue";

  return (
    <div className="w-full rounded-lg border border-divider bg-card p-6 text-center shadow-sm sm:p-10">
      <div
        className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-success/15"
        aria-hidden="true"
      >
        <span className="text-2xl font-bold text-success">✓</span>
      </div>
      <h1 className="mt-4 font-display text-3xl font-semibold text-ink">
        {name} is all set
      </h1>
      <p className="mx-auto mt-3 max-w-md text-muted-dark">
        When a crew wants to come, we will email{" "}
        {draft.doorbellEmail || "your doorbell address"}. Tap to accept. That is it.
      </p>

      <div className="mx-auto mt-8 max-w-md rounded-md border border-divider bg-cream p-4 text-left">
        <p className="text-sm font-semibold text-ink">Getting paid</p>
        <p className="mt-1 text-sm text-muted-dark">
          You can connect your bank later, when your first crew comes. Nothing to
          do now.
        </p>
        <div className="mt-3">
          <Button variant="secondary" onClick={onViewPayouts}>
            See how payouts work
          </Button>
        </div>
      </div>

      {/* Finishing is what flips the route guard from needs_onboarding to
          ready: it re-reads the venue row this wizard just created. Doing it on
          submit instead would bounce the owner straight to the dashboard and
          they would never see this screen. */}
      <div className="mt-8 flex flex-col items-center gap-3">
        <Button size="lg" onClick={onFinish} disabled={finishing}>
          {finishing ? "Opening..." : "Go to your dashboard"}
        </Button>
        <Button variant="ghost" onClick={onStartOver}>
          Set up another venue
        </Button>
      </div>
    </div>
  );
}
