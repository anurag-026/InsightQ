import Link from "next/link";
import { footerNav } from "@/config/navigation";
import { siteConfig } from "@/config/site";

export function Footer() {
  return (
    <footer
      role="contentinfo"
      className="bg-surface border-t border-outline-variant w-full mt-auto"
    >
      <div className="flex flex-col md:flex-row justify-between items-center w-full px-margin-mobile md:px-margin-desktop py-stack-lg max-w-container-max mx-auto gap-stack-md">
        <p className="text-label-md font-label-md font-bold text-on-surface text-center md:text-left">
          &copy; {siteConfig.legal.year} {siteConfig.legal.company}.
          Precision-Minimalist Prep.
        </p>

        <nav aria-label="Footer" className="flex flex-wrap gap-gutter justify-center">
          {footerNav.map((link) => (
            <Link
              key={link.href as string}
              href={link.href as string}
              className="font-label-sm text-label-sm text-on-secondary-container hover:text-primary transition-colors"
            >
              {link.label}
            </Link>
          ))}
        </nav>
      </div>
    </footer>
  );
}
