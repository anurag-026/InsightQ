# InsightQ: System Architecture & Integration Blueprint

*The Single Source of Truth for Frontend, Backend, AI Engine, and Data Flow*

---

## 1. Executive Summary & Value Proposition

InsightQ is an AI-powered interview prep and resume-tailoring platform. It bridges the gap between static resume bullet points and actual interview expectations for specific roles at target companies.

Unlike generic interview prep platforms, InsightQ parses a candidate's uploaded resume, analyzes the contextual challenges of a specific target company (e.g., system scale at Netflix, transactional safety at Stripe), and—when provided—maps the resume against an attached job description (JD) to generate a hyper-targeted list of behavioral, technical, and architectural questions.

**Authenticated Access:** Users sign in via native email/password or Google OAuth. Each account is limited to two analysis scans, ensuring fair platform usage while delivering high-value, personalized preparation.

### Selected Brand Identity

| | |
|---|---|
| **Name** | InsightQ |
| **Core Mission** | Shift preparation from "generic interview questions" to "highly contextualized, company-specific role matching." |

---

## 2. Global System Architecture

The application uses a decoupled Client-Server architecture designed for high throughput, sub-second parsing, and reliable streaming AI generations.

```
+---------------------------------------------------------------------------------+
|                                 1. FRONTEND                                     |
|                           Next.js (App Router) / React                          |
|  - Dynamic Landing Pages (SEO-optimized)  - Auth (Login, Sign-Up, Google OAuth)|
|  - Drag-and-Drop Resume + Optional JD     - Dynamic Analytics Dashboards        |
+----------------------------------------+----------------------------------------+
                                         | Secure REST API / JSON
                                         v
+---------------------------------------------------------------------------------+
|                                 2. BACKEND                                      |
|                               Spring Boot 3.x                                   |
|  - Apache Tika (Resume/JD Text Extraction) - Security & Auth Engine (JWT/OAuth)|
|  - Spring AI (LLM Context Orchestrator)   - Usage Quota Enforcer (2 scans/user) |
|  - Spring Security (Local + Google OAuth) - Rate Limiter & File Sanitizer       |
+----------------------------------------+----------------------------------------+
                                         |
         +-------------------------------+-------------------------------+
         | JPA / PostgreSQL Connections                                  | JSON / HTTPS (Spring AI)
         v                                                               v
+----------------------------------------+             +----------------------------------+
|               3. DATA                  |             |             4. ENGINE            |
|       PostgreSQL + AWS S3 Storage      |             |         OpenAI / Anthropic       |
|  - S3: Raw PDFs/DOCXs (resume + optional JD) |             |  - Structured outputs (JSON)     |
|  - PostgreSQL: Users, auth, scan quotas, |             |  - Context-driven parsing        |
|    history, generated question sets      |             |  - Prompt Templates (resume + JD)|
+----------------------------------------+             +----------------------------------+
```

---

## 3. Step-by-Step Data Lifecycle

This section maps out how data traverses the ecosystem, from a raw local file to database persistence and structured JSON delivery.

```
[Authenticated User] ---> (Login / Google OAuth) ---> [JWT Session]
                                                            |
[Candidate PDF] ---> (React Dropzone) ---> [Multipart Form POST] ---> (Spring Boot API)
[Optional JD PDF] --/                              (Auth + Quota Check)      |
   +------------------------------------------------------------------------+
   |
   +--> [Usage Quota Gate] (Rejects request if account has already consumed 2 analyses)
   |
   +--> [AWS S3 Bucket] (Resume + optional JD stored with unique UUID keys; links in DB)
   |
   +--> [Apache Tika / PDFBox Parser] (Extracts raw UTF-8 text from resume and optional JD)
   |
   +--> [Spring AI Prompt Construction] (Combines resume text + company + role + optional JD text)
   |
   +--> [LLM JSON Generation] (Forces output into strict schema mapping to Java records)
   |
   +--> [PostgreSQL Database] (Persists transaction history, scorecards, and questions)
   |
   +--> [React UI Display] (Renders question sets, interactive score cards, & voice prep)
```

### Lifecycle Steps

1. **Authentication Gate** — All analysis endpoints require a valid JWT. Users may register with email/password (native auth) or sign in with Google (OAuth 2.0). Unauthenticated visitors are redirected to the login/sign-up flow before accessing the upload dashboard.

