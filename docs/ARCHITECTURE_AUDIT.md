# Architecture Audit: Agentic Marketing Platform

Continuation-ready handoff for the next coding session. Based on codebase inspection; inferences and unknowns are labeled.

---

# 1) Executive Summary

**What this project does**  
AI-powered marketing platform for agencies: manage clients, create campaigns via a job-based intake wizard (full campaign, ad creative batch, social content batch, email sequence, landing page, SEO article), run a multi-agent pipeline (strategy → plan → copy → review → creatives → media → SEO → performance), and review/regenerate outputs in an AI workspace. Optional asset library with reuse and image generation (DALL·E / Runway).

**Current state of completion**  
Core flows are implemented: campaign creation (wizard → create draft), agent pipeline (in-process and optional DB-backed orchestration with Run/Step persistence), AI workspace (tabs, regenerate by agent, usage), asset search/link. Dashboard and settings are present; dashboard data is **hardcoded mock**. Auth is **not implemented**. Billing/subscription (docs only) and several job types (e.g. SEO article) are partially wired in UI but not fully in pipeline or API.

**Top 3 architectural concerns**  
1. **No auth** — All tRPC procedures are `publicProcedure`; API routes have no session/org/user checks.  
2. **Dual intake shapes** — Stored intake is `{ campaign, jobs, reusedAssets }`; run API expects flat `Intake` (brand, audience, channels, …). Normalization lives on the client (`normalizeIntakeForApi`); any other caller of `/api/agents/run` must do the same or validation fails.  
3. **Dashboard and activity are static** — Dashboard router returns hardcoded arrays; no DB aggregation or real activity feed.

---

# 2) Tech Stack

| Area | Choice |
|------|--------|
| **Languages** | TypeScript (app + server) |
| **Framework** | Next.js 16 (App Router) |
| **API** | Next.js Route Handlers (`/api/*`), tRPC (single `[trpc]` route) |
| **Data** | Prisma (PostgreSQL); optional — app runs without DB via `lib/data` mocks |
| **Validation** | Zod (`lib/schemas/campaign.ts`, `lib/campaign/intake-form-schema.ts`, `lib/jobs/schemas`) |
| **State / data fetching** | TanStack Query (via tRPC), React state in forms and AI workspace |
| **UI** | React 19, Radix UI, Tailwind, Lucide icons |
| **AI** | OpenAI SDK, Anthropic SDK; per-agent model via `AGENT_<ID>_MODEL`; usage aggregation in `lib/agents/usage` |
| **Testing** | Vitest; one test file observed: `lib/campaign/build-intake.test.ts` |
| **Infra** | Node runtime for API routes; Vercel Analytics present |
| **Key third-party** | Prisma, tRPC, superjson, next-auth (in deps; **not wired**), Stripe (design docs only) |

---

# 3) Project Structure

| Path | Purpose |
|------|---------|
| `app/` | Next.js App Router: layout, dashboard group, pages (dashboard, clients, campaigns, assets, settings, analytics). |
| `app/api/` | Route handlers: `agents/run` (pipeline), `agents/render` (image render), `trpc/[trpc]`, `generate` (legacy?). |
| `components/` | UI: `intake/` (JobIntakeForm, shared/campaign/ad-creative/social/email/landing/seo fields), `campaigns/` (creation flow, AI workspace, draft view, brief card, intake file upload), `ui/` (Radix-based primitives). |
| `lib/` | Core logic: `agents/` (config, usage, per-agent runners: marketing-strategist, campaign-planner, copy-writer, brand-voice-guardian, graphic-designer, motion-designer, media-buyer, seo-specialist, performance-analyst), `orchestrator/` (pipeline, run-single-agent, runner in-process, persistence, types), `campaign/` (build-intake, normalize-intake, intake-form-schema, campaign-intake-types, campaign-pipeline, intake-config), `jobs/` (types, config, schemas), `schemas/campaign.ts` (Intake + agent output schemas), `db.ts` (Prisma + dbAvailable), `db/queries.ts`, `data.ts` (mock when no DB), `api/` (fetch-agents, route-helpers), `trpc/` (provider, client), `hooks/`, `utils`, `types`. |
| `server/trpc/` | tRPC init (router, publicProcedure only), routers: `_app.ts` (root), `clients`, `campaigns`, `dashboard`, `assets`. |
| `prisma/` | schema.prisma, migrations. |
| `docs/` | ENV_AND_DEPLOYMENT.md, AGENT_ORCHESTRATION_DESIGN.md, CAMPAIGN_INTAKE.md, SUBSCRIPTION_CREDITS_DESIGN.md, SCHEMA_ALIGNMENT.md. |

