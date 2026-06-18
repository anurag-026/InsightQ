import type { Metadata } from "next";
import { Suspense } from "react";
import { ResultsScreen } from "@/components/features/results/ResultsScreen";
import { Card } from "@/components/ui/Card";
import { Skeleton, SkeletonText } from "@/components/ui/Skeleton";
import { VisuallyHidden } from "@/components/ui/VisuallyHidden";

interface PageProps {
  params: Promise<{ id: string }>;
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { id } = await params;
  return {
    title: "Your Tailored Questions",
    description:
      "Review your AI-generated, role-specific interview questions, hints, and feedback.",
    robots: { index: false, follow: false },
    ...(id !== "demo" && { alternates: { canonical: `/analysis/${id}` } }),
  };
}

function ResultsFallback() {
  return (
    <section aria-busy="true" className="space-y-stack-lg">
      <VisuallyHidden>Loading your tailored questions</VisuallyHidden>
      <Card variant="outlined">
        <Skeleton variant="text" className="h-7 w-1/2" />
        <Skeleton variant="text" className="mt-stack-sm h-4 w-2/3" />
      </Card>
      <Skeleton variant="text" className="h-6 w-1/3" />
      <div className="space-y-stack-md">
        {Array.from({ length: 2 }).map((_, i) => (
          <Card key={i}>
            <div className="mb-stack-sm flex justify-between">
              <Skeleton className="h-6 w-24 rounded-full" />
              <Skeleton className="h-6 w-16 rounded-full" />
            </div>
            <SkeletonText lines={2} />
          </Card>
        ))}
      </div>
    </section>
  );
}

export default async function AnalysisResultsPage({ params }: PageProps) {
  const { id } = await params;

  return (
    <Suspense fallback={<ResultsFallback />}>
      <ResultsScreen analysisId={id} />
    </Suspense>
  );
}