2. **Ingestion** — The authenticated user drops a `.pdf` or `.docx` resume into the frontend canvas. Optionally, they may attach a job description (JD) file in the same formats.

3. **File Validation** — The frontend enforces a maximum size limit (5 MB per file) and MIME-type restrictions for both resume and optional JD uploads.

4. **Secure Transmission** — The payload is sent via an encrypted, authenticated `multipart/form-data` request to `POST /api/v1/analysis/scan`. The backend verifies the user's remaining scan quota before accepting the request.

5. **Asynchronous Extraction & Storage**
   - The file is saved to an AWS S3 bucket.
   - Apache Tika parses the file input stream to extract raw text content, eliminating formatting artifacts.

6. **Context Construction** — The system queries database contexts (such as company scale, tech stack preferences, and role expectations) and combines them with the candidate's resume content. When a JD file is provided, its extracted text is merged into the prompt so questions align with explicit role requirements, responsibilities, and qualifications stated in the posting.

7. **AI Invocation** — Spring AI calls the configured large language model, enforcing a strict JSON output schema.

8. **Data Structuring** — The JSON output maps directly into Java Records on the backend, which are then written to the PostgreSQL database.

9. **Render** — The client displays the questions, categorizing them by skill levels, behavioral metrics, and system-design criteria.

---

## 4. Logical Database Schema (PostgreSQL)

```
                       +-------------------------+
                       |          USERS          |
                       +-------------------------+
                       | id (UUID, PK)           |
                       | email (VARCHAR, UNIQUE) |
                       | password_hash (VARCHAR) | -- NULL for OAuth-only accounts
                       | auth_provider (ENUM)    | -- LOCAL, GOOGLE
                       | oauth_provider_id (VARCHAR) | -- Google subject ID; NULL for LOCAL
                       | scans_used (INT)        | -- Default 0; max 2 per account
                       | max_scans (INT)         | -- Default 2 (platform policy)
                       | created_at (TIMESTAMP)  |
                       | last_login_at (TIMESTAMP) |
                       +------------+------------+
                                    |
                                    | 1 : N
                       +------------v------------+
                       |         RESUMES         |
                       +-------------------------+
                       | id (UUID, PK)           |
                       | user_id (UUID, FK)      |
                       | file_name (VARCHAR)     |
                       | s3_url (VARCHAR)        |
                       | extracted_text (TEXT)   |
                       | uploaded_at (TIMESTAMP) |
                       +------------+------------+
                                    |
                                    | 1 : N
                       +------------v------------+
                       |      ANALYSIS_JOBS      |
                       +-------------------------+
                       | id (UUID, PK)           |
                       | resume_id (UUID, FK)    |
                       | target_company (VARCHAR)|
                       | target_role (VARCHAR)   |
                       | experience_level (ENUM) |
                       | jd_file_name (VARCHAR)  | -- NULL when no JD attached
                       | jd_s3_url (VARCHAR)     | -- NULL when no JD attached
                       | jd_extracted_text (TEXT)| -- NULL when no JD attached
                       | created_at (TIMESTAMP)  |
                       +------------+------------+
                                    |
                                    | 1 : N
                       +------------v------------+
                       |   GENERATED_QUESTIONS   |
                       +-------------------------+
                       | id (UUID, PK)           |
                       | job_id (UUID, FK)       |
                       | question_text (TEXT)    |
                       | target_skill (VARCHAR)  |
                       | question_type (ENUM)    | -- BEHAVIORAL, TECHNICAL, ARCHITECTURAL
                       | expected_direction (TEXT)|
                       | difficulty (ENUM)       | -- EASY, MEDIUM, HARD
                       +-------------------------+
```

---

## 5. Authentication & Account Policies

InsightQ requires user authentication before any resume analysis can be performed. The platform supports two sign-in paths that resolve to a single unified user account model.

### A. Native Authentication (Email & Password)

- Users can register and sign in with an email address and password managed by InsightQ.
- Registration collects email and password (with strength validation).
- Passwords are hashed with BCrypt before persistence; plaintext passwords are never stored.
- Successful login returns a short-lived JWT access token and a refresh token for session renewal.

### B. Social Authentication (Google OAuth 2.0)

- Users can sign in with their Google account via OAuth 2.0 / OpenID Connect.
- The backend validates the Google ID token, extracts the verified email and Google subject ID, and either links to an existing account (matched by email) or provisions a new user record.
- OAuth-only users have a `NULL` `password_hash` and `auth_provider` set to `GOOGLE`.
- **Frontend flow:** "Continue with Google" button triggers the Google Identity Services popup; the returned credential is exchanged at `POST /api/v1/auth/oauth/google` for application JWTs.