**Entry points**  
- Browser: `app/page.tsx` (redirect or landing), `app/(dashboard)/*` (dashboard layout + pages).  
- API: `app/api/agents/run/route.ts` (POST pipeline), `app/api/agents/render/route.ts`, `app/api/trpc/[trpc]/route.ts`.  
- tRPC: `server/trpc/routers/_app.ts` → `appRouter` used by `lib/trpc` client.

---

# 4) Architecture Overview

**Main components**  
- **Intake / campaign creation**: `JobIntakeForm` (5-step wizard) → `ExecutionPlanPayload` → `CampaignCreationFlow` → `executionPlanToCreateInput()` → tRPC `campaigns.create` (or equivalent). Stored campaign has `intake: { campaign, jobs, reusedAssets }`, empty strategy/copy/creatives.  
- **Agent pipeline**: `POST /api/agents/run` with body = flat `Intake` + optional `agentId`/`agentIds`, `priorOutputs`, `campaignId`, `orgId`, job-type flags. Flow: parse → validate with `regenerateSchema` (intakeSchema.extend(...)) → either full pipeline `runCampaignPipeline` or single/sequence `runSingleAgent`/`runAgentSequence`; when DB + campaignId/orgId + agentIds use `getOrchestrator().startRun` + `executeRun` (InProcessRunner + Prisma persistence).  
- **AI workspace**: Loads campaign draft; builds payload (intake from campaign, channels from platforms); calls `normalizeIntakeForApi(payload.intake)` then `fetchAgentsPipeline(body)`. Supports full run (no agentIds) and regeneration by selected agents; displays strategy, copy, visuals, variations, media, SEO, performance tabs; saves draft back via `onDraftChange`/save.  
- **Asset library**: tRPC `assets` router (getAll, search, getForReuse, createFromConcept, linkToCampaign); Prisma `Asset` model with scope, platform, tags, brandProfileId; used in intake for reuse and in pipeline context.

**Request/control flow**  
- Create campaign: Client → tRPC create → `lib/db/queries` (or mock) → Prisma create.  
- Run pipeline: Client → `fetchAgentsPipeline` → `/api/agents/run` → parse body → validate → run pipeline or orchestrator → return strategy/plan/copy/creatives/review/mediaPlan/seo/performance + usage.  
- Regenerate: Same run route with `agentIds` + `priorOutputs` + `campaignId`; optional orchestrator path persists Run/Step and supports retry.

**State**  
- Server: Prisma (Campaign, Client, Asset, Run, Step, etc.); optional in-process orchestration state in DB.  
- Client: React state in forms and AI workspace; TanStack Query for tRPC (clients, campaigns, assets). No global auth state (no auth).

**Background jobs / workers**  
- None. Pipeline runs in-process in the request (Node runtime). Long runs can hit timeouts on serverless (inference: consider background job or queue for production).

---

# 5) Data Model and Integrations

