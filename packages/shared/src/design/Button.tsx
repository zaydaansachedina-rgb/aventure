import type { ButtonHTMLAttributes } from "react";
import { cn } from "./cn.js";

type Variant = "primary" | "secondary" | "ghost";
type Size = "md" | "lg";

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  size?: Size;
}

// Orange (primary) always uses ink text and a large bold label, never white.
// Ink on orange is ~3.3:1, which passes WCAG AA only for large bold text, so
// the size is baked into the variant, not left to chance.
const variantClasses: Record<Variant, string> = {
  primary: "bg-primary text-ink hover:bg-primary-dark text-lg font-bold",
  secondary:
    "bg-card text-ink border border-divider hover:bg-cream text-base font-semibold",
  ghost: "bg-transparent text-ink/70 hover:text-ink text-base font-medium",
};

// h-11 = 44px minimum touch target.
const sizeClasses: Record<Size, string> = {
  md: "h-11 px-5",
  lg: "h-14 px-7",
};

export function Button({
  variant = "primary",
  size = "md",
  className,
  type = "button",
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      className={cn(
        "inline-flex items-center justify-center rounded-md font-sans transition-colors",
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-cream",
        "disabled:cursor-not-allowed disabled:opacity-50",
        variantClasses[variant],
        sizeClasses[size],
        className,
      )}
      {...props}
    />
  );
}