### C. Account Usage Quota (2 Analyses Per Account)

- Each user account is limited to **two (2)** resume analysis scans for the lifetime of the account. This is a hard platform policy enforced server-side.
- The `scans_used` counter on the `USERS` table increments atomically when an analysis job is accepted (status transitions to `PROCESSING`).
- Before accepting a new scan request, the backend checks `scans_used < max_scans` (default `max_scans = 2`).
- When the quota is exhausted, `POST /api/v1/analysis/scan` returns **HTTP 403 Forbidden** with a clear error payload (e.g., `"Analysis limit reached. Each account is limited to 2 scans."`).
- The frontend dashboard displays remaining scans (e.g., "1 of 2 scans remaining") so users are aware of their quota before uploading.

### D. Session & Authorization Model

- All protected API routes require a valid Bearer JWT in the `Authorization` header.
- Spring Security configures stateless JWT validation with role-based access (default role: `USER`).
- Token refresh is handled via `POST /api/v1/auth/refresh` using the refresh token.

---

## 6. Unified API Contract (Client-Server Interface)

To ensure seamless integration between the Spring Boot backend and the React frontend, the following APIs are defined. All API parameters use standard, explicit JSON contracts. Protected endpoints require `Authorization: Bearer <accessToken>`.

### A. Authentication

#### `POST /api/v1/auth/register`

| | |
|---|---|
| **Payload Type** | `application/json` |
| **Response Status** | `201 Created` |

**Request Body:**

```json
{
  "email": "candidate@example.com",
  "password": "SecurePass123!"
}
```

**Response Body:**

```json
{
  "accessToken": "<jwt>",
  "refreshToken": "<refresh-jwt>",
  "user": {
    "id": "uuid",
    "email": "candidate@example.com",
    "scansUsed": 0,
    "scansRemaining": 2
  }
}
```

#### `POST /api/v1/auth/login`

| | |
|---|---|
| **Payload Type** | `application/json` |
| **Response Status** | `200 OK` (same token + user shape as register) |

**Request Body:**

```json
{
  "email": "candidate@example.com",
  "password": "SecurePass123!"
}
```

#### `POST /api/v1/auth/oauth/google`

| | |
|---|---|
| **Payload Type** | `application/json` |
| **Response Status** | `200 OK` (same token + user shape as register; creates account on first sign-in) |

**Request Body:**

```json
{
  "idToken": "<google-id-token>"
}
```

#### `POST /api/v1/auth/refresh`

| | |
|---|---|
| **Payload Type** | `application/json` |
| **Response Status** | `200 OK` |

**Request Body:**

```json
{
  "refreshToken": "<refresh-jwt>"
}
```

#### `GET /api/v1/auth/me`

| | |
|---|---|
| **Response Status** | `200 OK` |

**Response Body:**

```json
{
  "id": "uuid",
  "email": "candidate@example.com",
  "authProvider": "GOOGLE",
  "scansUsed": 1,
  "scansRemaining": 1
}
```

### B. Core File Scanning & Analysis

#### `POST /api/v1/analysis/scan`

| | |
|---|---|
| **Authentication** | Required (Bearer JWT) |
| **Payload Type** | `multipart/form-data` |
| **Response Status** | `202 Accepted` (async) or `200 OK` (sync) |

**Request Parameters:**

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `file` | Binary (PDF, DOCX) | Yes | The candidate's resume |
| `jdFile` | Binary (PDF, DOCX) | No | The target job description |
| `companyName` | String | Yes | Target company |
| `roleName` | String | Yes | Target role |
| `seniority` | String | Yes | `JUNIOR`, `MID`, `SENIOR`, or `LEAD` |

**Error Responses:**

| Status | Condition |
|--------|-----------|
| `401 Unauthorized` | Missing or invalid JWT |
| `403 Forbidden` | Account has reached the 2-scan usage limit |

**Response Body:**