**Databases / schemas**  
- **Prisma** (`prisma/schema.prisma`): Organization, Client, Campaign (intake JSON, strategy/copy/creatives JSON, platforms, budget, status, aiAgents, metrics), Asset (scope, promptHash, imageUrl, platform, tags, brandProfileId, etc.), Run, Step, AgentRun, ClientStaff, ActivityLog, BrandKnowledge.  
- **Zod**: `lib/schemas/campaign.ts` — Intake (brand, audience, objective, channels, tone, …), MarketingStrategy, CampaignPlan, AdCreative, ReviewResult, CreativeOutput, MediaPlan, SeoCopy, PerformanceForecast. `lib/campaign/intake-form-schema.ts` — IntakeFormSchema, JOB_TYPE_OPTIONS, JOB_PIPELINES. `lib/jobs/schemas` — job intake (e.g. JobIntakeSchema).

**External APIs**  
- OpenAI (chat + optional images): used by agents; image generation gated by `AGENT_*_GENERATE_IMAGES` / `ENABLE_IMAGE_GENERATION`.  
- Anthropic: used when `AGENT_<ID>_MODEL` is claude-*.  
- Runway: optional for motion designer video (`AGENT_MOTION_DESIGNER_VIDEO_ENGINE=runway`), `RUNWAY_API_KEY` / `RUNWAYML_API_SECRET`.  
- (Design doc only: Stripe for subscriptions.)

**Auth / authz**  
- **None observed.** No session, no middleware in tRPC (`publicProcedure` only), no org/user checks in API routes. next-auth may be in deps but not integrated (inference).

**Config / env**  
- Required for pipeline: `OPENAI_API_KEY` and/or `ANTHROPIC_API_KEY`.  
- Optional: `DATABASE_URL` (Prisma); per-agent keys and models; image flags; Runway keys; DALL-E delay/engine. See `docs/ENV_AND_DEPLOYMENT.md`.

---

# 6) What Is Implemented vs Missing

| Area | Implemented | Partial | Missing | Evidence |
|------|-------------|--------|--------|----------|
| Campaign creation | Wizard (JobIntakeForm), create draft with intake + empty strategy/copy/creatives | — | — | `campaign-creation-flow.tsx`, `job-intake-form.tsx`, tRPC campaigns.create |
| Agent pipeline | Full 9-agent pipeline, single/sequence, job-type filtering, usage aggregation | — | — | `lib/orchestrator/pipeline.ts`, `run-single-agent.ts`, `app/api/agents/run/route.ts` |
| Orchestration (DB) | startRun/executeRun, persistence (Run/Step), retry step | — | Resume after deploy; queue/worker | `lib/orchestrator/runner/in-process.ts`, `persistence` (Prisma) |
| AI workspace | Tabs, regenerate by agents, full run, draft save, usage display | — | — | `components/campaigns/ai-workspace.tsx`, `normalizeIntakeForApi`, `fetchAgentsPipeline` |
| Intake normalization | normalizeIntakeForApi (campaign+jobs → flat Intake), asset/motion guidelines from jobs | — | — | `lib/campaign/normalize-intake.ts` |
| Asset library | CRUD, search, getForReuse, createFromConcept, linkToCampaign | — | — | `server/trpc/routers/assets.ts`, Prisma Asset |
| Image generation | Graphic/motion designer with DALL·E; Runway optional | — | — | `lib/agents/image-generation.ts`, ENV_AND_DEPLOYMENT.md |
| Dashboard | UI and tRPC endpoints | Data is hardcoded | Real stats, activity from DB | `server/trpc/routers/dashboard.ts` (static arrays) |
| Auth | — | — | Login, session, org/user, protected procedures | No auth middleware; no next-auth wiring in app |
| Job types | campaign, ad_creative_batch, social_content_batch, email_sequence, landing_page | seo_article in `lib/jobs` + form (SeoArticleFields); run route uses `intake-form-schema` JOB_TYPE_OPTIONS which omits seo_article | Align run route with lib/jobs or explicitly support seo_article in pipeline | `lib/jobs/types.ts` (has seo_article), `app/api/agents/run/route.ts` (uses intake-form-schema), `job-intake-form.tsx` |
| Billing / credits | — | Design doc | Usage limits, Stripe, credits | `docs/SUBSCRIPTION_CREDITS_DESIGN.md` |
| Tests | build-intake test | — | Route, pipeline, UI tests | `lib/campaign/build-intake.test.ts` only |

