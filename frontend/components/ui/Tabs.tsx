"use client";

import { useRef, type KeyboardEvent, type ReactNode } from "react";
import { cn } from "@/lib/cn";
import { MaterialIcon } from "@/components/ui/MaterialIcon";

export interface TabItem<T extends string> {
  id: T;
  label: ReactNode;
  /** Optional leading Material Symbols glyph. */
  icon?: string;
  disabled?: boolean;
}

interface TabsProps<T extends string> {
  items: ReadonlyArray<TabItem<T>>;
  value: T;
  onValueChange: (id: T) => void;
  /** Required: describes the tab group for assistive tech. */
  "aria-label": string;
  /**
   * Prefix for generated `id`s. Tabs get `${idPrefix}-tab-${id}`, and panels
   * are expected at `${idPrefix}-panel-${id}` (rendered by the consumer).
   */
  idPrefix?: string;
  className?: string;
}

/**
 * Accessible, controlled tab list implementing the WAI-ARIA APG tabs pattern:
 * roving tabindex plus Arrow/Home/End keyboard navigation with automatic
 * activation. Panels are rendered by the consumer and wired up by `id`:
 *
 *   <Tabs items={items} value={v} onValueChange={setV} aria-label="…" idPrefix="q" />
 *   <div role="tabpanel" id="q-panel-foo" aria-labelledby="q-tab-foo">…</div>
 */
export function Tabs<T extends string>({
  items,
  value,
  onValueChange,
  idPrefix = "tabs",
  className,
  ...rest
}: TabsProps<T>) {
  const tabRefs = useRef<Map<T, HTMLButtonElement>>(new Map());

  const enabled = items.filter((t) => !t.disabled);

  const focusAndSelect = (id: T) => {
    onValueChange(id);
    tabRefs.current.get(id)?.focus();
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
    if (enabled.length === 0) return;
    const currentIndex = enabled.findIndex((t) => t.id === value);
    let nextIndex = currentIndex;

    switch (event.key) {
      case "ArrowRight":
      case "ArrowDown":
        nextIndex = (currentIndex + 1) % enabled.length;
        break;
      case "ArrowLeft":
      case "ArrowUp":
        nextIndex = (currentIndex - 1 + enabled.length) % enabled.length;
        break;
      case "Home":
        nextIndex = 0;
        break;
      case "End":
        nextIndex = enabled.length - 1;
        break;
      default:
        return;
    }

    event.preventDefault();
    const next = enabled[nextIndex];
    if (next) focusAndSelect(next.id);
  };

  return (
    <div
      role="tablist"
      aria-label={rest["aria-label"]}
      className={cn(
        "flex gap-gutter overflow-x-auto border-b border-outline-variant",
        className
      )}
    >
      {items.map((tab) => {
        const isActive = tab.id === value;
        return (
          <button
            key={tab.id}
            ref={(node) => {
              if (node) tabRefs.current.set(tab.id, node);
              else tabRefs.current.delete(tab.id);
            }}
            type="button"
            role="tab"
            id={`${idPrefix}-tab-${tab.id}`}
            aria-selected={isActive}
            aria-controls={`${idPrefix}-panel-${tab.id}`}
            tabIndex={isActive ? 0 : -1}
            disabled={tab.disabled}
            onClick={() => onValueChange(tab.id)}
            onKeyDown={handleKeyDown}
            className={cn(
              "inline-flex items-center gap-1 whitespace-nowrap px-unit pb-unit font-label-md text-label-md transition-colors",
              "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:rounded",
              "disabled:opacity-40 disabled:cursor-not-allowed",
              isActive
                ? "border-b-2 border-primary-container text-on-surface"
                : "text-on-surface-variant hover:text-on-surface"
            )}
          >
            {tab.icon ? (
              <MaterialIcon name={tab.icon} className="text-[18px]" decorative />
            ) : null}
            {tab.label}
          </button>
        );
      })}
    </div>
  );
}
