import { StepShell } from "../components/StepShell.js";
import { Field } from "../components/Field.js";
import { ChoiceCard } from "../components/ChoiceCard.js";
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
  const perPerson = draft.pricingMode === "per_person";

  // The live example is the only place the owner sees both numbers multiplied
  // out. It caught the ambiguity that used to live in the price field's hint,
  // and it does more work now that the same box can mean two different things.
  const showExample =
    isPositiveMoney(draft.price) && isPositiveInt(draft.capacity);
  const groupTotal = showExample
    ? (Number(draft.price) * (perPerson ? Number(draft.capacity) : 1)).toLocaleString("en-US", {
        maximumFractionDigits: 2,
      })
    : null;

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

      {/* Asked before the amount on purpose: the answer changes which number
          belongs in the box below. A gym owner and an escape room owner both
          typing "150" mean completely different things. */}
      <fieldset className="flex flex-col gap-2">
        <legend className="mb-2 text-sm font-medium text-ink">How do you charge?</legend>
        <ChoiceCard
          title="Per person"
          description="Each guest pays the same amount. Common for gyms, climbing, and axe throwing."
          selected={perPerson}
          onSelect={() => update({ pricingMode: "per_person" })}
        />
        <ChoiceCard
          title="One price for the group"
          description="The booking costs the same whether four or eight people turn up. Common for escape rooms."
          selected={!perPerson}
          onSelect={() => update({ pricingMode: "per_group" })}
        />
      </fieldset>

      <Field
        label={perPerson ? "Price per person" : "Price for the whole group"}
        hint={
          perPerson
            ? "What one guest pays. We multiply by the group size."
            : "What the whole booking costs, however many people come."
        }
        inputMode="decimal"
        value={draft.price}
        onChange={(e) => update({ price: e.target.value })}
        error={errors.price}
      />
      {showExample ? (
        <p className="rounded-md bg-cream px-4 py-3 text-sm text-muted-dark">
          {perPerson
            ? `For example, $${draft.price} each, so $${groupTotal} for a full group of ${draft.capacity}.`
            : `For example, $${draft.price} for a group of up to ${draft.capacity}.`}
        </p>
      ) : null}
    </StepShell>
  );
}
