import { Card } from "@/components/ui/Card";
import { MaterialIcon } from "@/components/ui/MaterialIcon";

interface Step {
  icon: string;
  title: string;
  description: string;
}

const steps: ReadonlyArray<Step> = [
  {
    icon: "upload_file",
    title: "1. Upload",
    description:
      "Securely drop your PDF resume. Our system analyzes your experience instantly.",
  },
  {
    icon: "domain",
    title: "2. Details",
    description:
      "Specify your target company and exact role to calibrate the difficulty and domain.",
  },
  {
    icon: "forum",
    title: "3. Get Questions",
    description:
      "Receive a categorized list of technical and behavioral questions tailored to you.",
  },
];

export function HowItWorksSection() {
  return (
    <section
      aria-labelledby="how-it-works-heading"
      className="pt-margin-desktop border-t border-outline-variant/30"
    >
      <h2 id="how-it-works-heading" className="sr-only">
        How InsightQ works
      </h2>

      <ol className="grid list-none grid-cols-1 gap-gutter md:grid-cols-3">
        {steps.map((step, index) => (
          <Card
            as="li"
            key={step.title}
            padding="lg"
            radius="xl"
            interactive
            className={`animate-fade-in-up delay-${index + 1}`}
          >
            <MaterialIcon
              name={step.icon}
              className="mb-stack-sm text-[32px] text-primary-container"
              decorative
            />
            <h3 className="mb-unit font-headline-md text-headline-md text-on-surface">
              {step.title}
            </h3>
            <p className="font-body-md text-body-md text-on-surface-variant">
              {step.description}
            </p>
          </Card>
        ))}
      </ol>
    </section>
  );
}
