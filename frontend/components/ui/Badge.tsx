import type { HTMLAttributes, ReactNode } from "react";
import { cn } from "@/lib/cn";

export type BadgeTone =
  | "neutral"
  | "primary"
  | "secondary"
  | "success"
  | "warning"
  | "danger";

type BadgeSize = "sm" | "md";

const tones: Record<BadgeTone, string> = {
  neutral: "bg-surface-container text-on-surface-variant",
  primary: "bg-primary-fixed text-on-primary-fixed-variant",
  secondary: "bg-secondary-container text-on-secondary-container",
  success: "bg-tertiary-fixed text-on-tertiary-fixed-variant",
  warning: "bg-tertiary-container text-on-tertiary",
  danger: "bg-error-container text-on-error-container",
};

const sizes: Record<BadgeSize, string> = {
  sm: "px-2 py-0.5 text-label-sm font-label-sm",
  md: "px-2.5 py-1 text-label-sm font-label-sm",
};

interface BadgeProps extends HTMLAttributes<HTMLSpanElement> {
  tone?: BadgeTone;
  size?: BadgeSize;
  children: ReactNode;
}

/**
 * Compact status / category pill. Semantic, theme-aware tones only —
 * never hardcode colors at the call site.
 */
export function Badge({
  tone = "neutral",
  size = "md",
  className,
  children,
  ...rest
}: BadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full whitespace-nowrap",
        tones[tone],
        sizes[size],
        className
      )}
      {...rest}
    >
      {children}
    </span>
  );
}
