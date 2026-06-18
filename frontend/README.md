# InsightQ — Frontend

The Next.js (App Router) client for **InsightQ**, an AI-powered interview
prep platform. Built with TypeScript, Tailwind v4, and a strict separation
between UI, features, and services so that production concerns (security,
SEO, accessibility, observability) live in dedicated, swappable layers.

For the full product blueprint see `../InsightQ Documentation.txt`.

**📖 Full frontend documentation:** [`docs/FRONTEND_GUIDE.md`](FRONTEND_GUIDE.md) — every file explained, naming rationale, production-readiness, and performance.

---

## Tech stack

- **Next.js 16** (App Router, Turbopack, RSC)
- **React 19** + TypeScript (strict mode)
- **Tailwind CSS v4** with CSS-first `@theme` design tokens
- **Zod** for runtime env + payload validation
- **clsx + tailwind-merge** for safe class composition
- **next/font** for Inter + Geist; Google Material Symbols via CSS link

## Local development

```bash
cp .env.example .env.local
npm install
npm run dev
```

Then open <http://localhost:3000>.

## Scripts

| Command          | Purpose                          |
| ---------------- | -------------------------------- |
| `npm run dev`    | Start the dev server (Turbopack) |
| `npm run build`  | Production build                 |
| `npm run start`  | Run the production build         |
| `npm run lint`   | ESLint (Next + TypeScript rules) |

## Project structure

```
frontend/
├─ app/                     # Next.js App Router (routes, layouts, metadata)
│  ├─ layout.tsx            # Root layout: fonts, SEO, nav, footer
│  ├─ page.tsx              # Screen 1 — Landing
│  ├─ upload/page.tsx       # Screen 2 — Upload workspace
│  ├─ analysis/[id]/page.tsx# Screens 3 & 4 — Processing + Results
│  ├─ sitemap.ts            # /sitemap.xml
│  ├─ robots.ts             # /robots.txt
│  ├─ manifest.ts           # PWA manifest
│  ├─ not-found.tsx         # 404
│  ├─ error.tsx             # Global error boundary
│  └─ globals.css           # Design tokens (@theme) + base styles
│
├─ components/
│  ├─ layout/               # TopNavBar, Footer, Logo (chrome)
│  ├─ ui/                   # Primitives: Button, Card, Tabs, Alert, …
│  ├─ theme/                # ThemeProvider, ThemeToggle
│  ├─ seo/                  # JsonLd helper
│  └─ features/             # Feature-scoped composites
│     ├─ landing/           #   Hero, HowItWorks
│     ├─ upload/            #   Form, Dropzone
│     ├─ processing/        #   Processing screen
│     └─ results/           #   Results, tabs, question cards
│
├─ services/                # Domain API services (analysis.service, …)
├─ lib/                     # Framework-agnostic utils
│  ├─ cn.ts                 #   Tailwind-aware classnames
│  └─ api/client.ts         #   Typed fetch wrapper for the Spring backend
│
├─ config/
│  ├─ site.ts               # Site name, URL, SEO defaults
│  ├─ navigation.ts         # Header + footer link sets
│  └─ env.ts                # Zod-validated env (server + public)
│
├─ types/                   # Shared TS contracts mirroring backend DTOs
├─ public/                  # Static assets (icons, og images, …)
├─ next.config.ts           # Security headers, image config
└─ tsconfig.json            # `@/*` paths, strict TS
```

### Separation rationale

- **UI primitives** (`components/ui`) know nothing about features or data.
- **Feature components** (`components/features/<screen>`) compose primitives
  and may consume services but never call `fetch` directly.
- **Services** (`services/*`) own all backend I/O. UI never touches the
  backend URL directly — it goes through `lib/api/client.ts` which reads
  validated env in `config/env.ts`.
- **Config** is the only place env vars or hard-coded URLs are touched.

## SEO

- App Router `Metadata` API with sensible defaults in `app/layout.tsx`.
- Per-page overrides via exported `metadata` (canonical, OG, Twitter).
- `sitemap.ts` + `robots.ts` generate `/sitemap.xml` and `/robots.txt`.
- `manifest.ts` produces a PWA manifest for installability.
- `components/seo/JsonLd` emits structured data (Organization, WebSite,
  SoftwareApplication on `/`; FAQPage on programmatic landings).
- Inter font preloaded via `next/font`; Material Symbols loaded with
  `preconnect` for fast first paint.
- Skip-link, semantic landmarks (`header`, `main`, `footer`, `nav`) and
  reduced-motion fallbacks for accessibility.

## Security baseline

- `next.config.ts` applies `Strict-Transport-Security`, `X-Frame-Options`,
  `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy`, and a
  conservative `Content-Security-Policy` to every response.
- `poweredByHeader: false` to remove the `X-Powered-By` fingerprint.
- Server-only secrets must NOT use the `NEXT_PUBLIC_` prefix; enforced by
  Zod schemas in `config/env.ts`.
- `.env`, `.env.*.local` are gitignored; `.env.example` is the only env
  file in version control.
- API calls run server-side via the service layer so backend URLs and
  future auth tokens never reach the browser bundle.

## Adding a new screen

1. Create the route under `app/<segment>/page.tsx`.
2. Export `metadata` for SEO (title, description, canonical).
3. Build feature components in `components/features/<segment>/`.
4. Reuse primitives from `components/ui/` and the design tokens.
5. If the screen talks to the backend, add the call to
   `services/<domain>.service.ts` — never `fetch` from a component.
