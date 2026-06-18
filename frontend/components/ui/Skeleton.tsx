import type { CSSProperties } from "react";
import { cn } from "@/lib/cn";

type SkeletonVariant = "text" | "rect" | "circle";

const variants: Record<SkeletonVariant, string> = {
  text: "rounded h-[1em]",
  rect: "rounded-lg",
  circle: "rounded-full",
};

interface SkeletonProps {
  variant?: SkeletonVariant;
  className?: string;
  /** Convenience for width (any CSS length). Overridable via className. */
  width?: string | number;
  /** Convenience for height (any CSS length). Overridable via className. */
  height?: string | number;
  style?: CSSProperties;
}

/**
 * Placeholder block for loading states. Always `aria-hidden` — wrap the
 * loading region in an element with `aria-busy="true"` and an
 * `aria-live`/label so screen readers announce loading once, not per block.
 */
export function Skeleton({
  variant = "rect",
  className,
  width,
  height,
  style,
}: SkeletonProps) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        "block animate-pulse bg-surface-variant",
        variants[variant],
        className
      )}
      style={{ width, height, ...style }}
    />
  );
}

interface SkeletonTextProps {
  /** Number of lines to render. */
  lines?: number;
  className?: string;
  /** Tailwind width class for the final (short) line. */
  lastLineWidth?: string;
}

/** Multi-line text placeholder with a shorter trailing line. */
export function SkeletonText({
  lines = 3,
  className,
  lastLineWidth = "w-2/3",
}: SkeletonTextProps) {
  return (
    <span className={cn("flex flex-col gap-stack-sm", className)} aria-hidden="true">
      {Array.from({ length: lines }).map((_, i) => (
        <Skeleton
          key={i}
          variant="text"
          className={i === lines - 1 ? lastLineWidth : "w-full"}
        />
      ))}
    </span>
  );
}
