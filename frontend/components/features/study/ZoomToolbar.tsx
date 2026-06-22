"use client";

import { Button } from "@/components/ui/Button";
import { MaterialIcon } from "@/components/ui/MaterialIcon";
import { useFontScale } from "@/components/features/study/FontScaleProvider";

export function ZoomToolbar() {
  const { scale, zoomIn, zoomOut, resetScale } = useFontScale();
  const percent = Math.round(scale * 100);

  return (
    <div
      className="study-toolbar flex items-center gap-unit rounded-lg border border-outline-variant bg-surface-container-lowest px-stack-sm py-unit"
      role="group"
      aria-label="Text size controls"
    >
      <Button
        variant="ghost"
        size="sm"
        type="button"
        onClick={zoomOut}
        aria-label="Decrease text size"
        iconLeft={
          <MaterialIcon name="text_decrease" className="text-[18px]" decorative />
        }
      >
        <span className="sr-only">Decrease</span>
      </Button>
      <span className="min-w-[3rem] text-center font-label-sm text-label-sm text-on-surface-variant">
        {percent}%
      </span>
      <Button
        variant="ghost"
        size="sm"
        type="button"
        onClick={zoomIn}
        aria-label="Increase text size"
        iconLeft={
          <MaterialIcon name="text_increase" className="text-[18px]" decorative />
        }
      >
        <span className="sr-only">Increase</span>
      </Button>
      <Button
        variant="ghost"
        size="sm"
        type="button"
        onClick={resetScale}
        aria-label="Reset text size"
        title="Reset (Ctrl+wheel also works)"
      >
        Reset
      </Button>
    </div>
  );
}
