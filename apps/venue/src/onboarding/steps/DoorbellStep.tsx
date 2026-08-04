// Step 2: where booking requests land.
//
// This step used to collect a phone number and gate on a verification that did
// not exist. "Send a test text" set a boolean. "Yes, it works" set another one.
// No message was ever sent, by design -- the comment called it a simulated
// round-trip "so the gating flow is real even without the backend" -- and the
// result was written to a column the settings screen then read back as proof.
// An owner could not have known their doorbell was untested, because the wizard
// had told them it was tested.
//
// Delivery is email now (buying an SMS number needs government ID verification),
// and email is a thing this project can genuinely send: Resend is wired up and
// dispatch-pings has been delivering since 2026-08-08. So the honest version of
// this screen is short. Take the address, check its shape, say plainly what will
// arrive and that nothing has been sent to it yet.
//
// No claim of verification. venues.doorbell_verified stays false and is outside
// the owner's update grant on purpose: only something that actually delivered
// may flip it.
import { StepShell } from "../components/StepShell.js";
import { Field } from "../components/Field.js";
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
  return (
    <StepShell
      headline="Where should we email you?"
      subline="This is your doorbell. When a crew wants to come, we email this address and you tap to accept or decline."
      onBack={onBack}
      onNext={onNext}
    >
      <Field
        label="Email for booking requests"
        hint="Use the address someone actually watches during opening hours, not a personal inbox."
        type="email"
        value={draft.doorbellEmail}
        onChange={(e) => update({ doorbellEmail: e.target.value })}
        error={errors.doorbellEmail}
        autoFocus
      />

      <div className="rounded-md border border-divider bg-cream p-4">
        <p className="text-sm text-ink">
          A booking request gives you a set window to answer. If nobody answers,
          it moves to the next venue, so it is worth pointing this at a shared
          inbox rather than one person.
        </p>
        <p className="mt-2 text-sm text-muted-dark">
          We have not sent anything to this address yet. You can send yourself a
          test from Settings once you are set up.
        </p>
      </div>
    </StepShell>
  );
}
