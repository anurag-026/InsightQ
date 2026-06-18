"use client";

import { useSearchParams } from "next/navigation";
import { useMemo, useState } from "react";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/EmptyState";
import { MaterialIcon } from "@/components/ui/MaterialIcon";
import { VisuallyHidden } from "@/components/ui/VisuallyHidden";
import { QuestionCard } from "@/components/features/results/QuestionCard";
import { QuestionTabs } from "@/components/features/results/QuestionTabs";
import {
  buildResultsSubtitle,
  getQuestionsForTab,
  MOCK_QUESTIONS,
} from "@/lib/mock/questions";
import {
  readAnalysisSession,
  sessionFromSearchParams,
} from "@/lib/session/analysis-session";
import type { AnalysisSession, QuestionTabId } from "@/types/ui";

interface ResultsScreenProps {
  analysisId: string;
}

export function ResultsScreen({ analysisId }: ResultsScreenProps) {
  const searchParams = useSearchParams();
  const [activeTab, setActiveTab] = useState<QuestionTabId>("technical");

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
      company: "Google",
      role: "Senior Frontend Engineer",
      fileName: "resume.pdf",
    };
  }, [searchParams]);

  const questions = getQuestionsForTab(activeTab, MOCK_QUESTIONS);
  const subtitle = buildResultsSubtitle(session);

  return (
    <section className="space-y-stack-lg animate-fade-in">
      <Card
        variant="outlined"
        className="flex flex-col gap-stack-md animate-fade-in-up sm:flex-row sm:items-center sm:justify-between"
      >
        <div>
          <h1 className="font-headline-md text-headline-md text-on-surface">
            Your Tailored Questions
          </h1>
          <p className="font-body-md text-body-md text-on-surface-variant">
            {subtitle}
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

      <QuestionTabs activeTab={activeTab} onTabChange={setActiveTab} />

      <div
        role="tabpanel"
        id={`questions-panel-${activeTab}`}
        aria-labelledby={`questions-tab-${activeTab}`}
        className="space-y-stack-md"
      >
        {questions.length > 0 ? (
          questions.map((q, i) => (
            <QuestionCard key={q.id} question={q} index={i + 1} />
          ))
        ) : (
          <EmptyState
            icon="quiz"
            title="No questions in this category yet"
            description="We didn't generate any questions for this category. Try another tab or start a new analysis."
            compact
          />
        )}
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
