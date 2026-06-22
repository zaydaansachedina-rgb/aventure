interface ChoiceCardProps {
  title: string;
  description: string;
  selected: boolean;
  onSelect: () => void;
}

// Large, plain-language selectable card. Used for the booking-mode branch so a
// non-technical owner picks a real-world option, not a toggle labelled "slots".
export function ChoiceCard({
  title,
  description,
  selected,
  onSelect,
}: ChoiceCardProps) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      onClick={onSelect}
      className={[
        "w-full rounded-lg border bg-card p-4 text-left transition-colors",
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-cream",
        selected
          ? "border-primary ring-2 ring-primary"
          : "border-divider hover:border-primary/50",
      ].join(" ")}
    >
      <span className="block text-base font-semibold text-ink">{title}</span>
      <span className="mt-1 block text-sm text-muted-dark">{description}</span>
    </button>
  );
}
