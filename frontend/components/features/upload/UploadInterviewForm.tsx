"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Alert } from "@/components/ui/Alert";
import { MaterialIcon } from "@/components/ui/MaterialIcon";
import { ResumeDropzone } from "@/components/features/upload/ResumeDropzone";
import { saveAnalysisSession } from "@/lib/session/analysis-session";

export function UploadInterviewForm() {
  const router = useRouter();
  const [file, setFile] = useState<File | null>(null);
  const [company, setCompany] = useState("");
  const [role, setRole] = useState("");
  const [submitError, setSubmitError] = useState<string | undefined>();
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError(undefined);

    const trimmedCompany = company.trim();
    const trimmedRole = role.trim();

    if (!file) {
      setSubmitError("Please upload your resume to continue.");
      return;
    }
    if (!trimmedCompany) {
      setSubmitError("Target company is required.");
      return;
    }
    if (!trimmedRole) {
      setSubmitError("Target role is required.");
      return;
    }

    setIsSubmitting(true);

    saveAnalysisSession({
      company: trimmedCompany,
      role: trimmedRole,
      fileName: file.name,
    });

    const params = new URLSearchParams({
      company: trimmedCompany,
      role: trimmedRole,
    });

    router.push(`/analysis/processing?${params.toString()}`);
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-stack-lg" noValidate>
      <ResumeDropzone file={file} onFileChange={setFile} />

      <div className="space-y-stack-md">
        <Input
          label="Target Company"
          placeholder="e.g., Google"
          value={company}
          onChange={(e) => setCompany(e.target.value)}
          autoComplete="organization"
          required
        />
        <Input
          label="Target Role"
          placeholder="e.g., Senior Frontend Engineer"
          value={role}
          onChange={(e) => setRole(e.target.value)}
          autoComplete="organization-title"
          required
        />
      </div>

      {submitError ? <Alert status="error">{submitError}</Alert> : null}

      <Button
        type="submit"
        fullWidth
        size="lg"
        className="py-4"
        loading={isSubmitting}
        iconRight={
          !isSubmitting ? (
            <MaterialIcon name="arrow_forward" className="text-sm" decorative />
          ) : undefined
        }
      >
        {isSubmitting ? "Generating…" : "Generate My Interview"}
      </Button>
    </form>
  );
}
