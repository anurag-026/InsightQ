"use client";

import { useState } from "react";
import { AnswerMarkdown } from "@/components/features/results/AnswerMarkdown";
import { PrepQuestionRow } from "@/components/features/study/PrepQuestionRow";
import { Badge } from "@/components/ui/Badge";
import { Tabs } from "@/components/ui/Tabs";
import type { PrepModule } from "@/types/prep";

type ProjectTab = "guide" | "questions";

interface ProjectModuleViewProps {
  module: PrepModule;
}

export function ProjectModuleView({ module }: ProjectModuleViewProps) {
  const [tab, setTab] = useState<ProjectTab>("guide");

  return (
    <div className="space-y-stack-lg animate-fade-in">
      <header className="space-y-stack-sm">
        <div className="flex flex-wrap items-center gap-unit">
          <Badge tone="warning">Project</Badge>
          <Badge tone="neutral">{module.guideBlocks.length} sections</Badge>
          <Badge tone="primary">{module.questions.length} questions</Badge>
        </div>
        <h1 className="font-headline-md text-headline-md text-on-surface">
          {module.title}
        </h1>
        {module.description ? (
          <p className="font-body-md text-body-md text-on-surface-variant">
            {module.description}
          </p>
        ) : null}
      </header>

      <Tabs<ProjectTab>
        items={[
          { id: "guide", label: "Overview & Architecture", icon: "architecture" },
          { id: "questions", label: "Interview Q&A", icon: "quiz" },
        ]}
        value={tab}
        onValueChange={setTab}
        aria-label="Project sections"
        idPrefix="project"
      />

      {tab === "guide" ? (
        <div
          role="tabpanel"
          id="project-panel-guide"
          aria-labelledby="project-tab-guide"
          className="space-y-stack-lg"
        >
          {module.guideBlocks.map((block) => (
            <section
              key={block.id}
              id={block.id}
              className="scroll-mt-24 rounded-xl border border-outline-variant bg-surface-container-lowest p-stack-md"
            >
              <AnswerMarkdown content={block.markdown} />
            </section>
          ))}
        </div>
      ) : (
        <div
          role="tabpanel"
          id="project-panel-questions"
          aria-labelledby="project-tab-questions"
          className="space-y-stack-md"
        >
          {module.questions.map((q, i) => (
            <PrepQuestionRow
              key={q.id}
              id={q.id}
              number={q.number}
              title={q.title}
              answer={q.answer}
              index={i + 1}
            />
          ))}
        </div>
      )}
    </div>
  );
}
