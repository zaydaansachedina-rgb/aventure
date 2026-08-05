import { useId } from "react";
import type { InputHTMLAttributes } from "react";

interface FieldProps extends InputHTMLAttributes<HTMLInputElement> {
  label: string;
  hint?: string;
  error?: string;
}

// Persistent label (never placeholder-only), visible focus ring, error text in a
// dark readable color on cream.
//
// Label, INPUT, then hint. The hint used to sit between the label and the input,
// which pushed the input down by the height of the hint. In any side-by-side
// pair where only one field has a hint, the two inputs then landed at different
// heights: measured at 28px apart on the settings screen, between "Contact name"
// and "Doorbell SMS number". A row of controls that does not line up reads as
// carelessness on the screen where a venue types their real details.
//
// Putting the hint under the input fixes it structurally rather than per-layout,
// and matches what Material, Polaris and Carbon all do with helper text.
//
// Hint and error share one slot, error winning. Stacking both would reintroduce
// a variable-height tail and undo the alignment the moment a field fails
// validation, which is exactly when the form is hardest to read.
export function Field({ label, hint, error, id, ...props }: FieldProps) {
  const autoId = useId();
  const fieldId = id ?? autoId;
  const errorId = `${fieldId}-error`;
  const hintId = `${fieldId}-hint`;

  return (
    // gap-2 (8px), the "tight" step of the scale. 6px read as the label being
    // stuck to its input rather than paired with it.
    <div className="flex flex-col gap-2">
      <label htmlFor={fieldId} className="text-sm font-medium text-ink">
        {label}
      </label>
      <input
        id={fieldId}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? errorId : hint ? hintId : undefined}
        className="h-12 rounded-md border border-divider bg-card px-4 text-base text-ink placeholder:text-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-1 focus-visible:ring-offset-cream"
        {...props}
      />
      {error ? (
        <p id={errorId} className="text-sm font-medium text-error">
          {error}
        </p>
      ) : hint ? (
        <p id={hintId} className="text-sm text-muted-dark">
          {hint}
        </p>
      ) : null}
    </div>
  );
}
