# InsightQ Frontend — Complete Guide

This document explains **every meaningful file** in the InsightQ frontend, **why it is named the way it is**, whether that naming is a good practice, and **what makes this codebase production-ready and fast**.

For quick setup, see the root [`README.md`](../README.md).

---

## Table of contents

1. [What this frontend is](#1-what-this-frontend-is)
2. [Architecture at a glance](#2-architecture-at-a-glance)
3. [Naming conventions (and whether they are good)](#3-naming-conventions-and-whether-they-are-good)
4. [Root-level files](#4-root-level-files)
5. [The `app/` directory (routes & framework entry)](#5-the-app-directory-routes--framework-entry)
6. [The `components/` directory](#6-the-components-directory)
7. [The `config/` directory](#7-the-config-directory)
8. [The `lib/` directory](#8-the-lib-directory)
9. [The `services/` directory](#9-the-services-directory)
10. [The `types/` directory](#10-the-types-directory)
11. [The `public/` directory](#11-the-public-directory)
12. [User flow (how screens connect)](#12-user-flow-how-screens-connect)
13. [What makes this production-ready](#13-what-makes-this-production-ready)
14. [What makes this fast](#14-what-makes-this-fast)
15. [Gaps & future improvements](#15-gaps--future-improvements)

---

## 1. What this frontend is

InsightQ is an **AI-powered interview preparation** web app. The frontend is a **Next.js 16 App Router** application written in **TypeScript**, styled with **Tailwind CSS v4**, and organized so that:

- **Routes** live in `app/`
- **Reusable UI** lives in `components/ui/`
- **Screen-specific UI** lives in `components/features/`
- **Backend communication** lives in `services/` + `lib/api/`
- **Configuration** lives in `config/`
- **Shared types** live in `types/`

This separation is intentional: it keeps UI testable, secrets server-side, and the design system consistent as the product grows.

---

## 2. Architecture at a glance

```
┌─────────────────────────────────────────────────────────────────┐
│  Browser                                                         │
│  ┌──────────────┐   ┌────────────────────────────────────────┐  │
│  │ Client comps │   │ Server Components + Server Actions       │  │
│  │ ("use client")│   │ (default in App Router)                │  │
│  └──────┬───────┘   └──────────────────┬─────────────────────┘  │
└─────────┼──────────────────────────────┼────────────────────────┘
          │                              │
          ▼                              ▼
┌─────────────────┐          ┌──────────────────────┐
│ components/     │          │ services/            │
│  ui/ (primitives)│◄────────│  analysis.service    │
│  features/      │          └──────────┬───────────┘
│  layout/        │                     │
└────────┬────────┘                     ▼
         │                    ┌──────────────────────┐
         ▼                    │ lib/api/client.ts    │
┌─────────────────┐          │ (fetch → Spring API) │
│ app/globals.css │          └──────────────────────┘
│ (@theme tokens) │
└─────────────────┘
```

**Dependency rule (important):**

```
app/ → components/features → components/ui → design tokens (globals.css)
app/ → services → lib/api → config/env
```

Features should **never** call `fetch` directly. UI primitives should **never** import feature code.

---

## 3. Naming conventions (and whether they are good)

| Pattern | Example | Why | Good? |
|--------|---------|-----|-------|
| **PascalCase for React components** | `Button.tsx`, `ResultsScreen.tsx` | React ecosystem standard; matches component name | ✅ Yes |
| **camelCase for utilities & services** | `analysis.service.ts`, `analysis-session.ts` | JS/TS convention for non-component modules | ✅ Yes |
| **kebab-case for route folders** | `analysis/processing/` | Next.js URL segments are lowercase; folder = URL | ✅ Yes |
| **Dynamic route brackets** | `[id]/page.tsx` | Next.js convention for `/analysis/:id` | ✅ Yes |
| **Feature folder = product area** | `features/upload/` | Groups code by user journey, not by file type | ✅ Yes — scales well |
| **`.service.ts` suffix** | `analysis.service.ts` | Signals domain API layer (common in Angular/Nest; works here too) | ✅ Yes |
| **`config/` for static app config** | `site.ts`, `navigation.ts` | Single place for URLs, nav, env | ✅ Yes |
| **`lib/` for framework-agnostic helpers** | `cn.ts`, `validation/` | Next.js community convention | ✅ Yes |
| **`types/` for shared TS contracts** | `analysis.ts`, `ui.ts` | Clear separation from runtime code | ✅ Yes |
| **`actions.ts` in route folder** | `upload/actions.ts` | Next.js Server Actions colocated with route | ✅ Yes |
| **Semantic design tokens** | `text-on-surface`, `bg-primary-container` | Material You–style; theme-safe | ✅ Yes — excellent for dark mode |
| **`index.ts` barrel in `ui/`** | `components/ui/index.ts` | One import path for primitives | ✅ Yes — improves DX |

**Minor naming notes:**

- `GlobalError` in `error.tsx` is the default export name; the file is `error.tsx` per Next.js convention (not `GlobalError.tsx`). ✅ Correct for Next.
- `cn` is short for "classnames" — ubiquitous in Tailwind projects. ✅ Fine; well understood.
- `MOCK_QUESTIONS` in `lib/mock/questions.ts` — uppercase signals constant. ✅ Good.

---

## 4. Root-level files

### `package.json`

**What it does:** Declares dependencies, scripts, and project metadata.

| Script | Purpose |
|--------|---------|
| `dev` | Starts Next.js dev server (Turbopack) |
| `build` | Production build |
| `start` | Serves production build |
| `lint` | Runs ESLint |

**Key dependencies:** `next`, `react`, `react-dom`, `tailwindcss`, `zod`, `clsx`, `tailwind-merge`, `next-themes`.

**Naming:** Standard npm manifest. ✅

---

### `package-lock.json`

**What it does:** Locks exact dependency versions for reproducible installs.

**Naming:** npm default. ✅

---

### `tsconfig.json`

**What it does:** TypeScript compiler options.

**Notable settings:**
- `"strict": true` — catches null/undefined and typing mistakes early
- `"paths": { "@/*": ["./*"] }` — enables `@/components/ui` imports
- Next.js TypeScript plugin for route typing

**Naming:** Standard. ✅

---

### `next.config.ts`

**What it does:** Next.js configuration.

**Production concerns handled here:**
- `reactStrictMode: true` — double-invokes effects in dev to surface bugs
- `poweredByHeader: false` — removes `X-Powered-By: Next.js` fingerprint
- `compress: true` — gzip/brotli for responses
- **Security headers** on every route: HSTS, CSP, X-Frame-Options, Referrer-Policy, Permissions-Policy
- `images.formats: ["avif", "webp"]` — modern image formats when using `next/image`
- `experimental.optimizePackageImports` — tree-shakes `clsx` and `tailwind-merge`

**Naming:** Next.js required filename. ✅

---

### `next-env.d.ts`

**What it does:** Auto-generated TypeScript references for Next.js (do not edit manually).

**Naming:** Next.js convention. ✅

---

### `postcss.config.mjs`

**What it does:** Runs PostCSS with the Tailwind v4 plugin (`@tailwindcss/postcss`).

**Why `.mjs`:** ESM module format for config without `"type": "module"` in package.json.

**Naming:** Standard PostCSS config name. ✅

---

### `eslint.config.mjs`

**What it does:** ESLint 9 **flat config** using `eslint-config-next` (Core Web Vitals + TypeScript rules). Includes `jsx-a11y` checks via Next's preset.

**Naming:** ESLint 9 flat config convention. ✅

---

### `.env.example`

**What it does:** Documents required environment variables without secrets:

```
NEXT_PUBLIC_SITE_URL=http://localhost:3000
BACKEND_API_URL=http://localhost:8080
```

**Naming:** Industry standard for env templates. ✅

---

### `.gitignore`

**What it does:** Excludes `node_modules`, `.next`, `.env*.local`, build artifacts from git.

**Naming:** Standard. ✅

---

### `README.md`

**What it does:** Quick-start, stack overview, high-level structure. Points to this guide for depth.

**Naming:** Standard. ✅

---

## 5. The `app/` directory (routes & framework entry)

In Next.js App Router, **`app/` = your URL structure**. Each folder is a route segment; `page.tsx` is the UI for that route.

### `app/layout.tsx`

**What it does:** Root layout wrapping **every page**.

**Responsibilities:**
- Loads **Inter** and **Geist** via `next/font/google` (self-hosted, no layout shift)
- Sets global **SEO metadata** (`metadata`, `viewport`) from `siteConfig`
- Injects a **theme flash prevention** script before paint
- Wraps app in `ThemeProvider` (light/dark/system)
- Renders global chrome: skip link → `TopNavBar` → `<main id="main-content">` → `Footer`
- Imports `globals.css`

**Why `layout.tsx`:** Next.js reserved name for shared shells. ✅

---

### `app/page.tsx`

**What it does:** Landing page at `/`.

**Responsibilities:**
- Exports page-level `metadata` (title, canonical)
- Injects JSON-LD structured data (Organization, WebSite, SoftwareApplication)
- Composes `HeroSection` + `HowItWorksSection`

**Why `page.tsx`:** Next.js reserved name for route UI. ✅

---

### `app/globals.css`

**What it does:** **Design system source of truth** for the entire app.

**Contains:**
- `@import "tailwindcss"` — Tailwind v4 entry
- `@theme { ... }` — color, typography, spacing, radius tokens (Tailwind v4 CSS-first config)
- `html.dark { ... }` — dark theme overrides (semantic tokens only)
- Base resets (`html`, `body`, selection, scrollbar)
- Material Symbols font class defaults
- Animations: `fade-in-up`, `shimmer`, `hint-reveal`, stagger delays
- `prefers-reduced-motion` — disables animations for accessibility

**Why `globals.css`:** Next.js convention for global styles. ✅

**Why no `tailwind.config.js`:** Tailwind v4 supports CSS-first theming; tokens live here instead.

---

### `app/error.tsx`

**What it does:** **Route-level error boundary** (must be `"use client"`).

**Behavior:**
- Catches runtime errors in the route tree
- Logs to console (placeholder for Sentry/Datadog)
- Shows `EmptyState` with "Try again" (`reset()`) and "Back to home"

**Why `error.tsx`:** Next.js reserved name. ✅

---

### `app/not-found.tsx`

**What it does:** Custom **404 page**.

**Behavior:**
- `robots: { index: false }` — don't index 404s
- `EmptyState` with link home

**Why `not-found.tsx`:** Next.js reserved name. ✅

---

### `app/manifest.ts`

**What it does:** Generates `/manifest.webmanifest` for **PWA installability**.

**Contains:** App name, icons (192/512), theme colors, `display: standalone`.

**Why `manifest.ts`:** Next.js Metadata Route convention (replaces static `manifest.json`). ✅

---

### `app/robots.ts`

**What it does:** Generates `/robots.txt`.

**Rules:**
- Allow `/`
- Disallow `/api/`, `/analysis/`, `/upload` (private/user flows)
- Points to sitemap

**Why `robots.ts`:** Next.js Metadata Route. ✅

---

### `app/sitemap.ts`

**What it does:** Generates `/sitemap.xml` for search engines.

**Lists:** `/`, `/upload`, `/pricing`, `/faq` (latter two are placeholders — routes not built yet).

**Why `sitemap.ts`:** Next.js Metadata Route. ✅

---

### `app/upload/page.tsx`

**What it does:** Upload/setup screen at `/upload`.

**Responsibilities:**
- Page metadata (`noindex` but `follow`)
- Wraps `UploadInterviewForm` in a `Card`
- Max-width constraint for form readability

**Why folder `upload`:** Matches product language ("upload resume"). ✅

---

### `app/upload/actions.ts`

**What it does:** **Server Action** for resume scan.

```ts
"use server";
export async function submitResumeAnalysis(payload) {
  return analysisService.scanResume(payload);
}
```

**Why here:** Colocated with the upload route; keeps `BACKEND_API_URL` server-only.

**Note:** Form currently uses mock flow + `sessionStorage`; this action is ready for backend wiring.

**Why `actions.ts`:** Next.js community convention for Server Actions in a route folder. ✅

---

### `app/analysis/processing/page.tsx`

**What it does:** Processing/loading screen at `/analysis/processing`.

**Responsibilities:**
- `metadata` with `noindex`
- `<Suspense>` around `ProcessingScreen` with `Skeleton` fallback
- `aria-busy` + screen-reader loading text

**Why `processing`:** Describes user-visible state (analysis in progress). ✅

---

### `app/analysis/[id]/page.tsx`

**What it does:** Results screen at `/analysis/:id` (e.g. `/analysis/demo`).

**Responsibilities:**
- `generateMetadata` with dynamic `id`
- `<Suspense>` with skeleton fallback matching results layout
- Passes `analysisId` to `ResultsScreen`

**Why `[id]`:** Next.js dynamic segment syntax. ✅

---

## 6. The `components/` directory

Components are split by **role**, not by technology. This is a production-grade pattern.

```
components/
├── ui/          → dumb, reusable primitives (design system)
├── layout/      → global chrome (nav, footer)
├── theme/       → dark/light mode
├── seo/         → structured data helper
└── features/    → screen-specific composites
```

---

### `components/ui/` — Design system primitives

These are **domain-agnostic** building blocks. They only know about design tokens, not interview logic.

| File | What it does | Naming |
|------|--------------|--------|
| **`index.ts`** | Barrel export — `import { Button, Card } from "@/components/ui"` | ✅ Standard barrel pattern |
| **`Button.tsx`** | Primary interactive control. Variants: primary/secondary/ghost/danger. Sizes: sm/md/lg. Supports `href` (renders Link), `loading`, `iconLeft`/`iconRight`, `fullWidth`. Uses `forwardRef`. | ✅ Clear, single responsibility |
| **`Card.tsx`** | Surface container. Variants: elevated/outlined/filled. Subcomponents: `Card.Header`, `Card.Title`, `Card.Description`, `Card.Content`, `Card.Footer`. `interactive` for hover lift. | ✅ Compound component pattern |
| **`Badge.tsx`** | Status/category pill. Tones: neutral, primary, secondary, success, warning, danger. | ✅ Semantic `tone` API |
| **`Alert.tsx`** | Inline status message. Statuses: info/success/warning/error. Correct `role="alert"` vs `role="status"`. Optional dismiss. | ✅ Matches ARIA live region semantics |
| **`EmptyState.tsx`** | "Nothing here" placeholder with icon, title, description, optional action. | ✅ Explicit intent vs random centered text |
| **`Skeleton.tsx`** | Loading placeholder blocks. Variants: text/rect/circle. `SkeletonText` for multi-line. Always `aria-hidden`. | ✅ Standard loading UX pattern |
| **`Spinner.tsx`** | Indeterminate loader. Inherits `currentColor`. Optional `label` for screen readers. | ✅ |
| **`Tabs.tsx`** | Accessible tab list (WAI-ARIA APG). Arrow/Home/End keyboard nav, roving tabindex. Generic over tab id type. | ✅ Generic reusable primitive |
| **`Input.tsx`** | Labeled text input with error state, `aria-invalid`, `aria-describedby`. | ✅ Form primitive |
| **`Container.tsx`** | Max-width (1200px) + responsive horizontal padding shell. | ✅ Layout primitive |
| **`MaterialIcon.tsx`** | Google Material Symbols glyph wrapper. `decorative` vs `label` for a11y. | ✅ Descriptive |
| **`VisuallyHidden.tsx`** | Screen-reader-only content (`sr-only`). Explicit wrapper vs raw class. | ✅ Self-documenting |

**Why `ui/` not `components/` flat:** Separates primitives from features — the most important scalability decision in the codebase. ✅

---

### `components/layout/` — Global chrome

| File | What it does | Naming |
|------|--------------|--------|
| **`TopNavBar.tsx`** | Sticky header: Logo, primary nav (desktop), ThemeToggle, CTA button. `role="banner"`. | ✅ Descriptive; `NavBar` is common |
| **`Footer.tsx`** | Site footer with legal/support links. `role="contentinfo"`. | ✅ |
| **`Logo.tsx`** | Brand link to `/` with psychology icon + site name. | ✅ |

**Why `layout/`:** Distinguishes app shell from page content. ✅

---

### `components/theme/` — Theming

| File | What it does | Naming |
|------|--------------|--------|
| **`ThemeProvider.tsx`** | Thin wrapper around `next-themes` `ThemeProvider`. | ✅ |
| **`ThemeToggle.tsx`** | Client-only light/dark toggle. Avoids hydration mismatch with `mounted` guard. | ✅ |

**Why separate from `ui/`:** Theme is infrastructure, not a visual primitive. ✅

---

### `components/seo/` — Search & structured data

| File | What it does | Naming |
|------|--------------|--------|
| **`JsonLd.tsx`** | Renders `<script type="application/ld+json">` for schema.org data. | ✅ JSON-LD is the standard term |

---

### `components/features/` — Screen-specific UI

Feature components **compose** `ui/` primitives and may use hooks, router, session storage. They know about the product; primitives do not.

#### `features/landing/`

| File | What it does |
|------|--------------|
| **`HeroSection.tsx`** | Landing hero: headline, subcopy, CTA to `/upload`. Staggered entry animation. |
| **`HowItWorksSection.tsx`** | 3-step explainer in a responsive grid. Uses `Card` + `MaterialIcon`. |

**Why `landing/`:** Matches route purpose, not URL (`/`). ✅

#### `features/upload/`

| File | What it does |
|------|--------------|
| **`UploadInterviewForm.tsx`** | Client form: resume + company + role. Validates, saves session, navigates to processing. Uses `Alert` for errors, `Button` loading state. |
| **`ResumeDropzone.tsx`** | Drag-and-drop file picker. Keyboard accessible (`role="button"`, Enter/Space). Validates via `validateResumeFile`. |

**Why `upload/`:** Matches `/upload` route domain. ✅

#### `features/processing/`

| File | What it does |
|------|--------------|
| **`ProcessingScreen.tsx`** | Cycles through processing messages, animated progress bar (`role="progressbar"`), then redirects to `/analysis/demo`. `aria-live="polite"`. |

#### `features/results/`

| File | What it does |
|------|--------------|
| **`ResultsScreen.tsx`** | Results page shell: header card, tabs, question list or `EmptyState`, "Start Over" CTA. Resolves session from URL → sessionStorage → demo fallback. |
| **`QuestionTabs.tsx`** | Thin wrapper around `Tabs` with `QUESTION_TABS` config and `idPrefix="questions"`. |
| **`QuestionCard.tsx`** | Single question: category/difficulty badges, expandable hint (`aria-expanded`, `aria-controls`). |

**Why `features/results/` not `features/analysis/`:** "Results" is what the user sees; `analysis` is the URL namespace. Both are valid; current naming is user-centric. ✅

---

## 7. The `config/` directory

Configuration is **data**, not logic. One place to change URLs, nav links, and env validation.

| File | What it does | Naming |
|------|--------------|--------|
| **`site.ts`** | Site name, tagline, description, keywords, URL, OG image, Twitter handle, contact emails, legal year. Exported as `siteConfig`. | ✅ `site` = branding/SEO constants |
| **`navigation.ts`** | `primaryNav`, `footerNav`, `ctaRoute`. Typed `NavLink` with Next.js `Route` type. | ✅ |
| **`env.ts`** | Zod-validated environment variables. Fails fast at import if invalid. Separates server (`BACKEND_API_URL`) from client (`NEXT_PUBLIC_*`). | ✅ Critical for production safety |

**Why `config/` not `constants/`:** `config` implies environment + app setup; `lib/constants/` holds domain constants (upload limits). Good split. ✅

---

## 8. The `lib/` directory

`lib/` holds **framework-agnostic utilities** — code that could theoretically be reused outside Next.js.

### `lib/cn.ts`

**What it does:** Combines `clsx` + `tailwind-merge` with **custom token awareness** so `text-on-primary` (color) doesn't conflict with `text-label-md` (font size).

**Why `cn`:** Universal shorthand in Tailwind codebases. ✅

---

### `lib/api/client.ts`

**What it does:** Typed `fetch` wrapper for the Spring Boot backend.

**Features:**
- Builds URLs from `env.BACKEND_API_URL`
- JSON and FormData body helpers
- `ApiError` class with status + body
- Supports Next.js `next` cache options on fetch

**Why `api/client.ts`:** Clear layering — not a "service" (no domain logic), not a "util" (too substantial). ✅

---

### `lib/constants/upload.ts`

**What it does:** Upload constraints shared across validation and UI.

- `MAX_RESUME_SIZE_BYTES` (5 MB)
- `ACCEPTED_RESUME_MIME_TYPES`, `ACCEPTED_RESUME_EXTENSIONS`
- `ACCEPTED_RESUME_ACCEPT_ATTR` for `<input accept>`
- `SESSION_ANALYSIS_KEY` for sessionStorage

**Why `constants/upload.ts`:** Domain-grouped constants. ✅

---

### `lib/validation/resume.ts`

**What it does:** Client-side file validation before upload (size, MIME, extension).

**Why `validation/`:** Separates validation rules from UI components. ✅

---

### `lib/session/analysis-session.ts`

**What it does:** Read/write/clear `AnalysisSession` in `sessionStorage`. `sessionFromSearchParams` helper.

**Why `session/`:** Groups browser persistence logic. ✅

---

### `lib/mock/questions.ts`

**What it does:** Demo data until backend is fully wired.

- `MOCK_QUESTIONS` — 6 sample questions across tabs
- `PROCESSING_MESSAGES` — loading screen copy
- `getQuestionsForTab`, `buildResultsSubtitle`, `formatProcessingMessage`

**Why `mock/`:** Clearly signals temporary/demo data. ✅

---

## 9. The `services/` directory

| File | What it does | Naming |
|------|--------------|--------|
| **`analysis.service.ts`** | Domain API for resume analysis: `scanResume`, `getAnalysis`, `evaluateResponse`. Uses `lib/api/client`. | ✅ `.service.ts` = backend boundary |

**Why `services/` not `api/`:** `lib/api` is the HTTP client; `services` adds domain methods and payload shaping. Clean separation. ✅

---

## 10. The `types/` directory

| File | What it does | Naming |
|------|--------------|--------|
| **`analysis.ts`** | TypeScript contracts mirroring Spring Boot DTOs: `AnalysisResult`, `InterviewQuestion`, `EvaluationRequest`, enums (`Seniority`, `QuestionType`, etc.). | ✅ Backend-aligned |
| **`ui.ts`** | Frontend-only types: `QuestionTabId`, `DisplayQuestion`, `AnalysisSession`, `QUESTION_TABS`. | ✅ Separates API shape from UI shape |

**Why two type files:** Backend DTOs ≠ what the UI displays (e.g. `DisplayQuestion` has `tab` and `hint`; API has `expectedDirection`). ✅ Good boundary.

---

## 11. The `public/` directory

**What it does:** Static files served at the URL root.

**Expected assets (referenced in code):**
- `favicon.ico`, `apple-touch-icon.png`
- `icon-192.png`, `icon-512.png` (PWA)
- `og-image.png` (Open Graph)

**Naming:** Next.js convention — `public/` maps to `/`. ✅

---

## 12. User flow (how screens connect)

```
/  (landing)
  └─► Hero CTA → /upload

/upload
  └─► Form submit → sessionStorage + /analysis/processing?company=&role=

/analysis/processing
  └─► Timed messages → /analysis/demo?company=&role=

/analysis/[id]
  └─► Tabbed questions (mock data) → "Start Over" → /upload
```

**Session continuity:** Company/role travel via URL params and `sessionStorage` (`insightq:analysis-session`).

---

## 13. What makes this production-ready

### Architecture & maintainability

| Strength | Where |
|----------|-------|
| **Strict layer separation** | UI → features → services → API |
| **No fetch in components** | All backend I/O in `services/` |
| **Server Actions ready** | `upload/actions.ts` keeps secrets server-side |
| **Env validation at boot** | `config/env.ts` (Zod) — fail fast, not at runtime |
| **Typed API contracts** | `types/analysis.ts` mirrors backend |
| **Reusable UI system** | 13 primitives + barrel export |
| **Feature folders scale** | Add `features/pricing/` when needed |

### Security

| Strength | Where |
|----------|-------|
| **Security headers on every response** | `next.config.ts` (HSTS, CSP, X-Frame-Options, etc.) |
| **No `X-Powered-By` header** | `poweredByHeader: false` |
| **Server-only backend URL** | `BACKEND_API_URL` not prefixed with `NEXT_PUBLIC_` |
| **CSP restricts script/style sources** | `next.config.ts` |
| **`.env.local` gitignored** | Secrets not in repo |

### SEO & discoverability

| Strength | Where |
|----------|-------|
| **Metadata API** | Every route exports `metadata` |
| **Canonical URLs** | Per-page `alternates.canonical` |
| **Open Graph + Twitter cards** | `app/layout.tsx` |
| **JSON-LD structured data** | Landing page (Organization, WebSite, SoftwareApplication) |
| **Sitemap + robots.txt** | `sitemap.ts`, `robots.ts` |
| **PWA manifest** | `manifest.ts` |
| **Smart robots rules** | Private flows (`/upload`, `/analysis/`) disallowed |

### Accessibility (a11y)

| Strength | Where |
|----------|-------|
| **Skip to main content link** | `app/layout.tsx` |
| **Semantic landmarks** | `banner`, `main`, `contentinfo`, `nav` |
| **WAI-ARIA tabs** | `Tabs.tsx` — keyboard nav, roving tabindex |
| **Form accessibility** | `Input` — labels, `aria-invalid`, error `role="alert"` |
| **Loading announcements** | `VisuallyHidden` + `aria-busy` on skeletons |
| **Progressbar semantics** | `ProcessingScreen` |
| **Live regions** | `Alert` (alert vs status), processing `aria-live` |
| **Decorative vs meaningful icons** | `MaterialIcon` `decorative` / `label` |
| **Reduced motion** | `globals.css` disables animations |
| **Focus visible rings** | All interactive primitives |

### Resilience & UX states

| Strength | Where |
|----------|-------|
| **Error boundary** | `app/error.tsx` with retry |
| **Custom 404** | `app/not-found.tsx` |
| **Suspense fallbacks** | Processing + results pages |
| **Loading states** | `Skeleton`, `Spinner`, `Button.loading` |
| **Empty states** | `EmptyState` on results tabs, 404, errors |
| **Inline errors** | `Alert` on forms and dropzone |
| **Client-side validation** | Resume size/type before upload |

### Theming

| Strength | Where |
|----------|-------|
| **Semantic color tokens** | `globals.css` — components never use raw hex |
| **Dark mode** | `html.dark` overrides tokens only |
| **No theme flash** | Inline script in `layout.tsx` before paint |
| **System preference** | `next-themes` with `defaultTheme="system"` |

### Developer experience

| Strength | Where |
|----------|-------|
| **TypeScript strict mode** | `tsconfig.json` |
| **`@/*` path aliases** | Clean imports |
| **`cn()` with token-aware merge** | Safe className overrides |
| **Barrel exports** | `components/ui/index.ts` |
| **ESLint + a11y rules** | `eslint.config.mjs` |
| **Documented conventions** | This guide + README |

### Observability (hooks ready)

| Strength | Where |
|----------|-------|
| **Error logging placeholder** | `error.tsx` — ready for Sentry |
| **`ApiError` with status + body** | `lib/api/client.ts` — ready for error reporting |

---

## 14. What makes this fast

### Framework & build

| Optimization | Impact |
|--------------|--------|
| **Next.js 16 App Router** | Server Components by default — less JS shipped to browser |
| **Turbopack (dev)** | Faster local iteration |
| **Static prerendering** | `/`, `/upload`, `/analysis/processing` pre-rendered at build |
| **`optimizePackageImports`** | Tree-shakes `clsx`, `tailwind-merge` — smaller bundles |
| **`compress: true`** | gzip/brotli on responses |
| **`productionBrowserSourceMaps: false`** | Smaller deploy artifacts |

### Fonts & assets

| Optimization | Impact |
|--------------|--------|
| **`next/font/google`** | Self-hosts Inter + Geist — no external font CSS blocking render |
| **`display: "swap"`** | Text visible during font load |
| **`preconnect` to fonts.gstatic.com** | Faster Material Symbols load |
| **AVIF/WebP image formats** | Configured for `next/image` when used |

### CSS

| Optimization | Impact |
|--------------|--------|
| **Tailwind v4 CSS-first** | No large JS config; purged unused styles at build |
| **Semantic tokens in CSS** | No runtime theme JS beyond class toggle |
| **Hidden scrollbar** | Cleaner UX without extra JS |

### React patterns

| Optimization | Impact |
|--------------|--------|
| **Server Components for static shells** | Layout, landing sections, metadata — zero client hydration |
| **`"use client"` only where needed** | Forms, theme toggle, tabs, processing timers — minimal client boundary |
| **Suspense boundaries** | Progressive loading; don't block entire page |
| **`useMemo` for session resolution** | Avoids recalculating on unrelated renders |

### Network & data

| Optimization | Impact |
|--------------|--------|
| **Server-side API calls** | Backend URL and future auth tokens never in browser bundle |
| **Client validation before upload** | Rejects bad files without a round trip |
| **sessionStorage for flow state** | No server round trip for company/role between steps |

### Perceived performance

| Optimization | Impact |
|--------------|--------|
| **Skeleton fallbacks** | Layout stable during load — feels faster |
| **Staggered `fade-in-up` animations** | Polished entry without heavy libraries |
| **Theme flash prevention** | No jarring light→dark repaint on load |
| **Sticky nav** | Instant navigation context |

---

## 15. Gaps & future improvements

Honest list of what is **not** production-complete yet:

| Gap | Notes |
|-----|-------|
| **Backend not wired to upload form** | `submitResumeAnalysis` exists; form uses mock flow |
| **Seniority not collected** | Required by API but missing from form |
| **Placeholder routes** | `/pricing`, `/faq`, `/terms`, etc. in nav/sitemap but no pages |
| **No `loading.tsx` files** | Suspense fallbacks exist inline instead |
| **No global error telemetry** | Console only — add Sentry |
| **No tests** | Unit/e2e tests not yet added |
| **PWA icons** | Referenced in manifest; ensure files exist in `public/` |
| **ThemeToggle ESLint** | `setState in useEffect` for hydration guard — common pattern, may need eslint exception |

These are normal for an MVP frontend with a solid foundation.

---

## Quick reference: where to put new code

| I need to… | Put it in… |
|------------|------------|
| Add a new page/route | `app/<route>/page.tsx` |
| Add a reusable button-like thing | `components/ui/` |
| Add screen-specific UI | `components/features/<area>/` |
| Call the backend | `services/<domain>.service.ts` |
| Add a shared helper | `lib/<area>/` |
| Add env vars | `.env.example` + `config/env.ts` |
| Add a nav link | `config/navigation.ts` |
| Change brand/SEO text | `config/site.ts` |
| Change colors/fonts/spacing | `app/globals.css` `@theme` |
| Add API types | `types/analysis.ts` |
| Add UI-only types | `types/ui.ts` |

---

*Last updated to reflect the UI primitive layer (`Card`, `Badge`, `Alert`, `EmptyState`, `Skeleton`, `Spinner`, `Tabs`, `VisuallyHidden`) and feature refactors.*
