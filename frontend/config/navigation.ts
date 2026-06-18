import type { Route } from "next";

export interface NavLink {
  label: string;
  href: Route | string;
  external?: boolean;
}

/** Top navigation links shown in the global header. */
export const primaryNav: ReadonlyArray<NavLink> = [
  { label: "Pricing", href: "/pricing" },
  { label: "FAQ", href: "/faq" },
];

/** Footer links grouped for legal / support. */
export const footerNav: ReadonlyArray<NavLink> = [
  { label: "Terms", href: "/terms" },
  { label: "Privacy", href: "/privacy" },
  { label: "Contact", href: "/contact" },
  { label: "Support", href: "/support" },
];

/** Primary call-to-action route used by Get Started / Upload buttons. */
export const ctaRoute = "/upload" as const;
