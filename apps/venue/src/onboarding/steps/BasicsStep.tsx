import { StepShell } from "../components/StepShell.js";
import { Field } from "../components/Field.js";
import { SelectField } from "../components/SelectField.js";
import { VENUE_TYPE_OPTIONS, needsVenueTypeOther, type OnboardingDraft } from "../types.js";
import type { Errors } from "../validation.js";

interface BasicsStepProps {
  draft: OnboardingDraft;
  update: (patch: Partial<OnboardingDraft>) => void;
  errors: Errors;
  onNext: () => void;
  onBack: () => void;
}

export function BasicsStep({ draft, update, errors, onNext, onBack }: BasicsStepProps) {
  return (
    <StepShell
      headline="Tell us about your venue"
      subline="The basics, so crews know where they are going."
      onBack={onBack}
      onNext={onNext}
    >
      <Field
        label="Venue name"
        value={draft.venueName}
        onChange={(e) => update({ venueName: e.target.value })}
        error={errors.venueName}
        autoFocus
      />
      <SelectField
        label="What kind of place is this?"
        value={draft.venueTypeId}
        onChange={(v) => update({ venueTypeId: v })}
        options={VENUE_TYPE_OPTIONS.map((o) => ({ value: o.id, label: o.label }))}
        error={errors.venueTypeId}
      />
      {needsVenueTypeOther(draft) ? (
        <Field
          label="What kind of place is it?"
          hint="A few words is plenty, like indoor karting or a pottery studio."
          value={draft.venueTypeOther}
          onChange={(e) => update({ venueTypeOther: e.target.value })}
          error={errors.venueTypeOther}
        />
      ) : null}
      <Field
        label="Address"
        value={draft.address}
        onChange={(e) => update({ address: e.target.value })}
        error={errors.address}
      />
      <Field
        label="Contact name"
        value={draft.contactName}
        onChange={(e) => update({ contactName: e.target.value })}
        error={errors.contactName}
      />
      <Field
        label="Email or mobile"
        hint="We use this to save your spot so you can finish later from any device."
        value={draft.contactIdentifier}
        onChange={(e) => update({ contactIdentifier: e.target.value })}
        error={errors.contactIdentifier}
      />
    </StepShell>
  );
}
