"use client";

import { useState } from "react";
import { Badge } from "@/components/ui/Badge";
import { Card } from "@/components/ui/Card";
import { MaterialIcon } from "@/components/ui/MaterialIcon";
import { AnswerMarkdown } from "@/components/features/results/AnswerMarkdown";
import { cn } from "@/lib/cn";

export interface PrepQuestionRowProps {
  id: string;
  number: string;
  title: string;
  answer?: string;
  isFrequent?: boolean;
  isTrap?: boolean;
  index?: number;
}

export function PrepQuestionRow({
  id,
  number,
  title,
  answer,
  isFrequent,
  isTrap,
  index = 0,
}: PrepQuestionRowProps) {
  const [answerOpen, setAnswerOpen] = useState(false);
  const answerId = `answer-${id}`;
  const delayClass = index > 0 && index <= 8 ? `delay-${Math.min(index, 6)}` : "";

  return (
    <Card
      as="article"
      variant="outlined"
      className={cn("animate-fade-in-up", delayClass)}
    >
      <div className="mb-stack-sm flex flex-wrap items-center gap-unit">
        <Badge tone="primary" size="sm">
          Q{number}
        </Badge>
        {isFrequent ? (
          <Badge tone="warning" size="sm">
            <MaterialIcon name="star" className="text-[12px]" decorative />
            Frequent
          </Badge>
        ) : null}
        {isTrap ? (
          <Badge tone="danger" size="sm">
            Trap
          </Badge>
        ) : null}
      </div>

      <p className="font-body-md text-body-md leading-relaxed text-on-surface">
        {title}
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
            <MaterialIcon name="quiz" className="text-[18px]" decorative />
            Answer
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
            className="answer-panel animate-fade-in mt-unit rounded-lg border border-outline-variant bg-surface-container-lowest p-stack-md"
          >
            {answer ? (
              <AnswerMarkdown content={answer} />
            ) : (
              <p className="font-body-md text-body-md italic text-on-surface-variant">
                No answer available for this question yet.
              </p>
            )}
          </div>
        ) : null}
      </div>
    </Card>
  );
}
