import { Button } from "@aventure/shared/design";
import { StepShell } from "../components/StepShell.js";
import { Field } from "../components/Field.js";
import { ChoiceCard } from "../components/ChoiceCard.js";
import { DAYS, type OnboardingDraft } from "../types.js";
import type { Errors } from "../validation.js";

interface AvailabilityStepProps {
  draft: OnboardingDraft;
  update: (patch: Partial<OnboardingDraft>) => void;
  errors: Errors;
  onNext: () => void;
  onBack: () => void;
  submitting?: boolean;
}

export function AvailabilityStep({
  draft,
  update,
  errors,
  onNext,
  onBack,
  submitting = false,
}: AvailabilityStepProps) {
  function setStartTime(index: number, value: string) {
    const next = [...draft.slotStartTimes];
    next[index] = value;
    update({ slotStartTimes: next });
  }

  function addSlot() {
    update({ slotStartTimes: [...draft.slotStartTimes, ""] });
  }

  function removeSlot(index: number) {
    const next = draft.slotStartTimes.filter((_, i) => i !== index);
    update({ slotStartTimes: next.length ? next : [""] });
  }

  return (
    <StepShell
      headline="How do you take bookings?"
      subline="Pick the one that sounds like your place."
      onBack={onBack}
      onNext={onNext}
      nextLabel="Finish setup"
      submitting={submitting}
    >
      <div className="flex flex-col gap-3">
        <ChoiceCard
          title="Set times"
          description="Fixed start times, like escape rooms or classes."
          selected={draft.bookingMode === "slots"}
          onSelect={() => update({ bookingMode: "slots" })}
        />
        <ChoiceCard
          title="Open hours"
          description="Drop in any time while you are open, like an arcade."
          selected={draft.bookingMode === "hours"}
          onSelect={() => update({ bookingMode: "hours" })}
        />
        {errors.bookingMode ? (
          <p className="text-sm font-medium text-error">{errors.bookingMode}</p>
        ) : null}
      </div>

      {draft.bookingMode ? (
        <div className="flex flex-col gap-6 border-t border-divider pt-6">
          {/* Days and hours apply to both modes: availability_hours is the
              baseline the matcher books against, and fixed slots sit inside it.
              A day left off simply has no row, which is how "closed" is stored. */}
          <div className="flex flex-col gap-2">
            <span className="text-sm font-medium text-ink">Days you are open</span>
            <div className="flex flex-wrap gap-2">
              {DAYS.map(({ key, label }) => {
                const on = draft.openDays.includes(key);
                return (
                  <button
                    key={key}
                    type="button"
                    aria-pressed={on}
                    onClick={() =>
                      update({
                        openDays: on
                          ? draft.openDays.filter((d) => d !== key)
                          : [...draft.openDays, key],
                      })
                    }
                    className={[
                      "h-11 min-w-[3.25rem] rounded-md border px-3 text-sm font-medium",
                      "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary",
                      "focus-visible:ring-offset-1 focus-visible:ring-offset-cream",
                      on
                        ? "border-primary bg-primary text-ink"
                        : "border-divider bg-card text-muted-dark hover:border-muted-dark",
                    ].join(" ")}
                  >
                    {label}
                  </button>
                );
              })}
            </div>
            {errors.openDays ? (
              <p className="text-sm font-medium text-error">{errors.openDays}</p>
            ) : null}
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Field
              label="Opening time"
              type="time"
              value={draft.openTime}
              onChange={(e) => update({ openTime: e.target.value })}
              error={errors.openTime}
            />
            <Field
              label="Closing time"
              type="time"
              value={draft.closeTime}
              onChange={(e) => update({ closeTime: e.target.value })}
              error={errors.closeTime}
            />
          </div>

          {draft.bookingMode === "hours" ? (
            <Field
              label="Most separate bookings in one night"
              hint="Count groups, not guests. A party of eight is one booking."
              inputMode="numeric"
              value={draft.maxGroupsPerNight}
              onChange={(e) => update({ maxGroupsPerNight: e.target.value })}
              error={errors.maxGroupsPerNight}
            />
          ) : null}
        </div>
      ) : null}

      {draft.bookingMode === "slots" ? (
        <div className="flex flex-col gap-6 border-t border-divider pt-6">
          <div className="flex flex-col gap-3">
            <span className="text-sm font-medium text-ink">Start times</span>
            {draft.slotStartTimes.map((time, i) => (
              <div key={i} className="flex items-center gap-2">
                <input
                  aria-label={`Start time ${i + 1}`}
                  type="time"
                  value={time}
                  onChange={(e) => setStartTime(i, e.target.value)}
                  className="h-12 flex-1 rounded-md border border-divider bg-card px-3.5 text-base text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-1 focus-visible:ring-offset-cream"
                />
                {draft.slotStartTimes.length > 1 ? (
                  <Button
                    variant="ghost"
                    onClick={() => removeSlot(i)}
                    aria-label={`Remove start time ${i + 1}`}
                  >
                    Remove
                  </Button>
                ) : null}
              </div>
            ))}
            {errors.slotStartTimes ? (
              <p className="text-sm font-medium text-error">
                {errors.slotStartTimes}
              </p>
            ) : null}
            <div>
              <Button variant="secondary" onClick={addSlot}>
                Add another time
              </Button>
            </div>
          </div>
          {/* Slot length is the offering's duration, captured on the previous
              step. Asking twice invites two different answers for one column. */}
          {draft.durationMinutes ? (
            <p className="rounded-md bg-cream px-3 py-2 text-sm text-muted-dark">
              Each slot runs {draft.durationMinutes} minutes, from what you set on
              the last step.
            </p>
          ) : null}
        </div>
      ) : null}
    </StepShell>
  );
}
