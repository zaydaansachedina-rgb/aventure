import { useMemo, useState } from "react";
import type { ReactNode } from "react";
import { ProgressBar } from "./components/ProgressBar.js";
import { WelcomeStep } from "./steps/WelcomeStep.js";
import { BasicsStep } from "./steps/BasicsStep.js";
import { DoorbellStep } from "./steps/DoorbellStep.js";
import { OfferingStep } from "./steps/OfferingStep.js";
import { AvailabilityStep } from "./steps/AvailabilityStep.js";
import { AllSetStep } from "./steps/AllSetStep.js";
import { StripeConnectStub } from "./steps/StripeConnectStub.js";
import { useOnboardingDraft } from "./useOnboardingDraft.js";
import { STEP_KEYS } from "./types.js";
import { validateStep } from "./validation.js";

// Index layout: 0 welcome, 1-4 numbered steps, 5 all-set.
const WELCOME = 0;
const FIRST_STEP = 1;
const LAST_STEP = 4;
const ALL_SET = 5;

// Concierge mode: an Aventure staff member fills this in on a venue's behalf.
// Detected from ?mode=operator so the same wizard serves both operators.
function detectOperatorVenue(): string | null {
  if (typeof window === "undefined") return null;
  const params = new URLSearchParams(window.location.search);
  if (params.get("mode") !== "operator") return null;
  return params.get("venue") ?? "this venue";
}

export function OnboardingWizard() {
  const { draft, update, stepIndex, setStepIndex, hadSavedDraft, reset } =
    useOnboardingDraft();
  const [showErrors, setShowErrors] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [showPayouts, setShowPayouts] = useState(false);
  const [resumeDismissed, setResumeDismissed] = useState(false);
  const operatorVenue = useMemo(detectOperatorVenue, []);

  const stepKey =
    stepIndex >= FIRST_STEP && stepIndex <= LAST_STEP
      ? STEP_KEYS[stepIndex - 1]
      : null;

  const errors =
    showErrors && stepKey ? validateStep(stepKey, draft) : {};

  function goTo(index: number) {
    setShowErrors(false);
    setStepIndex(index);
  }

  function handleNext() {
    if (stepIndex === WELCOME) {
      goTo(FIRST_STEP);
      return;
    }
    if (!stepKey) return;

    const stepErrors = validateStep(stepKey, draft);
    if (Object.keys(stepErrors).length > 0) {
      setShowErrors(true);
      return;
    }

    if (stepIndex === LAST_STEP) {
      submit();
      return;
    }
    goTo(stepIndex + 1);
  }

  function handleBack() {
    if (stepIndex > WELCOME) goTo(stepIndex - 1);
  }

  // Stub for the transactional draft -> canonical promotion. A real build posts
  // the draft and creates venue + offering + availability rows atomically.
  function submit() {
    setSubmitting(true);
    window.setTimeout(() => {
      setSubmitting(false);
      setShowErrors(false);
      setStepIndex(ALL_SET);
    }, 600);
  }

  function startOver() {
    reset();
    setShowPayouts(false);
    setShowErrors(false);
  }

  if (showPayouts) {
    return (
      <Page center>
        <StripeConnectStub onBack={() => setShowPayouts(false)} />
      </Page>
    );
  }

  if (stepIndex === WELCOME) {
    return (
      <Page center>
        <WelcomeStep onNext={handleNext} />
      </Page>
    );
  }

  if (stepIndex === ALL_SET) {
    return (
      <Page center>
        <AllSetStep
          draft={draft}
          onViewPayouts={() => setShowPayouts(true)}
          onStartOver={startOver}
        />
      </Page>
    );
  }

  const showResumeBanner =
    hadSavedDraft && !resumeDismissed && stepIndex > WELCOME && stepIndex < ALL_SET;

  return (
    <Page>
      {operatorVenue ? (
        <Banner tone="operator">
          You are setting up {operatorVenue} for them. They can finish or edit it
          later from the link you send.
        </Banner>
      ) : null}

      {showResumeBanner ? (
        <Banner tone="resume" onDismiss={() => setResumeDismissed(true)}>
          Welcome back. We saved your progress, so you can pick up where you left
          off.
        </Banner>
      ) : null}

      {stepKey ? (
        <div className="mb-5">
          <ProgressBar current={stepIndex} total={LAST_STEP} />
        </div>
      ) : null}

      {stepIndex === 1 ? (
        <BasicsStep
          draft={draft}
          update={update}
          errors={errors}
          onNext={handleNext}
          onBack={handleBack}
        />
      ) : null}

      {stepIndex === 2 ? (
        <DoorbellStep
          draft={draft}
          update={update}
          errors={errors}
          onNext={handleNext}
          onBack={handleBack}
        />
      ) : null}

      {stepIndex === 3 ? (
        <OfferingStep
          draft={draft}
          update={update}
          errors={errors}
          onNext={handleNext}
          onBack={handleBack}
        />
      ) : null}

      {stepIndex === 4 ? (
        <AvailabilityStep
          draft={draft}
          update={update}
          errors={errors}
          onNext={handleNext}
          onBack={handleBack}
          submitting={submitting}
        />
      ) : null}
    </Page>
  );
}

function Page({
  children,
  center = false,
}: {
  children: ReactNode;
  center?: boolean;
}) {
  // Short bookend screens (welcome, all-set, payouts) center vertically so they
  // do not float at the top of a tall viewport. The numbered steps stay
  // top-aligned so the CTA does not jump as step height changes.
  return (
    <main
      className={[
        "min-h-screen bg-cream px-4 py-10 font-sans text-ink",
        center ? "flex items-center justify-center" : "",
      ].join(" ")}
    >
      <div className="mx-auto w-full max-w-xl">{children}</div>
    </main>
  );
}

function Banner({
  tone,
  children,
  onDismiss,
}: {
  tone: "operator" | "resume";
  children: ReactNode;
  onDismiss?: () => void;
}) {
  const toneClass =
    tone === "operator"
      ? "border-secondary/40 bg-secondary/10"
      : "border-primary/40 bg-primary/10";
  return (
    <div
      className={`mb-5 flex items-start justify-between gap-3 rounded-md border ${toneClass} p-3`}
    >
      <p className="text-sm text-ink">{children}</p>
      {onDismiss ? (
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Dismiss"
          className="shrink-0 rounded px-1 text-sm font-medium text-muted-dark hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
        >
          Dismiss
        </button>
      ) : null}
    </div>
  );
}
