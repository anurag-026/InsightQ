"use client";

import { Tabs } from "@/components/ui/Tabs";
import { QUESTION_TABS, type QuestionTabId } from "@/types/ui";

interface QuestionTabsProps {
  activeTab: QuestionTabId;
  onTabChange: (tab: QuestionTabId) => void;
}

/**
 * Feature wrapper around the generic `Tabs` primitive. Owns the
 * question-category labels and the shared `questions` id namespace so the
 * results panel can wire `aria-labelledby`/`aria-controls` correctly.
 */
export function QuestionTabs({ activeTab, onTabChange }: QuestionTabsProps) {
  return (
    <Tabs
      items={QUESTION_TABS}
      value={activeTab}
      onValueChange={onTabChange}
      aria-label="Question categories"
      idPrefix="questions"
    />
  );
}
