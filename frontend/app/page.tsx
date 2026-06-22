import Link from "next/link";
import type { Metadata } from "next";
import { Container } from "@/components/ui/Container";
import { Card } from "@/components/ui/Card";
import { MaterialIcon } from "@/components/ui/MaterialIcon";
import { Badge } from "@/components/ui/Badge";
import { JsonLd } from "@/components/seo/JsonLd";
import {
  GRAND_TOTAL_QUESTIONS,
  PREP_PROJECTS,
} from "@/lib/constants/prep-data";
import { siteConfig } from "@/config/site";

export const metadata: Metadata = {
  title: `${siteConfig.name} – ${siteConfig.tagline}`,
  description: siteConfig.description,
  alternates: { canonical: "/" },
};

export default function LandingPage() {
  const organizationLd = {
    "@context": "https://schema.org",
    "@type": "Person",
    name: "Anurag Mishra",
    url: siteConfig.url,
    jobTitle: "Core Java Developer",
  };

  return (
    <>
      <JsonLd id="ld-person" data={organizationLd} />

      <Container>
        <div className="space-y-margin-desktop animate-fade-in">
          <section className="mx-auto max-w-3xl space-y-stack-lg py-stack-lg text-center">
            <Badge tone="primary" className="mx-auto">
              {GRAND_TOTAL_QUESTIONS} interview questions
            </Badge>
            <h1 className="font-display text-display text-on-surface">
              {siteConfig.name}
            </h1>
            <p className="font-body-lg text-body-lg text-on-surface-variant">
              {siteConfig.tagline} — resume, project deep-dives, topic guides,
              and a full question bank with in-depth answers.
            </p>
            <div className="flex flex-wrap items-center justify-center gap-stack-sm">
              <Link
                href="/study"
                className="inline-flex items-center gap-unit rounded-lg bg-primary-container px-stack-md py-stack-sm font-label-md text-label-md text-on-primary shadow-sm transition-colors hover:bg-primary"
              >
                <MaterialIcon name="menu_book" className="text-[20px]" decorative />
                Open Study Hub
              </Link>
              <Link
                href="/resume"
                className="inline-flex items-center gap-unit rounded-lg border border-outline-variant bg-surface-container-lowest px-stack-md py-stack-sm font-label-md text-label-md text-on-surface transition-colors hover:bg-surface-container-low"
              >
                <MaterialIcon name="description" className="text-[20px]" decorative />
                View Resume
              </Link>
            </div>
          </section>

          <section className="grid gap-gutter md:grid-cols-3">
            {PREP_PROJECTS.map((mod) => (
              <Link key={mod.slug} href={`/study/${mod.slug}`} className="group block">
                <Card
                  variant="outlined"
                  className="h-full transition-colors group-hover:border-primary-container"
                >
                  <MaterialIcon
                    name="account_balance"
                    className="mb-stack-sm text-[28px] text-primary-container"
                    decorative
                  />
                  <h2 className="font-body-lg text-body-lg font-semibold text-on-surface">
                    {mod.title}
                  </h2>
                  <p className="mt-unit font-body-md text-body-md text-on-surface-variant">
                    Architecture + {mod.questions.length} Q&A
                  </p>
                </Card>
              </Link>
            ))}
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
                  Full Question Bank
                </h2>
                <p className="mt-unit font-body-md text-body-md text-on-surface-variant">
                  Legacy + topic modules — click Answer on any question.
                </p>
              </Card>
            </Link>
          </section>
        </div>
      </Container>
    </>
  );
}
