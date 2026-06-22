import { Button } from "@aventure/shared/design";

interface WelcomeStepProps {
  onNext: () => void;
}

export function WelcomeStep({ onNext }: WelcomeStepProps) {
  return (
    <div className="w-full rounded-lg border border-divider bg-card p-6 text-center shadow-sm sm:p-10">
      <p className="text-sm font-semibold uppercase tracking-wide text-secondary">
        Aventure for venues
      </p>
      <h1 className="mt-3 font-display text-3xl font-semibold text-ink sm:text-4xl">
        You pay nothing until we bring you a paying group.
      </h1>
      <p className="mx-auto mt-4 max-w-md text-muted-dark">
        Set up your venue to start getting crews. It takes about 2 minutes, and
        you can connect your bank later, once you have a booking.
      </p>
      <div className="mt-8 flex justify-center">
        <Button size="lg" onClick={onNext} className="w-full sm:w-auto">
          Get started
        </Button>
      </div>
    </div>
  );
}
