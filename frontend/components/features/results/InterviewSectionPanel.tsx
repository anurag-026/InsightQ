import { PrepQuestionRow } from "@/components/features/study/PrepQuestionRow";
import { getAnswerForQuestion } from "@/lib/constants/interview-answers";
import { CompanyCheatSheet } from "@/components/features/results/CompanyCheatSheet";
import { Badge } from "@/components/ui/Badge";
import {
  getQuestionsInSection,
  PRIORITY_SECTION_NUMBERS,
  type BankSection,
} from "@/lib/constants/interview-questions";

interface InterviewSectionPanelProps {
  section: BankSection;
}

export function InterviewSectionPanel({ section }: InterviewSectionPanelProps) {
  const isPriority = PRIORITY_SECTION_NUMBERS.includes(
    section.number as (typeof PRIORITY_SECTION_NUMBERS)[number]
  );
  const questionCount = getQuestionsInSection(section).length;

  return (
    <div className="space-y-stack-lg">
      <header className="space-y-stack-sm">
        <div className="flex flex-wrap items-center gap-unit">
          <span className="font-label-sm text-label-sm uppercase tracking-wider text-on-surface-variant">
            Section {section.number}
          </span>
          {isPriority ? (
            <Badge tone="danger" size="sm">
              High priority
            </Badge>
          ) : null}
          {questionCount > 0 ? (
            <Badge tone="neutral" size="sm">
              {questionCount} questions
            </Badge>
          ) : null}
        </div>
        <h2 className="font-headline-md text-headline-md text-on-surface">
          {section.title}
        </h2>
      </header>

      {section.cheatSheet?.length ? (
        <CompanyCheatSheet rows={section.cheatSheet} />
      ) : null}

      {section.subsections.length > 0 ? (
        <div className="space-y-stack-lg">
          {section.subsections.map((subsection) => (
            <section key={subsection.id} className="space-y-stack-md">
              <h3 className="flex items-center gap-unit border-l-4 border-primary-container pl-stack-sm font-body-lg text-body-lg font-medium text-on-surface">
                {subsection.title}
                <Badge tone="neutral" size="sm">
                  {subsection.questions.length}
                </Badge>
              </h3>
              <div className="space-y-stack-md">
                {subsection.questions.map((question, i) => (
                  <PrepQuestionRow
                    key={question.id}
                    id={`legacy-${question.id}`}
                    number={String(question.id)}
                    title={question.text}
                    answer={getAnswerForQuestion(question.id)}
                    isFrequent={question.isFrequent}
                    isTrap={question.isTrap}
                    index={i + 1}
                  />
                ))}
              </div>
            </section>
          ))}
        </div>
      ) : null}

      {section.questions.length > 0 ? (
        <div className="space-y-stack-md">
          {section.questions.map((question, i) => (
            <PrepQuestionRow
              key={question.id}
              id={`legacy-${question.id}`}
              number={String(question.id)}
              title={question.text}
              answer={getAnswerForQuestion(question.id)}
              isFrequent={question.isFrequent}
              isTrap={question.isTrap}
              index={i + 1}
            />
          ))}
        </div>
      ) : null}
    </div>
  );
}
