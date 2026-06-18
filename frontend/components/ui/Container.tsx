import type { ElementType, ReactNode } from "react";
import { cn } from "@/lib/cn";

interface ContainerProps {
  as?: ElementType;
  className?: string;
  children: ReactNode;
}

/**
 * Centered, padded shell that enforces the 1200px max-width grid
 * defined in the design system.
 */
export function Container({
  as: Tag = "div",
  className,
  children,
}: ContainerProps) {
  return (
    <Tag
      className={cn(
        "w-full max-w-container-max mx-auto px-margin-mobile md:px-margin-desktop",
        className
      )}
    >
      {children}
    </Tag>
  );
}
