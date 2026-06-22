"use client";

import Link from "next/link";
import { AnswerMarkdown } from "@/components/features/results/AnswerMarkdown";
import { Button } from "@/components/ui/Button";
import { MaterialIcon } from "@/components/ui/MaterialIcon";
import resumeData from "@/lib/constants/resume-content.json";
import type { ResumeContent, ResumeSection } from "@/types/resume";

const resume = resumeData as ResumeContent;

function SectionBody({ section }: { section: ResumeSection }) {
  switch (section.type) {
    case "text":
      return (
        <p className="font-body-md text-body-md leading-relaxed text-on-surface">
          {section.content}
        </p>
      );
    case "skills":
      return (
        <ul className="space-y-unit font-body-md text-body-md text-on-surface">
          {section.content.map((line) => (
            <li key={line}>{line}</li>
          ))}
        </ul>
      );
    case "experience":
      return (
        <div className="space-y-stack-md">
          {section.content.map((entry) => (
            <article key={`${entry.role}-${entry.company}`} className="space-y-stack-sm">
              <div className="flex flex-wrap items-baseline justify-between gap-unit">
                <h3 className="font-body-lg text-body-lg font-semibold text-on-surface">
                  {entry.role}
                </h3>
                <span className="font-label-sm text-label-sm text-on-surface-variant">
                  {entry.period}
                </span>
              </div>
              <p className="font-body-md text-body-md italic text-on-surface-variant">
                {entry.company}
              </p>
              <ul className="ml-stack-md list-disc space-y-unit font-body-md text-body-md text-on-surface">
                {entry.bullets.map((b) => (
                  <li key={b.slice(0, 40)}>{b}</li>
                ))}
              </ul>
            </article>
          ))}
        </div>
      );
    case "projects":
      return (
        <div className="space-y-stack-md">
          {section.content.map((proj) => (
            <article key={proj.name} className="space-y-stack-sm">
              <div className="flex flex-wrap items-baseline justify-between gap-unit">
                <h3 className="font-body-lg text-body-lg font-semibold text-on-surface">
                  {proj.name}
                </h3>
                {proj.link ? (
                  <Link
                    href={proj.link}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-label-sm text-label-sm text-primary-container hover:underline"
                  >
                    {proj.linkLabel}
                  </Link>
                ) : null}
              </div>
              <p className="font-body-md text-body-md italic text-on-surface-variant">
                {proj.stack}
              </p>
              <ul className="ml-stack-md list-disc space-y-unit font-body-md text-body-md text-on-surface">
                {proj.bullets.map((b) => (
                  <li key={b.slice(0, 40)}>{b}</li>
                ))}
              </ul>
            </article>
          ))}
        </div>
      );
    case "education":
      return (
        <p className="font-body-md text-body-md text-on-surface">{section.content}</p>
      );
    case "list":
      return (
        <ul className="ml-stack-md list-disc space-y-unit font-body-md text-body-md text-on-surface">
          {section.content.map((item) => (
            <li key={item.slice(0, 40)}>
              <AnswerMarkdown content={item} />
            </li>
          ))}
        </ul>
      );
    default:
      return null;
  }
}

export function ResumeView() {
  const { header, sections } = resume;

  return (
    <article className="resume-print mx-auto max-w-3xl animate-fade-in space-y-stack-lg">
      <div className="no-print flex justify-end">
        <Button
          variant="secondary"
          size="sm"
          type="button"
          onClick={() => window.print()}
          iconLeft={
            <MaterialIcon name="print" className="text-[18px]" decorative />
          }
        >
          Print
        </Button>
      </div>

      <header className="space-y-stack-sm border-b border-outline-variant pb-stack-md text-center">
        <h1 className="font-display text-display text-on-surface">{header.name}</h1>
        <p className="font-body-md text-body-md text-on-surface-variant">
          {header.title}
        </p>
        <p className="flex flex-wrap items-center justify-center gap-x-stack-sm gap-y-unit font-label-sm text-label-sm text-on-surface-variant">
          {header.phone ? <span>{header.phone}</span> : null}
          {header.email ? (
            <Link
              href={`mailto:${header.email}`}
              className="text-primary-container hover:underline"
            >
              {header.email}
            </Link>
          ) : null}
          {header.linkedin ? (
            <Link
              href={header.linkedin}
              target="_blank"
              rel="noopener noreferrer"
              className="text-primary-container hover:underline"
            >
              LinkedIn
            </Link>
          ) : null}
          {header.github ? (
            <Link
              href={header.github}
              target="_blank"
              rel="noopener noreferrer"
              className="text-primary-container hover:underline"
            >
              GitHub
            </Link>
          ) : null}
        </p>
      </header>

      {sections.map((section) => (
        <section key={section.title} className="space-y-stack-sm">
          <h2 className="border-b border-outline-variant pb-unit font-body-lg text-body-lg font-semibold uppercase tracking-wide text-on-surface">
            {section.title}
          </h2>
          <SectionBody section={section} />
        </section>
      ))}
    </article>
  );
}
