"use client";

import { useState } from "react";
import { Card } from "@/components/ui/Card";
import { Badge, type BadgeTone } from "@/components/ui/Badge";
import { MaterialIcon } from "@/components/ui/MaterialIcon";
import type { DisplayQuestion } from "@/types/ui";

interface QuestionCardProps {
  question: DisplayQuestion;
  /** 1-based stagger index applied as a CSS animation-delay class. */
  index?: number;
}

const difficultyTone: Record<DisplayQuestion["difficulty"], BadgeTone> = {
  Easy: "success",
  Medium: "warning",
  Hard: "danger",
};

export function QuestionCard({ question, index = 0 }: QuestionCardProps) {
  const [hintVisible, setHintVisible] = useState(false);

  const delayClass = index > 0 && index <= 6 ? `delay-${index}` : "";
  const hintId = `${question.id}-hint`;

  return (
    <Card
      as="article"
      interactive
      className={`animate-fade-in-up ${delayClass}`}
    >
      <div className="mb-unit flex items-start justify-between gap-stack-sm">
        <Badge tone="neutral">{question.category}</Badge>
        <Badge tone={difficultyTone[question.difficulty]}>
          {question.difficulty}
        </Badge>
      </div>

      <h3 className="mb-stack-sm font-body-lg text-body-lg font-medium text-on-surface">
        {question.questionText}
      </h3>

      <div className="mt-stack-sm">
        <button
          type="button"
          onClick={() => setHintVisible((v) => !v)}
          className="flex items-center gap-1 font-label-sm text-label-sm text-primary-container transition-colors hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:rounded"
          aria-expanded={hintVisible}
          aria-controls={hintId}
        >
          <MaterialIcon
            name={hintVisible ? "visibility_off" : "visibility"}
            className="text-[16px]"
            decorative
          />
          {hintVisible ? "Hide Hint" : "Reveal Hint"}
        </button>

        {hintVisible ? (
          <p
            id={hintId}
            className="mt-unit animate-hint-reveal border-l-2 border-primary-container bg-surface-bright p-stack-sm font-body-md text-body-md text-sm text-on-surface-variant"
          >
            {question.hint}
          </p>
        ) : null}
      </div>
    </Card>
  );
}
