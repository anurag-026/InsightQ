import { forwardRef, type InputHTMLAttributes } from "react";
import { cn } from "@/lib/cn";

export interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label: string;
  error?: string;
}

export const Input = forwardRef<HTMLInputElement, InputProps>(
  function Input({ label, error, className, id, ...props }, ref) {
    const inputId = id ?? label.toLowerCase().replace(/\s+/g, "-");

    return (
      <div className="flex flex-col gap-unit">
        <label
          htmlFor={inputId}
          className="font-label-md text-label-md text-on-surface"
        >
          {label}
        </label>
        <input
          ref={ref}
          id={inputId}
          className={cn(
            "bg-surface border border-outline-variant rounded px-3 py-2",
            "font-body-md text-body-md w-full",
            "focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary",
            "disabled:opacity-50 disabled:cursor-not-allowed",
            error && "border-error focus:border-error focus:ring-error",
            className
          )}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? `${inputId}-error` : undefined}
          {...props}
        />
        {error ? (
          <p
            id={`${inputId}-error`}
            role="alert"
            className="text-label-sm font-label-sm text-error"
          >
            {error}
          </p>
        ) : null}
      </div>
    );
  }
);
