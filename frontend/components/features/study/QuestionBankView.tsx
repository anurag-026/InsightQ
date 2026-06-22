"use client";

import { useState } from "react";
import { Badge } from "@/components/ui/Badge";
import { Card } from "@/components/ui/Card";
import { MaterialIcon } from "@/components/ui/MaterialIcon";
import { InterviewSectionPanel } from "@/components/features/results/InterviewSectionPanel";
import { SectionNav } from "@/components/features/results/SectionNav";
import {
  INTERVIEW_QUESTION_BANK,
  TOTAL_QUESTION_COUNT,
} from "@/lib/constants/interview-questions";

export function QuestionBankView() {
  const [activeSectionId, setActiveSectionId] = useState(
    INTERVIEW_QUESTION_BANK[0].id
  );

  const activeSection =
    INTERVIEW_QUESTION_BANK.find((s) => s.id === activeSectionId) ??
    INTERVIEW_QUESTION_BANK[0];

  return (
    <section className="animate-fade-in space-y-stack-lg">
      <Card variant="outlined" className="space-y-stack-sm">
        <h1 className="font-headline-md text-headline-md text-on-surface">
          Legacy Question Bank
        </h1>
        <p className="font-body-md text-body-md text-on-surface-variant">
          Original resume-tailored question bank with {TOTAL_QUESTION_COUNT}{" "}
          questions across {INTERVIEW_QUESTION_BANK.length} sections. Click{" "}
          <strong className="font-medium text-on-surface">Answer</strong> on
          each card to reveal prepared responses.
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
    </section>
  );
}
