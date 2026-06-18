import Link from "next/link";
import { Container } from "@/components/ui/Container";
import { Button } from "@/components/ui/Button";
import { Logo } from "@/components/layout/Logo";
import { ThemeToggle } from "@/components/theme/ThemeToggle";
import { primaryNav, ctaRoute } from "@/config/navigation";

export function TopNavBar() {
  return (
    <header
      role="banner"
      className="bg-surface-container-lowest border-b border-outline-variant w-full sticky top-0 z-50"
    >
      <Container className="flex justify-between items-center h-16">
        <Logo />

        <nav
          aria-label="Primary"
          className="hidden md:flex gap-gutter items-center"
        >
          {primaryNav.map((item) => (
            <Link
              key={item.href as string}
              href={item.href as string}
              className="font-label-md text-label-md text-on-surface-variant hover:text-primary transition-colors"
            >
              {item.label}
            </Link>
          ))}
        </nav>

        <div className="flex items-center gap-stack-sm">
          <ThemeToggle />
          <Button href={ctaRoute} size="md">
            Get Started
          </Button>
        </div>
      </Container>
    </header>
  );
}
