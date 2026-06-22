interface ProgressBarProps {
  current: number; // 1-based
  total: number;
}

// Orange fill on a divider track. Rendered on the numbered steps only, never on
// the welcome or all-set bookends.
export function ProgressBar({ current, total }: ProgressBarProps) {
  const pct = Math.round((current / total) * 100);
  return (
    <div className="flex flex-col gap-2">
      <p className="text-sm font-medium text-muted-dark">
        Step {current} of {total}
      </p>
      <div
        className="h-1.5 w-full overflow-hidden rounded-full bg-divider"
        role="progressbar"
        aria-valuenow={current}
        aria-valuemin={1}
        aria-valuemax={total}
        aria-label={`Step ${current} of ${total}`}
      >
        <div
          className="h-full rounded-full bg-primary transition-all"
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );
}
