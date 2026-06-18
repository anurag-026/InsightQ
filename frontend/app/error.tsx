"use client";

import { useEffect } from "react";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";

interface ErrorPageProps {
  error: Error & { digest?: string };
  reset: () => void;
}

export default function GlobalError({ error, reset }: ErrorPageProps) {
  useEffect(() => {
    // Hook into your observability stack here (e.g. Sentry.captureException(error)).
    console.error("[app/error]", error);
  }, [error]);

  return (
    <section className="mx-auto max-w-xl">
      <EmptyState
        icon="error"
        title="An unexpected error occurred"
        description="Our team has been notified. Please try again in a moment."
        action={
          <div className="flex justify-center gap-stack-sm">
            <Button onClick={reset} size="md">
              Try again
            </Button>
            <Button href="/" size="md" variant="secondary">
              Back to home
            </Button>
          </div>
        }
      />
    </section>
  );
}
