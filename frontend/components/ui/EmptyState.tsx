import type { ReactNode } from "react";
import { cn } from "@/lib/cn";
import { MaterialIcon } from "@/components/ui/MaterialIcon";

interface EmptyStateProps {
  /** Material Symbols glyph name shown in the icon badge. */
  icon?: string;
  title: string;
  description?: ReactNode;
  /** Primary action(s) — typically a `<Button>`. */
  action?: ReactNode;
  className?: string;
  /** Tighter spacing for inline/in-panel empty states. */
  compact?: boolean;
}

/**
 * Friendly placeholder for "no data" / "nothing here yet" states.
 * Communicates what's missing and offers a next step.
 */
export function EmptyState({
  icon = "inbox",
  title,
  description,
  action,
  className,
  compact = false,
}: EmptyStateProps) {
  return (
    <div
      className={cn(
        "flex flex-col items-center text-center",
        compact ? "py-stack-lg gap-stack-sm" : "py-margin-desktop gap-stack-md",
        className
      )}
    >
      <span className="flex items-center justify-center rounded-full bg-surface-container size-14 text-on-surface-variant">
        <MaterialIcon name={icon} className="text-[28px]" decorative />
      </span>
      <div className="space-y-unit max-w-sm">
        <h3 className="font-headline-md text-headline-md text-on-surface">
          {title}
        </h3>
        {description ? (
          <p className="font-body-md text-body-md text-on-surface-variant">
            {description}
          </p>
        ) : null}
      </div>
      {action ? <div className="pt-stack-sm">{action}</div> : null}
    </div>
  );
}
