"use client";

import { useSearchParams } from "next/navigation";
import { useMemo, useState } from "react";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { MaterialIcon } from "@/components/ui/MaterialIcon";
import { Badge } from "@/components/ui/Badge";
import { VisuallyHidden } from "@/components/ui/VisuallyHidden";
import { InterviewSectionPanel } from "@/components/features/results/InterviewSectionPanel";
import { SectionNav } from "@/components/features/results/SectionNav";
import { buildResultsSubtitle } from "@/lib/mock/questions";
import {
  INTERVIEW_QUESTION_BANK,
  TOTAL_QUESTION_COUNT,
} from "@/lib/constants/interview-questions";
import {
  readAnalysisSession,
  sessionFromSearchParams,
} from "@/lib/session/analysis-session";
import type { AnalysisSession } from "@/types/ui";

interface ResultsScreenProps {
  analysisId: string;
}

export function ResultsScreen({ analysisId }: ResultsScreenProps) {
  const searchParams = useSearchParams();
  const [activeSectionId, setActiveSectionId] = useState(
    INTERVIEW_QUESTION_BANK[0].id
  );

  const session: AnalysisSession = useMemo(() => {
    const fromParams = sessionFromSearchParams(
      searchParams.get("company"),
      searchParams.get("role"),
      readAnalysisSession()?.fileName
    );
    if (fromParams) return fromParams;

    const stored = readAnalysisSession();
    if (stored) return stored;

    return {
      company: "Barclays",
      role: "Backend Engineer",
      fileName: "resume.pdf",
    };
  }, [searchParams]);

  const activeSection =
    INTERVIEW_QUESTION_BANK.find((s) => s.id === activeSectionId) ??
    INTERVIEW_QUESTION_BANK[0];

  const subtitle = buildResultsSubtitle(session);

  return (
    <section className="animate-fade-in space-y-stack-lg">
      <Card
        variant="outlined"
        className="animate-fade-in-up flex flex-col gap-stack-md sm:flex-row sm:items-start sm:justify-between"
      >
        <div className="space-y-stack-sm">
          <h1 className="font-headline-md text-headline-md text-on-surface">
            Interview Question Bank
          </h1>
          <p className="font-body-md text-body-md text-on-surface-variant">
            {subtitle}
          </p>
          <div className="flex flex-wrap gap-unit">
            <Badge tone="primary">{TOTAL_QUESTION_COUNT} questions</Badge>
            <Badge tone="neutral">
              {INTERVIEW_QUESTION_BANK.length} sections
            </Badge>
            <Badge tone="warning">
              <MaterialIcon name="star" className="text-[12px]" decorative />
              Frequent
            </Badge>
            <Badge tone="danger">Trap</Badge>
          </div>
          <p className="max-w-2xl font-body-md text-body-md text-on-surface-variant">
            Every question below is grounded in your resume. Sections 1–3 are
            highest priority — prepare those first. Expand{" "}
            <strong className="font-medium text-on-surface">Your Answer</strong>{" "}
            on each card as you write responses.
          </p>
          {analysisId !== "demo" ? (
            <VisuallyHidden as="p">Analysis ID: {analysisId}</VisuallyHidden>
          ) : null}
        </div>

        <div className="flex shrink-0 gap-unit">
          <Button
            variant="secondary"
            size="sm"
            type="button"
            disabled
            title="Coming soon"
            iconLeft={
              <MaterialIcon name="download" className="text-[16px]" decorative />
            }
          >
            PDF
          </Button>
          <Button
            variant="secondary"
            size="sm"
            type="button"
            disabled
            title="Coming soon"
            iconLeft={
              <MaterialIcon name="bookmark" className="text-[16px]" decorative />
            }
          >
            Save
          </Button>
        </div>
      </Card>

      <div className="grid gap-gutter lg:grid-cols-[minmax(240px,280px)_1fr]">
        <SectionNav
          activeSectionId={activeSectionId}
          onSectionChange={setActiveSectionId}
        />

        <div
          role="region"
          aria-label={`Section ${activeSection.number}: ${activeSection.title}`}
          className="min-w-0"
        >
          <InterviewSectionPanel section={activeSection} />
        </div>
      </div>

      <div className="flex justify-center pt-stack-md">
        <Button
          href="/upload"
          variant="secondary"
          size="md"
          iconLeft={
            <MaterialIcon name="refresh" className="text-[18px]" decorative />
          }
        >
          Start Over
        </Button>
      </div>
    </section>
  );
}
