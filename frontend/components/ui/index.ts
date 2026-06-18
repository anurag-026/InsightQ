/**
 * InsightQ UI primitive library — single import surface.
 *
 *   import { Button, Card, Badge, Tabs } from "@/components/ui";
 *
 * Keep this barrel in sync when adding primitives. Types are re-exported
 * alongside components so consumers get full IntelliSense from one path.
 */
export { Button, type Props as ButtonProps } from "./Button";
export { Card } from "./Card";
export { Badge, type BadgeTone } from "./Badge";
export { Alert, type AlertStatus } from "./Alert";
export { EmptyState } from "./EmptyState";
export { Skeleton, SkeletonText } from "./Skeleton";
export { Spinner } from "./Spinner";
export { Tabs, type TabItem } from "./Tabs";
export { Input, type InputProps } from "./Input";
export { Container } from "./Container";
export { MaterialIcon } from "./MaterialIcon";
export { VisuallyHidden } from "./VisuallyHidden";
