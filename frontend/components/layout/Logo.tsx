import Link from "next/link";
import { MaterialIcon } from "@/components/ui/MaterialIcon";
import { siteConfig } from "@/config/site";
import { cn } from "@/lib/cn";

interface LogoProps {
  className?: string;
}

export function Logo({ className }: LogoProps) {
  return (
    <Link
      href="/"
      aria-label={`${siteConfig.name} home`}
      className={cn(
        "flex items-center gap-unit text-primary hover:opacity-90 transition-opacity",
        className
      )}
    >
      <MaterialIcon
        name="psychology"
        filled
        className="text-headline-md"
        decorative
      />
      <span className="text-headline-md font-headline-md font-bold">
        {siteConfig.name}
      </span>
    </Link>
  );
}
