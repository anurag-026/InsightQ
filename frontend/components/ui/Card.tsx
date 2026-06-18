import {
  forwardRef,
  type ElementType,
  type HTMLAttributes,
  type ReactNode,
} from "react";
import { cn } from "@/lib/cn";

type CardVariant = "elevated" | "outlined" | "filled";
type CardPadding = "none" | "sm" | "md" | "lg";
type CardRadius = "lg" | "xl";

const variants: Record<CardVariant, string> = {
  elevated: "bg-surface-container-lowest border border-outline-variant shadow-sm",
  outlined: "bg-surface border border-outline-variant",
  filled: "bg-surface-container",
};

const paddings: Record<CardPadding, string> = {
  none: "",
  sm: "p-stack-sm",
  md: "p-stack-md",
  lg: "p-gutter",
};

const radii: Record<CardRadius, string> = {
  lg: "rounded-lg",
  xl: "rounded-xl",
};

interface CardProps extends HTMLAttributes<HTMLElement> {
  as?: ElementType;
  variant?: CardVariant;
  padding?: CardPadding;
  radius?: CardRadius;
  /** Adds hover elevation + lift. Use for clickable/linked cards. */
  interactive?: boolean;
  children: ReactNode;
}

/**
 * Surface primitive for grouping content. Composes with the
 * `Card.Header`, `Card.Title`, `Card.Description`, `Card.Content`, and
 * `Card.Footer` subcomponents below for consistent internal rhythm.
 */
const CardRoot = forwardRef<HTMLElement, CardProps>(function Card(
  {
    as: Tag = "div",
    variant = "elevated",
    padding = "md",
    radius = "lg",
    interactive = false,
    className,
    children,
    ...rest
  },
  ref
) {
  return (
    <Tag
      ref={ref}
      className={cn(
        variants[variant],
        paddings[padding],
        radii[radius],
        interactive &&
          "transition-all duration-200 hover:shadow-md hover:-translate-y-0.5",
        className
      )}
      {...rest}
    >
      {children}
    </Tag>
  );
});

function CardHeader({
  className,
  children,
  ...rest
}: HTMLAttributes<HTMLDivElement>) {
  return (
    <div className={cn("flex flex-col gap-unit", className)} {...rest}>
      {children}
    </div>
  );
}

function CardTitle({
  as: Tag = "h3",
  className,
  children,
  ...rest
}: HTMLAttributes<HTMLHeadingElement> & { as?: ElementType }) {
  return (
    <Tag
      className={cn(
        "font-headline-md text-headline-md text-on-surface",
        className
      )}
      {...rest}
    >
      {children}
    </Tag>
  );
}

function CardDescription({
  className,
  children,
  ...rest
}: HTMLAttributes<HTMLParagraphElement>) {
  return (
    <p
      className={cn(
        "font-body-md text-body-md text-on-surface-variant",
        className
      )}
      {...rest}
    >
      {children}
    </p>
  );
}

function CardContent({
  className,
  children,
  ...rest
}: HTMLAttributes<HTMLDivElement>) {
  return (
    <div className={cn("text-on-surface", className)} {...rest}>
      {children}
    </div>
  );
}

function CardFooter({
  className,
  children,
  ...rest
}: HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn("flex items-center gap-stack-sm", className)}
      {...rest}
    >
      {children}
    </div>
  );
}

/**
 * Subcomponents are attached to `Card` so consumers can compose with
 * `Card.Header`, `Card.Title`, etc. from a single import.
 */
export const Card = Object.assign(CardRoot, {
  Header: CardHeader,
  Title: CardTitle,
  Description: CardDescription,
  Content: CardContent,
  Footer: CardFooter,
});
