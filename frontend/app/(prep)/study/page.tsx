import type { Metadata } from "next";
import Link from "next/link";
import { Card } from "@/components/ui/Card";
import { MaterialIcon } from "@/components/ui/MaterialIcon";
import { Badge } from "@/components/ui/Badge";
import {
  GRAND_TOTAL_QUESTIONS,
  PREP_MODULES,
  PREP_PROJECTS,
  PREP_TOPICS,
  PREP_TOTAL_QUESTIONS,
} from "@/lib/constants/prep-data";
import { TOTAL_QUESTION_COUNT } from "@/lib/constants/interview-questions";
import { siteConfig } from "@/config/site";

export const metadata: Metadata = {
  title: "Study Hub",
  description: "Browse interview prep topics, projects, and question banks.",
};

export default function StudyHubPage() {
  return (
    <div className="animate-fade-in space-y-stack-lg">
      <header className="space-y-stack-sm">
        <h1 className="font-headline-md text-headline-md text-on-surface">
          Study Hub
        </h1>
        <p className="max-w-2xl font-body-md text-body-md text-on-surface-variant">
          {siteConfig.description}
        </p>
        <div className="flex flex-wrap gap-unit">
          <Badge tone="primary">{GRAND_TOTAL_QUESTIONS} total questions</Badge>
          <Badge tone="neutral">{PREP_MODULES.length} modules</Badge>
        </div>
      </header>

      <div className="grid gap-gutter sm:grid-cols-2">
        <Link href="/resume" className="group block">
          <Card
            variant="outlined"
            className="h-full transition-colors group-hover:border-primary-container"
          >
            <MaterialIcon
              name="description"
              className="mb-stack-sm text-[28px] text-primary-container"
              decorative
            />
            <h2 className="font-body-lg text-body-lg font-semibold text-on-surface">
              Resume
            </h2>
            <p className="mt-unit font-body-md text-body-md text-on-surface-variant">
              View and print your resume.
            </p>
          </Card>
        </Link>

        <Link href="/study/question-bank" className="group block">
          <Card
            variant="outlined"
            className="h-full transition-colors group-hover:border-primary-container"
          >
            <MaterialIcon
              name="quiz"
              className="mb-stack-sm text-[28px] text-primary-container"
              decorative
            />
            <h2 className="font-body-lg text-body-lg font-semibold text-on-surface">
              Legacy Question Bank
            </h2>
            <p className="mt-unit font-body-md text-body-md text-on-surface-variant">
              {TOTAL_QUESTION_COUNT} resume-tailored questions with expandable
              answers.
            </p>
          </Card>
        </Link>
      </div>

      <section className="space-y-stack-md">
        <h2 className="font-body-lg text-body-lg font-semibold text-on-surface">
          Projects
        </h2>
        <div className="grid gap-gutter sm:grid-cols-2">
          {PREP_PROJECTS.map((mod) => (
            <Link key={mod.slug} href={`/study/${mod.slug}`} className="group block">
              <Card
                variant="outlined"
                className="h-full transition-colors group-hover:border-primary-container"
              >
                <h3 className="font-body-lg text-body-lg font-semibold text-on-surface">
                  {mod.title}
                </h3>
                <p className="mt-unit font-body-md text-body-md text-on-surface-variant">
                  Architecture guides + {mod.questions.length} interview Q&A
                </p>
              </Card>
            </Link>
          ))}
        </div>
      </section>

      <section className="space-y-stack-md">
        <h2 className="font-body-lg text-body-lg font-semibold text-on-surface">
          Topics ({PREP_TOTAL_QUESTIONS} questions)
        </h2>
        <div className="grid gap-gutter sm:grid-cols-2 lg:grid-cols-3">
          {PREP_TOPICS.map((mod) => (
            <Link key={mod.slug} href={`/study/${mod.slug}`} className="group block">
              <Card
                variant="outlined"
                className="h-full transition-colors group-hover:border-primary-container"
              >
                <h3 className="font-label-md text-label-md font-medium text-on-surface">
                  {mod.title}
                </h3>
                <p className="mt-unit font-label-sm text-label-sm text-on-surface-variant">
                  {mod.questions.length} questions
                </p>
              </Card>
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