---

# 7) Risks and Technical Debt

- **Architectural**  
  - **Intake shape split**: Stored `{ campaign, jobs, reusedAssets }` vs API `Intake`. All callers of `/api/agents/run` must send normalized intake or validation fails. Centralizing normalization on the server (e.g. accept both shapes and normalize in route) would reduce bugs.  
  - **No auth**: Any client can call tRPC and API; campaignId/orgId are passed but not checked against a logged-in org/user.  
  - **Long-running pipeline in request**: Full pipeline runs in-process; serverless timeout risk. Orchestrator with Run/Step helps for retries but not for deferring work.

- **Coupling**  
  - AI workspace and brief card both depend on `normalizeIntakeForApi` and payload shape; changes to intake structure require coordinated updates.  
  - Agent list and order duplicated between `lib/orchestrator/pipeline.ts` (AGENT_ORDER) and `lib/campaign/intake-form-schema.ts` (JOB_PIPELINES).

- **Dead / duplicate**  
  - `app/api/generate/route.ts` may be legacy; confirm and remove or document.  
  - Dashboard router returns static data while rest of app can use DB; two “modes” (with/without DB) are documented but dashboard is never wired to DB.

- **Testing**  
  - Only one unit test file. No integration tests for run route, pipeline, or tRPC. No E2E.

- **Config / deployment**  
  - Many env vars (per-agent model, image flags, Runway); missing or wrong keys can fail at runtime. Doc is good; defaults and validation on startup could help.

- **Security / reliability**  
  - No rate limiting or abuse protection on `/api/agents/run`. No tenant isolation without auth. API keys in env are standard but per-agent keys increase surface.

---

# 8) Unknowns / Assumptions

- **Auth**: next-auth is in package.json; no usage found in app. Assumption: not integrated; intent may be to add later.  
- **First run after create**: Assumption: user opens campaign → AI workspace loads → auto or manual “Generate” calls run with normalized intake; not verified end-to-end in code.  
- **seo_article**: In `lib/jobs/types` and job form (SeoArticleFields, DEFAULT_VALUES); run route uses `lib/campaign/intake-form-schema` JOB_TYPE_OPTIONS which has only the five campaign types (no seo_article). Pipeline has `lib/jobs/pipelines.ts` for seo_article. Verify if run route should accept seo_article and filter outputs accordingly.  
- **Org vs client**: Schema has Organization; usage of orgId in run is for orchestration context. Whether multi-tenant is by org or client is not fully traced.  
- **Production deploy**: No Dockerfile or CI seen; deployment assumed to be Vercel or similar with env configured per docs.

---

# 9) Recommended Next Steps

1. **Add auth and protect routes**  
   - Why: All data and pipeline are currently open.  
   - Where: tRPC init (protected procedure + session), middleware or checks in `/api/agents/run` (e.g. require session and optionally bind campaignId to user/org).  
   - Blockers: Decide provider (e.g. next-auth), session shape, and org/user model.

2. **Unify intake handling at API**  
   - Why: Single place to accept either stored shape or flat Intake and normalize; fewer client bugs.  
   - Where: `app/api/agents/run/route.ts` — before validate, if body has `campaign`/`jobs`, call a server-side normalizer and then validate flat Intake.  
   - Dependencies: Move or re-export `normalizeIntakeForApi` (or equivalent) for server use; keep Zod for flat intake.

3. **Wire dashboard to real data**  
   - Why: Dashboard is currently fake; limits usefulness.  
   - Where: `server/trpc/routers/dashboard.ts` — replace static arrays with queries from `lib/db/queries` (counts, recent activity, recent clients).  
   - Dependencies: DB required; ActivityLog or equivalent for feed.

