import { useState } from "react";
import { Button } from "@aventure/shared/design";
import { StepShell } from "../components/StepShell.js";
import { Field } from "../components/Field.js";
import { isLikelyPhone } from "../validation.js";
import type { OnboardingDraft } from "../types.js";
import type { Errors } from "../validation.js";

interface DoorbellStepProps {
  draft: OnboardingDraft;
  update: (patch: Partial<OnboardingDraft>) => void;
  errors: Errors;
  onNext: () => void;
  onBack: () => void;
}

export function DoorbellStep({
  draft,
  update,
  errors,
  onNext,
  onBack,
}: DoorbellStepProps) {
  const [sent, setSent] = useState(false);
  const phoneReady = isLikelyPhone(draft.doorbellPhone);

  // Stub: a real build sends an SMS and confirms a reply or a code. Here the
  // round-trip is simulated so the gating flow is real even without the backend.
  function sendTestText() {
    setSent(true);
  }

  function confirmReceived() {
    update({ doorbellVerified: true });
  }

  return (
    <StepShell
      headline="Where should we text you?"
      subline="This is your doorbell. When a crew wants to come, we text this number and you tap to accept."
      onBack={onBack}
      onNext={onNext}
      nextDisabled={!draft.doorbellVerified}
    >
      <Field
        label="Mobile number for booking texts"
        hint="Only used for booking alerts. No marketing, ever."
        type="tel"
        value={draft.doorbellPhone}
        onChange={(e) =>
          // Changing the number invalidates a prior verification.
          update({ doorbellPhone: e.target.value, doorbellVerified: false })
        }
        error={errors.doorbellPhone}
        autoFocus
      />

      <div className="rounded-md border border-divider bg-cream p-4">
        {draft.doorbellVerified ? (
          <p className="text-sm font-medium text-success">
            Verified. Your doorbell is working.
          </p>
        ) : !sent ? (
          <div className="flex flex-col gap-3">
            <p className="text-sm text-muted-dark">
              Let us send a test text so you know the doorbell works.
            </p>
            <Button
              variant="secondary"
              onClick={sendTestText}
              disabled={!phoneReady}
              className="w-full sm:w-auto"
            >
              Send a test text
            </Button>
          </div>
        ) : (
          <div className="flex flex-col gap-3">
            <p className="text-sm text-ink">Did the test text arrive?</p>
            <div className="flex flex-col gap-2 sm:flex-row">
              <Button
                variant="secondary"
                onClick={confirmReceived}
                className="w-full sm:w-auto"
              >
                Yes, it works
              </Button>
              <Button
                variant="ghost"
                onClick={() => setSent(false)}
                className="w-full sm:w-auto"
              >
                Send it again
              </Button>
            </div>
          </div>
        )}
        {errors.doorbellVerified && !draft.doorbellVerified ? (
          <p className="mt-2 text-sm font-medium text-error">
            {errors.doorbellVerified}
          </p>
        ) : null}
      </div>
    </StepShell>
  );
}