```json
{
  "analysisId": "4a2b3c4d-1234-5678-90ab-cdef12345678",
  "status": "COMPLETED",
  "targetMetadata": {
    "company": "Stripe",
    "role": "Senior Frontend Engineer",
    "seniority": "SENIOR",
    "jobDescriptionAttached": true
  },
  "resumeAnalysisSummary": "Strong experience with high-scale React web apps, but limited obvious experience with global state management and web vitals tracking.",
  "questions": [
    {
      "id": "q-101",
      "type": "TECHNICAL",
      "difficulty": "HARD",
      "targetSkill": "State Synchronization",
      "questionText": "On your resume, you built an analytical dashboard. How would you redesign its polling architecture to minimize re-renders on the main canvas using React 18 concurrent features?",
      "expectedDirection": "Candidate should mention useTransition, slice state optimization, or atomic state libraries, while detailing how to avoid main-thread blocking."
    },
    {
      "id": "q-102",
      "type": "BEHAVIORAL",
      "difficulty": "MEDIUM",
      "targetSkill": "System Resilience",
      "questionText": "Stripe highly values continuous uptime. Can you describe a time where you shipped a regression to production, how you detected it, and your rollback protocol?",
      "expectedDirection": "Look for structural logging, metrics setups, feature flags fallback, and clear, blame-free post-mortem communication skills."
    }
  ]
}
```

### C. Analytical Scorecard Updates (Feedback Loop)

#### `POST /api/v1/analysis/{id}/responses/evaluate`

| | |
|---|---|
| **Payload Type** | `application/json` |

**Request Body:**

```json
{
  "questionId": "q-101",
  "userResponseText": "I would use standard state and maybe wrap the component inside an error boundary if things fail.",
  "audioDurationSeconds": 45
}
```

**Response Body:**

```json
{
  "feedbackScore": 65.0,
  "strengths": ["Correctly identifies the need to protect the UI from rendering faults."],
  "gaps": ["Missed performance metrics, React concurrent mechanisms, and dynamic visual optimization strategies."],
  "betterPhrasingAlternative": "A more aligned response would cover throttling, batch state updates, or transitioning non-urgent visual slices to lower priorities with useDeferredValue."
}
```

---

## 7. AI Prompting Engine

The core value of InsightQ lies in context injection. Instead of generic prompting, the engine compiles multiple data layers into a highly detailed system instruction set.

### Dynamic Prompt Template Structure

The Spring AI orchestrator constructs prompts using this semantic pattern:

```
You are an expert technical interviewer, specialized in assessing talent for {companyName} for the role of {roleName} ({seniority} level).

Here is the candidate's parsed resume content:
---
{resumeExtractedText}
---

{ifJobDescriptionProvided}
Here is the target job description provided by the candidate:
---
{jobDescriptionExtractedText}
---
Use this job description as the primary source of truth for required skills, responsibilities, and qualifications. Cross-reference the candidate's resume against these explicit requirements. Prioritize questions that probe gaps between the JD's stated needs and the candidate's demonstrated experience.
{endifJobDescriptionProvided}

Your task is to generate {questionsLimit} targeted, highly contextualized interview questions.
Follow these constraints strictly:
1. Do not ask generic questions (e.g., "Tell me about yourself" or "What are your strengths?").
2. Match the specific architectural challenges, engineering values, and system scale of {companyName}. For example:
   - If Stripe, focus on API design, payment flows, security, and idempotency.
   - If Netflix, focus on high-throughput, low latency, distributed caching, and microservices resilience.
3. Align the technical difficulty strictly with the {seniority} seniority level.
4. Cross-reference the skills, experiences, or project gaps in the candidate's resume. Probe into specific claims or tech stacks mentioned in their CV.
5. When a job description is provided, weight question generation toward JD-listed requirements, must-have skills, and key responsibilities. Questions should test whether the candidate can fulfill the specific duties described in the posting.

Your output must conform strictly to the requested JSON schema. Do not include markdown formatting like ```json or trailing comments.
```

### Spring AI Java Implementation Reference (Structured Schema Capture)

```java
// Definition of structured record patterns
public record QuestionSet(
    String resumeAnalysisSummary,
    List<InterviewQuestion> questions
) {}

public record InterviewQuestion(
    String id,
    String type,          // BEHAVIORAL, TECHNICAL, ARCHITECTURAL
    String difficulty,    // EASY, MEDIUM, HARD
    String targetSkill,
    String questionText,
    String expectedDirection
) {}

