import { StepShell } from "../components/StepShell.js";
import { Field } from "../components/Field.js";
import { isPositiveInt, isPositiveMoney } from "../validation.js";
import type { OnboardingDraft } from "../types.js";
import type { Errors } from "../validation.js";

interface OfferingStepProps {
  draft: OnboardingDraft;
  update: (patch: Partial<OnboardingDraft>) => void;
  errors: Errors;
  onNext: () => void;
  onBack: () => void;
}

export function OfferingStep({
  draft,
  update,
  errors,
  onNext,
  onBack,
}: OfferingStepProps) {
  // Live example so "group price" is unambiguous: it is the whole-group total,
  // not per person, shown against the capacity the owner just entered.
  const showExample =
    isPositiveMoney(draft.groupPrice) && isPositiveInt(draft.capacity);

  return (
    <StepShell
      headline="Add one experience"
      subline="Start with one. You can add more later."
      onBack={onBack}
      onNext={onNext}
    >
      <Field
        label="Experience or package name"
        value={draft.offeringName}
        onChange={(e) => update({ offeringName: e.target.value })}
        error={errors.offeringName}
        autoFocus
      />
      <Field
        label="People per booking"
        hint="The most people you take in one group."
        inputMode="numeric"
        value={draft.capacity}
        onChange={(e) => update({ capacity: e.target.value })}
        error={errors.capacity}
      />
      <Field
        label="How long does it run?"
        hint="In minutes. We use this to block the right amount of time on your calendar."
        inputMode="numeric"
        value={draft.durationMinutes}
        onChange={(e) => update({ durationMinutes: e.target.value })}
        error={errors.durationMinutes}
      />
      <Field
        label="Group price"
        hint="What a whole group pays for this, not per person."
        inputMode="decimal"
        value={draft.groupPrice}
        onChange={(e) => update({ groupPrice: e.target.value })}
        error={errors.groupPrice}
      />
      {showExample ? (
        <p className="rounded-md bg-cream px-3 py-2 text-sm text-muted-dark">
          For example, ${draft.groupPrice} for a group of up to {draft.capacity}.
        </p>
      ) : null}
    </StepShell>
  );
}