4. **Resolve seo_article job type**
   - Why: `lib/jobs` and form include seo_article; run route uses intake-form-schema JOB_TYPE_OPTIONS (no seo_article). Risk of created campaigns with jobType seo_article then run failing or being filtered.
   - Where: `app/api/agents/run/route.ts` (VALID_JOB_TYPES, OUTPUT_KEYS_BY_JOB), `lib/campaign/intake-form-schema.ts` (JOB_TYPE_OPTIONS, JOB_PIPELINES), or standardize on `lib/jobs/types` for job type list.
   - Dependencies: None.

5. **Add tests for pipeline and run route**  
   - Why: Regressions are likely when changing intake or agents.  
   - Where: Vitest for `runCampaignPipeline`, `runSingleAgent`, `normalizeIntakeForApi`; optional route test (mock OpenAI/Anthropic).  
   - Dependencies: None.

6. **Document or remove legacy generate route**  
   - Why: Avoid confusion and dead code.  
   - Where: `app/api/generate/route.ts`.  
   - Dependencies: Confirm nothing references it.

7. **Rate limiting / abuse protection for agent run**  
   - Why: Cost and stability of AI calls.  
   - Where: Middleware or run route; consider per-org/user limits when auth exists.  
   - Dependencies: Auth or at least identifier (e.g. IP or API key).

8. **Background execution for long pipelines**  
   - Why: Avoid serverless timeouts and improve UX.  
   - Where: New job queue (e.g. Inngest, Bull, or Vercel background), run route enqueues; worker runs pipeline and persists result; client polls or uses SSE.  
   - Dependencies: Infra choice; orchestration already has Run/Step model.

---

# 10) Continuation Brief for the Next Coding Session

**Project**  
Agentic Marketing: AI-powered campaign and creative generation for agencies. Users create campaigns via a job-based intake wizard, run a multi-agent pipeline (strategy → plan → copy → review → creatives → media → SEO → performance), and review/regenerate in an AI workspace. Optional asset library and image generation (DALL·E / Runway).

**Current architecture**  
- Next.js 16 App Router, tRPC (public only), Prisma (optional).  
- Intake: JobIntakeForm produces `ExecutionPlanPayload`; campaign is created with `intake: { campaign, jobs, reusedAssets }`.  
- Run: `POST /api/agents/run` expects **flat** Zod Intake (brand, audience, channels, …). Client calls `normalizeIntakeForApi(payload.intake)` before sending.  
- Pipeline: `lib/orchestrator/pipeline.ts` (fixed 9-agent order), `run-single-agent.ts` (per-agent + fallbacks), optional DB-backed Run/Step via `lib/orchestrator/runner` and persistence.  
- AI workspace: `components/campaigns/ai-workspace.tsx` — loads draft, runs full or subset of agents, saves draft.  
- No auth; dashboard data is hardcoded.

**Conventions**  
- Intake: flat `Intake` in API and agents; nested `{ campaign, jobs, reusedAssets }` in DB and creation flow.  
- Job types: Two sources — `lib/jobs/types` (includes seo_article) and `lib/campaign/intake-form-schema` (campaign, ad_creative_batch, social_content_batch, email_sequence, landing_page). Run route uses the latter for validation.  
- Use `dbAvailable` / `requireDb` when branching on DB; use `lib/db/queries` for reads/writes.  
- Env: see `docs/ENV_AND_DEPLOYMENT.md`; at least one of OPENAI_API_KEY / ANTHROPIC_API_KEY required.

**First task to execute**  
Implement auth (e.g. next-auth) and a protected tRPC procedure; add a simple check in `POST /api/agents/run` that requires a valid session (or return 401) and optionally ensures campaignId belongs to the user’s org. This unblocks tenant isolation and safe dashboard wiring.

---

*End of audit.*