// Executing structured LLM requests in Spring Boot
public QuestionSet generateInterviewSuite(
        String resumeText,
        String company,
        String role,
        String seniority,
        Optional<String> jdText) {
    var outputConverter = new BeanOutputConverter<>(QuestionSet.class);

    String userPrompt = jdText.isPresent()
        ? """
            Generate tailored questions for {company} {role} at a {seniority} level.
            Extracted CV text: {cv}
            Job description text: {jd}
            Align questions with the JD requirements and probe resume-to-JD fit.
            """
        : """
            Generate tailored questions for {company} {role} at a {seniority} level.
            Extracted CV text: {cv}
            """;

    PromptTemplate template = new PromptTemplate(userPrompt);
    template.add("company", company);
    template.add("role", role);
    template.add("seniority", seniority);
    template.add("cv", resumeText);
    jdText.ifPresent(jd -> template.add("jd", jd));

    // Spring AI automatically instructs the LLM to format the response to the class schema
    Prompt prompt = new Prompt(template.createMessage(), ChatOptionsBuilder.builder()
        .withFormat("json")
        .build());

    ChatResponse response = chatClient.call(prompt);
    return outputConverter.convert(response.getResult().getOutput().getContent());
}
```

---

## 8. Frontend User Flow & UI Screens

The frontend user experience is designed for high engagement, ease of use, and visual accessibility. Authentication is required before accessing analysis features.

```
+------------------+     +------------------+     +------------------+
|                  |     |                  |     |                  |
| 0. AUTH          +---->| 1. LANDING PAGE  +---->| 2. DASHBOARD     |
| - Sign up/Login  |     | - Value prop     |     | - Historic files |
| - Google OAuth   |     | - Call to Action |     | - Scans remaining|
|                  |     |                  |     | - Saved analyses |
+------------------+     +------------------+     +--------+---------+
                                                           |
                                                           v
+------------------+     +------------------+     +--------+---------+
|                  |     |                  |     |                  |
| 6. INSIGHTS /    |     | 5. INTERACTIVE   |<----+ 4. ANALYSIS STATE|
|    SCORECARD     |<----+    SIMULATOR     |     | - Skeleton loader|
| - Actionable tips|     | - Active questions|    | - Dynamic tips   |
| - Key gaps       |     | - Text/Voice input|    |                  |
+------------------+     +------------------+     +--------+---------+
                                                           ^
                                                           | Post Upload
                                                  +--------+---------+
                                                  | 3. FILE UPLOADER |
                                                  | - Resume dropzone|
                                                  | - Optional JD    |
                                                  | - Company/Role   |
                                                  |   config panel   |
                                                  +------------------+
