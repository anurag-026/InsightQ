"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { MaterialIcon } from "@/components/ui/MaterialIcon";
import { cn } from "@/lib/cn";
import {
  GRAND_TOTAL_QUESTIONS,
  PREP_PROJECTS,
  PREP_TOPICS,
} from "@/lib/constants/prep-data";
import { buildSearchIndex } from "@/lib/constants/prep-data";
import { TOTAL_QUESTION_COUNT } from "@/lib/constants/interview-questions";

interface StudySidebarProps {
  mobileOpen: boolean;
  onMobileClose: () => void;
}

function NavItem({
  href,
  label,
  count,
  active,
  onClick,
}: {
  href: string;
  label: string;
  count?: number;
  active: boolean;
  onClick?: () => void;
}) {
  return (
    <li>
      <Link
        href={href}
        onClick={onClick}
        className={cn(
          "flex items-center justify-between gap-unit rounded-lg px-stack-sm py-stack-sm font-label-md text-label-md transition-colors",
          "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary",
          active
            ? "bg-primary-fixed text-on-primary-fixed"
            : "text-on-surface-variant hover:bg-surface-container-low hover:text-on-surface"
        )}
        aria-current={active ? "page" : undefined}
      >
        <span className="min-w-0 truncate">{label}</span>
        {count !== undefined ? (
          <span
            className={cn(
              "shrink-0 rounded-full px-unit py-0.5 font-label-sm text-label-sm",
              active
                ? "bg-primary-container/30 text-on-primary-fixed"
                : "bg-surface-container text-on-surface-variant"
            )}
          >
            {count}
          </span>
        ) : null}
      </Link>
    </li>
  );
}

export function StudySidebar({ mobileOpen, onMobileClose }: StudySidebarProps) {
  const pathname = usePathname();
  const [query, setQuery] = useState("");
  const searchIndex = useMemo(() => buildSearchIndex(), []);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return [];
    return searchIndex.filter((item) => item.title.toLowerCase().includes(q)).slice(0, 12);
  }, [query, searchIndex]);

  const isActive = (href: string) =>
    pathname === href || (href !== "/study" && pathname.startsWith(href));

  const navContent = (
    <>
      <div className="mb-stack-md space-y-stack-sm">
        <label htmlFor="study-search" className="sr-only">
          Search questions
        </label>
        <div className="relative">
          <MaterialIcon
            name="search"
            className="text-[18px] text-on-surface-variant absolute left-stack-sm top-1/2 -translate-y-1/2"
            decorative
          />
          <input
            id="study-search"
            type="search"
            placeholder="Search questions…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="w-full rounded-lg border border-outline-variant bg-surface-container-lowest py-stack-sm pl-stack-lg pr-stack-sm font-body-md text-body-md text-on-surface placeholder:text-on-surface-variant focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          />
        </div>
        {filtered.length > 0 ? (
          <ul className="max-h-48 space-y-unit overflow-y-auto rounded-lg border border-outline-variant bg-surface-container-low p-stack-sm">
            {filtered.map((item) => (
              <li key={item.id}>
                <Link
                  href={
                    item.source === "legacy"
                      ? "/study/question-bank"
                      : `/study/${item.moduleSlug}`
                  }
                  onClick={onMobileClose}
                  className="block rounded-md px-unit py-unit font-label-sm text-label-sm text-on-surface-variant hover:bg-surface-container hover:text-on-surface"
                >
                  <span className="text-on-surface-variant">{item.moduleTitle}: </span>
                  Q{item.number} — {item.title.slice(0, 60)}
                  {item.title.length > 60 ? "…" : ""}
                </Link>
              </li>
            ))}
          </ul>
        ) : null}
      </div>

      <nav aria-label="Study navigation" className="space-y-stack-md">
        <div>
          <p className="mb-unit px-stack-sm font-label-sm text-label-sm uppercase tracking-wider text-on-surface-variant">
            Profile
          </p>
          <ul className="space-y-unit">
            <NavItem
              href="/resume"
              label="Resume"
              active={pathname === "/resume"}
              onClick={onMobileClose}
            />
          </ul>
        </div>

        <div>
          <p className="mb-unit px-stack-sm font-label-sm text-label-sm uppercase tracking-wider text-on-surface-variant">
            Projects
          </p>
          <ul className="space-y-unit">
            {PREP_PROJECTS.map((mod) => (
              <NavItem
                key={mod.slug}
                href={`/study/${mod.slug}`}
                label={mod.title}
                count={mod.questions.length}
                active={isActive(`/study/${mod.slug}`)}
                onClick={onMobileClose}
              />
            ))}
          </ul>
        </div>

        <div>
          <p className="mb-unit px-stack-sm font-label-sm text-label-sm uppercase tracking-wider text-on-surface-variant">
            Topics
          </p>
          <ul className="space-y-unit">
            {PREP_TOPICS.map((mod) => (
              <NavItem
                key={mod.slug}
                href={`/study/${mod.slug}`}
                label={mod.title}
                count={mod.questions.length}
                active={isActive(`/study/${mod.slug}`)}
                onClick={onMobileClose}
              />
            ))}
          </ul>
        </div>

        <div>
          <p className="mb-unit px-stack-sm font-label-sm text-label-sm uppercase tracking-wider text-on-surface-variant">
            Question bank
          </p>
          <ul className="space-y-unit">
            <NavItem
              href="/study/question-bank"
              label="Legacy bank"
              count={TOTAL_QUESTION_COUNT}
              active={isActive("/study/question-bank")}
              onClick={onMobileClose}
            />
          </ul>
        </div>
      </nav>

      <p className="mt-stack-lg px-stack-sm font-label-sm text-label-sm text-on-surface-variant">
        {GRAND_TOTAL_QUESTIONS} total questions across all modules
      </p>
    </>
  );

  return (
    <>
      <aside
        className={cn(
          "study-sidebar hidden w-[min(100%,280px)] shrink-0 flex-col border-r border-outline-variant bg-surface-container-lowest lg:flex",
          "sticky top-16 h-[calc(100vh-4rem)] overflow-y-auto p-stack-md"
        )}
      >
        {navContent}
      </aside>

      {mobileOpen ? (
        <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true">
          <button
            type="button"
            className="absolute inset-0 bg-inverse-surface/40"
            aria-label="Close menu"
            onClick={onMobileClose}
          />
          <aside className="study-sidebar absolute left-0 top-0 flex h-full w-[min(100%,320px)] flex-col overflow-y-auto border-r border-outline-variant bg-surface-container-lowest p-stack-md shadow-lg">
            <div className="mb-stack-md flex items-center justify-between">
              <span className="font-label-md text-label-md font-medium text-on-surface">
                Navigation
              </span>
              <button
                type="button"
                onClick={onMobileClose}
                className="rounded-lg p-unit text-on-surface-variant hover:bg-surface-container"
                aria-label="Close navigation"
              >
                <MaterialIcon name="close" className="text-[24px]" decorative />
              </button>
            </div>
            {navContent}
          </aside>
        </div>
      ) : null}
    </>
  );
}
