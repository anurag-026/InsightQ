import { clsx, type ClassValue } from "clsx";
import { extendTailwindMerge } from "tailwind-merge";

/**
 * Custom design-system color tokens (see the `@theme` block in
 * `app/globals.css`). tailwind-merge needs to know these are *colors* so it
 * can tell `text-on-primary` (a color) apart from `text-label-md` (a font
 * size). Without this, it assumes both are the same `text-*` group and drops
 * one — which previously stripped button text colors.
 */
const COLOR_TOKENS = [
  "primary",
  "primary-container",
  "primary-fixed",
  "primary-fixed-dim",
  "on-primary",
  "on-primary-container",
  "on-primary-fixed",
  "on-primary-fixed-variant",
  "inverse-primary",
  "secondary",
  "secondary-container",
  "secondary-fixed",
  "secondary-fixed-dim",
  "on-secondary",
  "on-secondary-container",
  "on-secondary-fixed",
  "on-secondary-fixed-variant",
  "tertiary",
  "tertiary-container",
  "tertiary-fixed",
  "tertiary-fixed-dim",
  "on-tertiary",
  "on-tertiary-container",
  "on-tertiary-fixed",
  "on-tertiary-fixed-variant",
  "error",
  "error-container",
  "on-error",
  "on-error-container",
  "background",
  "on-background",
  "surface",
  "surface-bright",
  "surface-dim",
  "surface-tint",
  "surface-variant",
  "surface-container-lowest",
  "surface-container-low",
  "surface-container",
  "surface-container-high",
  "surface-container-highest",
  "on-surface",
  "on-surface-variant",
  "inverse-surface",
  "inverse-on-surface",
  "outline",
  "outline-variant",
];

/** Custom font-size tokens (the `--text-*` scale in `app/globals.css`). */
const FONT_SIZE_TOKENS = [
  "display",
  "headline-lg",
  "headline-lg-mobile",
  "headline-md",
  "body-lg",
  "body-md",
  "label-md",
  "label-sm",
];

const twMerge = extendTailwindMerge({
  extend: {
    theme: {
      color: COLOR_TOKENS,
      text: FONT_SIZE_TOKENS,
    },
  },
});

/**
 * Combines class names with Tailwind-aware conflict resolution.
 * Use everywhere components accept a `className` prop so consumers
 * can override styles safely.
 */
export function cn(...inputs: ClassValue[]): string {
  return twMerge(clsx(inputs));
}
