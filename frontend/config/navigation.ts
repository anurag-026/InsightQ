import type { Route } from "next";

export interface NavLink {
  label: string;
  href: Route | string;
  external?: boolean;
}

/** Top navigation links shown in the global header. */
export const primaryNav: ReadonlyArray<NavLink> = [
  { label: "Study", href: "/study" },
  { label: "Resume", href: "/resume" },
];

/** Footer links grouped for legal / support. */
export const footerNav: ReadonlyArray<NavLink> = [
  { label: "Question Bank", href: "/study/question-bank" },
  { label: "BankStack", href: "/study/bankstack" },
  { label: "Streamflix", href: "/study/streamflix" },
];
