"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Container } from "@/components/ui/Container";
import { Logo } from "@/components/layout/Logo";
import { ThemeToggle } from "@/components/theme/ThemeToggle";
import { primaryNav } from "@/config/navigation";
import { cn } from "@/lib/cn";

export function TopNavBar() {
  const pathname = usePathname();

  return (
    <header
      role="banner"
      className="sticky top-0 z-50 w-full border-b border-outline-variant bg-surface-container-lowest"
    >
      <Container className="flex h-16 items-center justify-between">
        <Logo />

        <nav
          aria-label="Primary"
          className="hidden items-center gap-gutter sm:flex"
        >
          {primaryNav.map((item) => {
            const active =
              pathname === item.href ||
              (item.href === "/study" && pathname.startsWith("/study"));
            return (
              <Link
                key={item.href as string}
                href={item.href as string}
                className={cn(
                  "font-label-md text-label-md transition-colors",
                  active
                    ? "text-primary-container font-medium"
                    : "text-on-surface-variant hover:text-primary"
                )}
                aria-current={active ? "page" : undefined}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="flex items-center gap-stack-sm">
          <ThemeToggle />
        </div>
      </Container>
    </header>
  );
}
