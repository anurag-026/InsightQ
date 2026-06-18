"use client";

import { useCallback, useRef, useState } from "react";
import { MaterialIcon } from "@/components/ui/MaterialIcon";
import { Alert } from "@/components/ui/Alert";
import { ACCEPTED_RESUME_ACCEPT_ATTR } from "@/lib/constants/upload";
import { validateResumeFile } from "@/lib/validation/resume";
import { cn } from "@/lib/cn";

interface ResumeDropzoneProps {
  file: File | null;
  onFileChange: (file: File | null) => void;
  error?: string;
}

export function ResumeDropzone({
  file,
  onFileChange,
  error,
}: ResumeDropzoneProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragActive, setDragActive] = useState(false);
  const [localError, setLocalError] = useState<string | undefined>();

  const displayError = error ?? localError;

  const handleFile = useCallback(
    (candidate: File | null) => {
      setLocalError(undefined);
      if (!candidate) {
        onFileChange(null);
        return;
      }
      const result = validateResumeFile(candidate);
      if (!result.valid) {
        setLocalError(result.error);
        onFileChange(null);
        return;
      }
      onFileChange(candidate);
    },
    [onFileChange]
  );

  const onDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setDragActive(true);
  };

  const onDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    setDragActive(false);
  };

  const onDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragActive(false);
    const dropped = e.dataTransfer.files[0];
    if (dropped) handleFile(dropped);
  };

  const onInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selected = e.target.files?.[0] ?? null;
    handleFile(selected);
  };

  return (
    <div className="space-y-unit">
      <div
        role="button"
        tabIndex={0}
        onClick={() => inputRef.current?.click()}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            inputRef.current?.click();
          }
        }}
        onDragOver={onDragOver}
        onDragLeave={onDragLeave}
        onDrop={onDrop}
        aria-label="Upload resume PDF or DOCX"
        className={cn(
          "border-2 border-dashed rounded-lg p-margin-desktop text-center cursor-pointer transition-colors group",
          "bg-surface-bright",
          dragActive || file
            ? "border-primary-container"
            : "border-outline-variant hover:border-primary-container",
          displayError && "border-error"
        )}
      >
        <input
          ref={inputRef}
          type="file"
          accept={ACCEPTED_RESUME_ACCEPT_ATTR}
          className="sr-only"
          onChange={onInputChange}
        />

        <MaterialIcon
          name={file ? "description" : "upload_file"}
          className={cn(
            "text-[48px] mb-stack-sm block mx-auto",
            file ? "text-primary-container" : "text-outline group-hover:text-primary-container"
          )}
          decorative
        />

        {file ? (
          <>
            <p className="font-label-md text-label-md text-on-surface font-medium mb-unit">
              {file.name}
            </p>
            <p className="font-body-md text-body-md text-on-surface-variant text-sm">
              Click or drop to replace
            </p>
          </>
        ) : (
          <>
            <p className="font-label-md text-label-md text-on-surface font-medium mb-unit">
              Drag &amp; drop your resume PDF
            </p>
            <p className="font-body-md text-body-md text-on-surface-variant text-sm">
              or click to browse files
            </p>
          </>
        )}
      </div>

      {displayError ? <Alert status="error">{displayError}</Alert> : null}
    </div>
  );
}
