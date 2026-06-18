import type { ReactNode } from "react";
import { cn } from "@/lib/cn";
import { MaterialIcon } from "@/components/ui/MaterialIcon";

export type AlertStatus = "info" | "success" | "warning" | "error";

interface StatusConfig {
  container: string;
  icon: string;
  iconColor: string;
  /**
   * `alert` interrupts the screen reader immediately (errors/warnings);
   * `status` announces politely (info/success).
   */
  role: "alert" | "status";
}

const config: Record<AlertStatus, StatusConfig> = {
  info: {
    container: "bg-secondary-container text-on-secondary-container",
    icon: "info",
    iconColor: "text-on-secondary-container",
    role: "status",
  },
  success: {
    container: "bg-tertiary-fixed text-on-tertiary-fixed-variant",
    icon: "check_circle",
    iconColor: "text-on-tertiary-fixed-variant",
    role: "status",
  },
  warning: {
    container: "bg-tertiary-container text-on-tertiary",
    icon: "warning",
    iconColor: "text-on-tertiary",
    role: "alert",
  },
  error: {
    container: "bg-error-container text-on-error-container",
    icon: "error",
    iconColor: "text-on-error-container",
    role: "alert",
  },
};

interface AlertProps {
  status?: AlertStatus;
  /** Optional bold heading above the body. */
  title?: string;
  children?: ReactNode;
  className?: string;
  /** When provided, renders a dismiss button that calls this handler. */
  onDismiss?: () => void;
}

/**
 * Inline status message with the correct ARIA live semantics per status.
 * Use for form-level errors, success confirmations, and contextual notices.
 */
export function Alert({
  status = "info",
  title,
  children,
  className,
  onDismiss,
}: AlertProps) {
  const { container, icon, iconColor, role } = config[status];

  return (
    <div
      role={role}
      className={cn(
        "flex items-start gap-stack-sm rounded-lg p-stack-sm",
        container,
        className
      )}
    >
      <MaterialIcon
        name={icon}
        className={cn("text-[20px] shrink-0 mt-px", iconColor)}
        decorative
      />
      <div className="flex-1 min-w-0">
        {title ? (
          <p className="font-label-md text-label-md font-semibold">{title}</p>
        ) : null}
        {children ? (
          <div className="font-body-md text-body-md text-sm">{children}</div>
        ) : null}
      </div>
      {onDismiss ? (
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Dismiss"
          className="shrink-0 rounded p-0.5 opacity-70 transition-opacity hover:opacity-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-current"
        >
          <MaterialIcon name="close" className="text-[18px]" decorative />
        </button>
      ) : null}
    </div>
  );
}
