import type { ElementType, ReactNode } from "react";
import { cn } from "@/lib/cn";

interface VisuallyHiddenProps {
  /** Element to render. Defaults to `<span>`. */
  as?: ElementType;
  className?: string;
  children: ReactNode;
}

/**
 * Visually hides content while keeping it available to assistive tech.
 * Prefer this over a raw `sr-only` class so intent is explicit and
 * the implementation can evolve in one place.
 */
export function VisuallyHidden({
  as: Tag = "span",
  className,
  children,
}: VisuallyHiddenProps) {
  return <Tag className={cn("sr-only", className)}>{children}</Tag>;
}
