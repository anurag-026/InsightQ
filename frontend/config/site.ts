/**
 * Central site configuration.
 * Edit values here to update name, description, URLs, and SEO defaults
 * across the entire application.
 */
export const siteConfig = {
  name: "InsightQ",
  shortName: "InsightQ",
  tagline: "Interview Prep & Resume",
  description:
    "Personal interview preparation library — resume, project deep-dives (BankStack, Streamflix), topic guides, and a full question bank with in-depth answers.",
  keywords: [
    "interview preparation",
    "technical interview",
    "Java interview",
    "Spring Boot interview",
    "system design interview",
    "behavioral interview",
    "resume",
    "BankStack",
    "Streamflix",
  ],
  url: process.env.NEXT_PUBLIC_SITE_URL ?? "https://insightq.app",
  ogImage: "/og-image.png",
  twitter: {
    handle: "@insightqapp",
  },
  contact: {
    email: "hello@insightq.app",
    support: "support@insightq.app",
  },
  legal: {
    company: "InsightQ",
    year: new Date().getFullYear(),
  },
} as const;

export type SiteConfig = typeof siteConfig;
