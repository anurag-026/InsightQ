"use client";

import { useState } from "react";
import { Badge } from "@/components/ui/Badge";
import { Card } from "@/components/ui/Card";
import { MaterialIcon } from "@/components/ui/MaterialIcon";
import { getAnswerForQuestion } from "@/lib/constants/interview-answers";
import type { BankQuestion } from "@/lib/constants/interview-questions";
import { cn } from "@/lib/cn";

interface InterviewQuestionCardProps {
  question: BankQuestion;
  index?: number;
}

export function InterviewQuestionCard({
  question,
  index = 0,
}: InterviewQuestionCardProps) {
  const [answerOpen, setAnswerOpen] = useState(false);
  const answer = getAnswerForQuestion(question.id);
  const answerId = `answer-${question.id}`;
  const delayClass = index > 0 && index <= 8 ? `delay-${Math.min(index, 6)}` : "";

  return (
    <Card
      as="article"
      variant="outlined"
      className={cn("animate-fade-in-up", delayClass)}
    >
      <div className="mb-stack-sm flex flex-wrap items-center gap-unit">
        <Badge tone="primary" size="sm">
          Q{question.id}
        </Badge>
        {question.isFrequent ? (
          <Badge tone="warning" size="sm">
            <MaterialIcon name="star" className="text-[12px]" decorative />
            Frequent
          </Badge>
        ) : null}
        {question.isTrap ? (
          <Badge tone="danger" size="sm">
            Trap
          </Badge>
        ) : null}
      </div>

      <p className="font-body-md text-body-md leading-relaxed text-on-surface">
        {question.text}
      </p>

      <div className="mt-stack-md border-t border-outline-variant pt-stack-sm">
        <button
          type="button"
          onClick={() => setAnswerOpen((open) => !open)}
          className="flex w-full items-center justify-between gap-stack-sm rounded-md px-unit py-stack-sm text-left transition-colors hover:bg-surface-container-low focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          aria-expanded={answerOpen}
          aria-controls={answerId}
        >
          <span className="inline-flex items-center gap-unit font-label-md text-label-md text-primary-container">
            <MaterialIcon
              name="edit_note"
              className="text-[18px]"
              decorative
            />
            Your Answer
          </span>
          <MaterialIcon
            name={answerOpen ? "expand_less" : "expand_more"}
            className="shrink-0 text-[20px] text-on-surface-variant"
            decorative
          />
        </button>

        {answerOpen ? (
          <div
            id={answerId}
            className="animate-hint-reveal mt-unit rounded-lg border border-outline-variant bg-surface-container-lowest p-stack-md"
          >
            {answer ? (
              <p className="whitespace-pre-wrap font-body-md text-body-md text-on-surface">
                {answer}
              </p>
            ) : (
              <p className="font-body-md text-body-md italic text-on-surface-variant">
                No answer prepared yet. Add one in{" "}
                <code className="rounded bg-surface-container px-1 py-0.5 font-label-sm text-label-sm not-italic text-on-surface">
                  lib/constants/interview-answers.ts
                </code>{" "}
                keyed to question {question.id}.
              </p>
            )}
          </div>
        ) : null}
      </div>
    </Card>
  );
}
