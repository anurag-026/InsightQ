import type { Metadata } from "next";
import { Card } from "@/components/ui/Card";
import { UploadInterviewForm } from "@/components/features/upload/UploadInterviewForm";

export const metadata: Metadata = {
  title: "Setup Your Interview",
  description:
    "Upload your resume and configure your target company and role to generate hyper-tailored interview questions.",
  alternates: { canonical: "/upload" },
  robots: { index: false, follow: true },
};

export default function UploadPage() {
  return (
    <section className="mx-auto mt-stack-lg max-w-2xl animate-fade-in-up">
      <Card padding="none" radius="xl" className="p-margin-desktop">
        <h1 className="mb-stack-md text-center font-headline-lg text-headline-lg text-on-surface">
          Setup Your Interview
        </h1>
        <UploadInterviewForm />
      </Card>
    </section>
  );
}
