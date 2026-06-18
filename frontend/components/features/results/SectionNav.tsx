"use client";

import { MaterialIcon } from "@/components/ui/MaterialIcon";
import {
  getQuestionsInSection,
  INTERVIEW_QUESTION_BANK,
  PRIORITY_SECTION_NUMBERS,
  type BankSection,
} from "@/lib/constants/interview-questions";
import { cn } from "@/lib/cn";

interface SectionNavProps {
  activeSectionId: string;
  onSectionChange: (sectionId: string) => void;
}

function sectionLabel(section: BankSection): string {
  const count = getQuestionsInSection(section).length;
  const countLabel = count > 0 ? ` (${count})` : "";
  return `${section.number}. ${truncate(section.title, 42)}${countLabel}`;
}

function truncate(text: string, max: number): string {
  return text.length <= max ? text : `${text.slice(0, max - 1)}…`;
}

export function SectionNav({
  activeSectionId,
  onSectionChange,
}: SectionNavProps) {
  return (
    <>
      <label htmlFor="section-select" className="sr-only">
        Jump to section
      </label>
      <select
        id="section-select"
        value={activeSectionId}
        onChange={(e) => onSectionChange(e.target.value)}
        className="w-full rounded-lg border border-outline-variant bg-surface-container-lowest px-stack-sm py-stack-sm font-label-md text-label-md text-on-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary lg:hidden"
      >
        {INTERVIEW_QUESTION_BANK.map((section) => (
          <option key={section.id} value={section.id}>
            {sectionLabel(section)}
          </option>
        ))}
      </select>

      <nav
        aria-label="Question bank sections"
        className="hidden lg:block"
      >
        <ul className="sticky top-stack-lg max-h-[calc(100vh-8rem)] space-y-unit overflow-y-auto rounded-xl border border-outline-variant bg-surface-container-lowest p-stack-sm">
          {INTERVIEW_QUESTION_BANK.map((section) => {
            const isActive = section.id === activeSectionId;
            const isPriority = PRIORITY_SECTION_NUMBERS.includes(
              section.number as (typeof PRIORITY_SECTION_NUMBERS)[number]
            );

            return (
              <li key={section.id}>
                <button
                  type="button"
                  onClick={() => onSectionChange(section.id)}
                  className={cn(
                    "flex w-full items-start gap-unit rounded-lg px-stack-sm py-stack-sm text-left transition-colors",
                    "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary",
                    isActive
                      ? "bg-primary-fixed text-on-primary-fixed"
                      : "text-on-surface-variant hover:bg-surface-container-low hover:text-on-surface"
                  )}
                  aria-current={isActive ? "true" : undefined}
                >
                  <span
                    className={cn(
                      "mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full font-label-sm text-label-sm",
                      isActive
                        ? "bg-primary-container text-on-primary"
                        : "bg-surface-container text-on-surface-variant"
                    )}
                  >
                    {section.number}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block font-label-sm text-label-sm leading-snug">
                      {truncate(section.title, 56)}
                    </span>
                    {isPriority ? (
                      <span className="mt-unit inline-flex items-center gap-0.5 font-label-sm text-label-sm text-tertiary-container">
                        <MaterialIcon
                          name="priority_high"
                          className="text-[14px]"
                          decorative
                        />
                        Priority
                      </span>
                    ) : null}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      </nav>
    </>
  );
}
