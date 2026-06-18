import { forwardRef, type ButtonHTMLAttributes, type ReactNode } from "react";
import Link from "next/link";
import type { Route } from "next";
import { cn } from "@/lib/cn";
import { Spinner } from "@/components/ui/Spinner";

type Variant = "primary" | "secondary" | "ghost" | "danger";
type Size = "sm" | "md" | "lg";

const variants: Record<Variant, string> = {
  primary:
    "bg-primary-container text-on-primary hover:bg-primary shadow-sm hover:shadow-md focus-visible:ring-2 focus-visible:ring-primary",
  secondary:
    "bg-surface-container-lowest border border-outline-variant text-on-surface hover:bg-surface-variant focus-visible:ring-2 focus-visible:ring-primary",
  ghost:
    "bg-transparent text-on-surface hover:bg-surface-variant focus-visible:ring-2 focus-visible:ring-primary",
  danger:
    "bg-error text-on-error hover:opacity-90 shadow-sm focus-visible:ring-2 focus-visible:ring-error",
};

const sizes: Record<Size, string> = {
  sm: "px-3 py-1.5 text-label-sm font-label-sm rounded",
  md: "px-4 py-2 text-label-md font-label-md rounded",
  lg: "px-6 py-3 text-label-md font-label-md rounded-lg",
};

const spinnerSize: Record<Size, "sm" | "md"> = {
  sm: "sm",
  md: "sm",
  lg: "md",
};

interface BaseProps {
  variant?: Variant;
  size?: Size;
  className?: string;
  children: ReactNode;
  fullWidth?: boolean;
  /** Shows a spinner, disables interaction, and sets `aria-busy`. */
  loading?: boolean;
  /** Icon rendered before the label (hidden while `loading`). */
  iconLeft?: ReactNode;
  /** Icon rendered after the label. */
  iconRight?: ReactNode;
}

type ButtonProps = BaseProps &
  ButtonHTMLAttributes<HTMLButtonElement> & { href?: never };

type LinkProps = BaseProps & {
  href: Route | string;
  target?: string;
  rel?: string;
};

export type Props = ButtonProps | LinkProps;

const base =
  "inline-flex items-center justify-center gap-unit transition-all duration-150 focus-visible:outline-none disabled:opacity-50 disabled:cursor-not-allowed";

/**
 * Accessible, design-system-aligned Button.
 * Renders an `<a>` (via Next `<Link>`) when `href` is provided,
 * otherwise a native `<button>`. Supports a `loading` state and
 * optional leading/trailing icons.
 */
export const Button = forwardRef<HTMLButtonElement | HTMLAnchorElement, Props>(
  function Button(props, ref) {
    const {
      variant = "primary",
      size = "md",
      className,
      fullWidth,
      loading = false,
      iconLeft,
      iconRight,
      children,
    } = props;

    const classes = cn(
      base,
      variants[variant],
      sizes[size],
      fullWidth && "w-full",
      className
    );

    const content = (
      <>
        {loading ? <Spinner size={spinnerSize[size]} label={null} /> : iconLeft}
        {children}
        {iconRight}
      </>
    );

    if ("href" in props && props.href !== undefined) {
      const { href, target, rel } = props;
      const safeRel =
        target === "_blank" ? `${rel ?? ""} noopener noreferrer`.trim() : rel;
      return (
        <Link
          ref={ref as React.Ref<HTMLAnchorElement>}
          href={href as Route}
          className={classes}
          target={target}
          rel={safeRel}
          aria-busy={loading || undefined}
          aria-disabled={loading || undefined}
        >
          {content}
        </Link>
      );
    }

    const {
      variant: _v,
      size: _s,
      className: _c,
      fullWidth: _fw,
      loading: _l,
      iconLeft: _il,
      iconRight: _ir,
      children: _children,
      disabled,
      ...rest
    } = props as ButtonProps;
    void _v;
    void _s;
    void _c;
    void _fw;
    void _l;
    void _il;
    void _ir;
    void _children;

    return (
      <button
        ref={ref as React.Ref<HTMLButtonElement>}
        className={classes}
        disabled={disabled || loading}
        aria-busy={loading || undefined}
        {...rest}
      >
        {content}
      </button>
    );
  }
);
