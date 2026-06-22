"use client";

import { useState } from "react";
import { MaterialIcon } from "@/components/ui/MaterialIcon";
import { FontScaleProvider } from "@/components/features/study/FontScaleProvider";
import { StudySidebar } from "@/components/features/study/StudySidebar";
import { ZoomToolbar } from "@/components/features/study/ZoomToolbar";

interface StudyShellProps {
  children: React.ReactNode;
}

export function StudyShell({ children }: StudyShellProps) {
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <FontScaleProvider>
      <div className="mx-auto flex min-h-[calc(100vh-8rem)] w-full max-w-[1600px] px-margin-mobile md:px-margin-desktop">
        <StudySidebar
          mobileOpen={mobileOpen}
          onMobileClose={() => setMobileOpen(false)}
        />

        <div className="flex min-w-0 flex-1 flex-col">
          <div className="no-print mb-stack-md flex flex-wrap items-center justify-between gap-stack-sm border-b border-outline-variant pb-stack-sm lg:pl-stack-md">
            <button
              type="button"
              className="inline-flex items-center gap-unit rounded-lg border border-outline-variant px-stack-sm py-stack-sm font-label-md text-label-md text-on-surface lg:hidden"
              onClick={() => setMobileOpen(true)}
              aria-expanded={mobileOpen}
              aria-controls="study-mobile-nav"
            >
              <MaterialIcon name="menu" className="text-[20px]" decorative />
              Menu
            </button>
            <ZoomToolbar />
          </div>

          <div className="min-w-0 flex-1 px-0 pb-stack-lg lg:pl-stack-md lg:pr-stack-sm">
            {children}
          </div>
        </div>
      </div>
    </FontScaleProvider>
  );
}
