/**
 * Central site configuration.
 * Edit values here to update name, description, URLs, and SEO defaults
 * across the entire application.
 */
export const siteConfig = {
  name: "InsightQ",
  shortName: "InsightQ",
  tagline: "AI-Tailored Interview Prep",
  description:
    "Upload your resume and get custom interview questions designed specifically for your target company and role. Precision preparation for high-performance candidates.",
  keywords: [
    "interview preparation",
    "AI interview questions",
    "resume analyzer",
    "technical interview",
    "behavioral interview",
    "FAANG interview prep",
    "tailored interview questions",
    "company specific interview",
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
