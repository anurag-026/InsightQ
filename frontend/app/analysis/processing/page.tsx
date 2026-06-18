import type { Metadata } from "next";
import { Suspense } from "react";
import { ProcessingScreen } from "@/components/features/processing/ProcessingScreen";
import { Skeleton } from "@/components/ui/Skeleton";
import { VisuallyHidden } from "@/components/ui/VisuallyHidden";

export const metadata: Metadata = {
  title: "Analyzing Your Resume",
  description:
    "InsightQ is generating tailored interview questions for your target role.",
  robots: { index: false, follow: false },
};

function ProcessingFallback() {
  return (
    <section aria-busy="true" className="flex w-full flex-col items-center">
      <VisuallyHidden>Preparing analysis</VisuallyHidden>
      <Skeleton className="h-28 w-full rounded-xl bg-primary-fixed" />
      <Skeleton variant="text" className="mt-stack-lg h-6 w-64" />
      <Skeleton className="mt-stack-md h-1 w-64 rounded-full" />
    </section>
  );
}

export default function ProcessingPage() {
  return (
    <Suspense fallback={<ProcessingFallback />}>
      <ProcessingScreen />
    </Suspense>
  );
}
