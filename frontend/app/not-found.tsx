import type { Metadata } from "next";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";

export const metadata: Metadata = {
  title: "Page Not Found",
  description: "The page you were looking for could not be found.",
  robots: { index: false, follow: false },
};

export default function NotFound() {
  return (
    <section className="mx-auto max-w-xl">
      <EmptyState
        icon="travel_explore"
        title="We couldn't find that page"
        description="The link may be broken or the page may have been moved."
        action={
          <Button href="/" size="md">
            Back to home
          </Button>
        }
      />
    </section>
  );
}
