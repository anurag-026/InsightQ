import type { CSSProperties } from "react";
import { cn } from "@/lib/cn";

interface MaterialIconProps {
  /** Glyph name from Google Material Symbols Outlined. */
  name: string;
  className?: string;
  /** Render as filled instead of outlined. */
  filled?: boolean;
  /** Weight 100-700, default 400. */
  weight?: 100 | 200 | 300 | 400 | 500 | 600 | 700;
  /** Optical size in px, default 24. */
  opticalSize?: number;
  /** Mark hidden from screen readers when the icon is purely decorative. */
  decorative?: boolean;
  /** Accessible label when the icon conveys meaning. */
  label?: string;
  style?: CSSProperties;
}

/**
 * Material Symbols glyph. The icon font is loaded globally in
 * `app/layout.tsx`; this component just emits a styled `<span>`.
 */
export function MaterialIcon({
  name,
  className,
  filled = false,
  weight = 400,
  opticalSize = 24,
  decorative = true,
  label,
  style,
}: MaterialIconProps) {
  const fontVariation: CSSProperties = {
    fontVariationSettings: `'FILL' ${filled ? 1 : 0}, 'wght' ${weight}, 'GRAD' 0, 'opsz' ${opticalSize}`,
    ...style,
  };

  return (
    <span
      aria-hidden={decorative && !label ? true : undefined}
      aria-label={label}
      role={label ? "img" : undefined}
      className={cn("material-symbols-outlined leading-none", className)}
      style={fontVariation}
    >
      {name}
    </span>
  );
}
