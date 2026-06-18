import { Button } from "@/components/ui/Button";
import { ctaRoute } from "@/config/navigation";

export function HeroSection() {
  return (
    <section
      aria-labelledby="hero-heading"
      className="text-center max-w-3xl mx-auto space-y-stack-md pt-margin-desktop"
    >
      <h1
        id="hero-heading"
        className="font-display text-display text-on-surface tracking-tight animate-fade-in-up"
      >
        Nail Your Next Interview with{" "}
        <br className="hidden md:block" />
        AI-Tailored Questions
      </h1>

      <p className="font-body-lg text-body-lg text-on-surface-variant animate-fade-in-up delay-1">
        Upload your resume and get custom interview questions designed
        specifically for your target company and role. Precision preparation
        for high-performance candidates.
      </p>

      <div className="pt-stack-sm animate-fade-in-up delay-2">
        <Button href={ctaRoute} size="lg">
          Upload Resume to Start
        </Button>
      </div>
    </section>
  );
}
