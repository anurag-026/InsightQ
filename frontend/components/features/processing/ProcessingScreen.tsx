"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { MaterialIcon } from "@/components/ui/MaterialIcon";
import {
  PROCESSING_MESSAGES,
  formatProcessingMessage,
} from "@/lib/mock/questions";
import { readAnalysisSession } from "@/lib/session/analysis-session";

const MESSAGE_INTERVAL_MS = 1500;
const LAST_MESSAGE_INDEX = PROCESSING_MESSAGES.length - 1;

/** Progress fill per step — matches reference (starts at ~33%). */
const PROGRESS_BY_STEP = ["w-1/3", "w-1/2", "w-3/4", "w-full"] as const;

export function ProcessingScreen() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [messageIndex, setMessageIndex] = useState(0);

  const company =
    searchParams.get("company") ??
    readAnalysisSession()?.company ??
    "your target company";

  const role =
    searchParams.get("role") ?? readAnalysisSession()?.role ?? "your target role";

  const currentMessage = formatProcessingMessage(
    PROCESSING_MESSAGES[messageIndex] ?? PROCESSING_MESSAGES[0],
    company
  );

  const progressWidth =
    PROGRESS_BY_STEP[messageIndex] ?? PROGRESS_BY_STEP[0];

  useEffect(() => {
    if (messageIndex >= LAST_MESSAGE_INDEX) return;

    const timer = window.setTimeout(() => {
      setMessageIndex((prev) => prev + 1);
    }, MESSAGE_INTERVAL_MS);

    return () => window.clearTimeout(timer);
  }, [messageIndex]);

  useEffect(() => {
    if (messageIndex !== LAST_MESSAGE_INDEX) return;

    const timer = window.setTimeout(() => {
      const params = new URLSearchParams({ company, role });
      router.replace(`/analysis/demo?${params.toString()}`);
    }, MESSAGE_INTERVAL_MS);

    return () => window.clearTimeout(timer);
  }, [messageIndex, company, role, router]);

  return (
    <section
      aria-live="polite"
      aria-busy="true"
      className="w-full animate-fade-in"
    >
      {/* Broad, full-width banner with an animated shimmer sweep */}
      <div className="relative w-full overflow-hidden bg-primary-fixed rounded-xl p-stack-lg flex items-center">
        <MaterialIcon
          name="psychology"
          filled
          className="animate-subtle-pulse text-on-primary-fixed-variant text-[64px]"
          decorative
        />
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-white/40 to-transparent animate-shimmer"
        />
      </div>

      <h1
        key={messageIndex}
        className="font-headline-md text-headline-md text-on-surface text-center mt-stack-lg animate-fade-in"
      >
        {currentMessage}
      </h1>

      <div
        className="w-64 h-1 bg-surface-variant rounded-full mt-stack-md overflow-hidden"
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={PROCESSING_MESSAGES.length}
        aria-valuenow={messageIndex + 1}
        aria-label="Analysis progress"
      >
        <div
          className={`h-full bg-primary-container rounded-full animate-pulse transition-all duration-500 ease-out ${progressWidth}`}
          style={{ animationDuration: "1.5s" }}
        />
      </div>
    </section>
  );
}
