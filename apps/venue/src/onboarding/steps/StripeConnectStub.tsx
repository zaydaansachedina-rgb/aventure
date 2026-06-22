import { Button } from "@aventure/shared/design";

interface StripeConnectStubProps {
  onBack: () => void;
}

// Placeholder only. Stripe Connect is deferred out of onboarding to the
// first-payout moment (see the design doc). This screen stands in for that flow
// and intentionally does nothing yet.
export function StripeConnectStub({ onBack }: StripeConnectStubProps) {
  return (
    <div className="w-full rounded-lg border border-divider bg-card p-6 shadow-sm sm:p-8">
      <span className="inline-block rounded-full border border-divider bg-cream px-3 py-1 text-xs font-semibold uppercase tracking-wide text-muted-dark">
        Placeholder
      </span>
      <h1 className="mt-4 font-display text-2xl font-semibold text-ink sm:text-3xl">
        Get paid
      </h1>
      <p className="mt-3 text-muted-dark">
        When your first crew comes, we will help you connect your bank through
        Stripe so your payout lands automatically. There is nothing to do now.
      </p>

      <div className="mt-6 rounded-md border border-dashed border-divider bg-cream p-4">
        <p className="text-sm text-muted-dark">
          Stripe Connect onboarding will appear here. Not wired up yet.
        </p>
      </div>

      <div className="mt-8 flex flex-col-reverse gap-3 sm:flex-row sm:justify-between">
        <Button variant="ghost" onClick={onBack} className="w-full sm:w-auto">
          Back
        </Button>
        <Button
          size="lg"
          disabled
          className="w-full sm:w-auto"
          title="Available at first payout"
        >
          Connect bank (later)
        </Button>
      </div>
    </div>
  );
}