```

### 0. Authentication (Login & Sign-Up)

- **Entry Points:** Unauthenticated users hitting protected routes (`/upload`, `/dashboard`, `/analysis/*`) are redirected to `/login`.
- **Native Auth Form:** Email and password fields with validation, plus a link to switch between sign-up and sign-in modes.
- **Google OAuth:** "Continue with Google" button using Google Identity Services; exchanges the credential for application JWTs via the backend.
- **Post-Auth Redirect:** Successful authentication stores tokens (httpOnly cookie or secure client storage) and redirects to the Dashboard.
- **Quota Visibility:** The auth response and `/auth/me` endpoint expose `scansRemaining` so the UI can gate the upload CTA when the 2-scan limit is reached.

### 1. Landing Page (Optimized for Conversion & SEO)

- **Visual Assets:** Hero illustration showcasing clean card interfaces translating a CV into dynamic interview paths.
- **Main Call-To-Action (CTA):** "Scan Your Resume Free" – directs authenticated users to the Dashboard/File Uploader, or unauthenticated users to Sign Up.
- **Dynamic Sections:** Client-side previews displaying how real-world companies (like Uber, Meta, and Shopify) generate questions based on sample resumes.

### 2. User Dashboard

**Features:**

- Scan quota indicator showing remaining analyses (e.g., "1 of 2 scans remaining"). When quota is exhausted, the "New Analysis" action is disabled with an explanatory message.
- List of previously analyzed resumes with company and role tags.
- Performance tracking metrics (e.g., preparation scores, overall confidence levels).
- An "All-In-One Action Hub" to quickly start new resume analyses (enabled only when scans remain).

### 3. File Uploader & Meta-Configuration Panel

- **Dropzone Area:** Highly reactive, clean upload state showing visual animations when files hover over the zone. Primary dropzone accepts the resume (required).
- **Optional Job Description Upload:** A secondary, clearly labeled dropzone or "Attach Job Description (optional)" control accepts a PDF or DOCX JD file. When attached, a preview chip shows the filename with a remove option. Helper text explains that attaching a JD improves question targeting against explicit role requirements.

**Configuration Fields:**

- **Company Search:** A dynamic, searchable combobox with auto-complete.
- **Role Name:** Input field with smart autocomplete suggestions (e.g., "Software Engineer", "Frontend Developer").
- **Seniority Switcher:** An elegant, responsive segmented slider choice (Junior → Mid → Senior → Lead).

### 5. Interactive Simulation Hub

**Split-Screen Interface:**

- **Left Side:** The parsed resume document viewer with flagged areas or key skills highlighted.
- **Right Side:** The Active Question Module. Includes a progress tracker (e.g., "Question 2 of 5").

**Input Interfaces:**

- **Text Area:** Rich text editor for drafting written responses.
- **Voice Capture Button:** Allows users to dictate answers directly via the browser's Web Audio APIs.

### 6. AI Feedback Scorecard & Metrics Dashboard

- **Overall Fit Score:** An interactive circular progress dial displaying an overall compatibility metric calculated by comparing the candidate's experience with the role requirements.

**Categorized Metrics Panels:**

- **Strengths:** Bulleted callouts highlighting resume areas that align perfectly with the target role.
- **Gap Detection:** Constructive feedback pointing out areas where the resume or candidate responses fell short.
- **Perfect Phrasing Suggestions:** Direct, actionable tips demonstrating how to rephrase or improve responses for technical clarity.

---

## 9. Frontend SEO Strategy (Next.js Hybrid Approach)

To ensure high visibility and search rankings on Google, the platform uses Next.js Hybrid Rendering alongside programmatic landing pages.

### Dynamic Generation Strategy

Instead of relying solely on client-side React rendering (which search index crawlers struggle to parse), we use a structured content delivery model:

- **Static Site Generation (SSG):** Pages such as `/` (Home), `/about`, `/companies`, and `/roles` are pre-compiled into static HTML. This ensures ultra-fast loading times (Core Web Vitals — LCP < 1.2s) and immediate crawlability.

- **Incremental Static Regeneration (ISR):** Public question repository pages (e.g., `/questions/google-frontend-engineer`) are built dynamically and revalidated periodically:

```typescript
// Static path generation mapping in Next.js App Router
export const revalidate = 86400; // Automatically regenerate page cache every 24 hours
```

- **Programmatic Landing Pages:** The system programmatically generates landing pages for popular search terms (such as "{Company} {Role} Interview Questions"). This targets high-intent search queries, capturing organic traffic and driving users directly to the platform's resume upload flow.

- **Schema Markup Implementation:** The application automatically injects structured JSON-LD schemas into each public-facing page, making them eligible for Google rich results:

```json
{
  "@context": "https://schema.org",
  "@type": "FAQPage",
  "mainEntity": [{
    "@type": "Question",
    "name": "What technical questions does Stripe ask Senior Frontend Engineers?",
    "acceptedAnswer": {
      "@type": "Answer",
      "text": "Stripe focuses heavily on systems architecture, transaction safety, state resilience, and low-latency API optimization..."
    }
  }]
}
```

---

## 10. Security & Compliance Safeguards

- **Authentication Security:** JWTs are signed with a server-side secret (or RSA key pair). Access tokens expire after a short TTL (e.g., 15 minutes); refresh tokens rotate on use. Google OAuth ID tokens are verified against Google's JWKS endpoint before account provisioning or login.

- **Password Policy:** Native accounts require minimum password complexity (length, mixed case, digit). Failed login attempts are rate-limited to mitigate brute-force attacks.

- **Usage Quota Enforcement:** The 2-scan-per-account limit is enforced exclusively on the backend. The frontend displays quota state for UX but cannot bypass the server-side check.

- **PDF Sanitization:** The Spring Boot backend scans all uploaded files (resume and optional JD) to protect against macro injection, malicious payloads, and executable content before processing them through Apache Tika.

- **Transient Processing Option ("Ghost Mode"):** Users can choose to run scans without saving any of their data. When enabled, this option keeps files purely in temporary memory, bypassing database and storage persistence completely.

- **PII Redaction Layer:** The system includes an optional pre-processing filter to automatically redact sensitive information (such as phone numbers, physical addresses, and emails) before sending resume text to external AI APIs.

- **Secure Storage Policies:** All files saved in S3 are protected with AES-256 server-side encryption. Document access is restricted using time-limited, pre-signed URLs, preventing public exposure of personal data.
