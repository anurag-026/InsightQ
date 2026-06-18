import { cn } from "@/lib/cn";
import { VisuallyHidden } from "@/components/ui/VisuallyHidden";

type SpinnerSize = "sm" | "md" | "lg";

const sizes: Record<SpinnerSize, string> = {
  sm: "size-4 border-2",
  md: "size-6 border-2",
  lg: "size-9 border-[3px]",
};

interface SpinnerProps {
  size?: SpinnerSize;
  className?: string;
  /**
   * Accessible label announced to screen readers. Pass `null` for a purely
   * decorative spinner (e.g. inside a button that already has a label).
   */
  label?: string | null;
}

/**
 * Indeterminate loading indicator. Uses `currentColor`, so it inherits the
 * text color of its context — drop it anywhere and it just works.
 */
export function Spinner({ size = "md", className, label = "Loading" }: SpinnerProps) {
  return (
    <span
      role={label ? "status" : undefined}
      aria-hidden={label ? undefined : true}
      className={cn(
        "inline-block shrink-0 animate-spin rounded-full border-current border-r-transparent align-[-0.125em]",
        sizes[size],
        className
      )}
    >
      {label ? <VisuallyHidden>{label}</VisuallyHidden> : null}
    </span>
  );
}
