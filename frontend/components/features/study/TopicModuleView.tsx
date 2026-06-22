import { AnswerMarkdown } from "@/components/features/results/AnswerMarkdown";
import { PrepQuestionRow } from "@/components/features/study/PrepQuestionRow";
import { Badge } from "@/components/ui/Badge";
import type { PrepModule } from "@/types/prep";

interface TopicModuleViewProps {
  module: PrepModule;
}

export function TopicModuleView({ module }: TopicModuleViewProps) {
  return (
    <div className="space-y-stack-lg animate-fade-in">
      <header className="space-y-stack-sm">
        <div className="flex flex-wrap items-center gap-unit">
          <Badge tone="neutral">Topic</Badge>
          {module.questions.length > 0 ? (
            <Badge tone="primary">{module.questions.length} questions</Badge>
          ) : null}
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

      {module.guideBlocks.length > 0 ? (
        <nav
          aria-label="Table of contents"
          className="rounded-xl border border-outline-variant bg-surface-container-lowest p-stack-md"
        >
          <p className="mb-stack-sm font-label-md text-label-md font-medium text-on-surface">
            Contents
          </p>
          <ul className="space-y-unit">
            {module.guideBlocks.map((block) => (
              <li key={block.id}>
                <a
                  href={`#${block.id}`}
                  className="font-label-sm text-label-sm text-primary-container hover:underline"
                >
                  {block.title}
                </a>
              </li>
            ))}
          </ul>
        </nav>
      ) : null}

      {module.guideBlocks.map((block) => (
        <section
          key={block.id}
          id={block.id}
          className="scroll-mt-24 space-y-stack-md rounded-xl border border-outline-variant bg-surface-container-lowest p-stack-md"
        >
          <AnswerMarkdown content={block.markdown} />
        </section>
      ))}

      {module.questions.length > 0 ? (
        <section className="space-y-stack-md" aria-label="Interview questions">
          <h2 className="font-headline-md text-headline-md text-on-surface">
            Interview questions
          </h2>
          <div className="space-y-stack-md">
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
        </section>
      ) : null}
    </div>
  );
}
