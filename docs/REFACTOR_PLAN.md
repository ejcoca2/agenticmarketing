# Refactor Plan

Scan date: Based on codebase analysis. No behavior changes. Diffs kept small and safe.

---

## High Impact (implemented)

| # | Item | Files | Change |
|---|------|-------|--------|
| 1 | **Extract brand context helper** | `lib/brand-knowledge/context.ts`, `lib/agents/copy-writer.ts`, `lib/agents/brand-voice-guardian.ts` | Add `formatBrandSectionForPrompt(clientId?)`; remove duplicated fetch+format logic from both agents |
| 2 | **Standardize database checks** | `lib/db.ts`, `server/trpc/routers/*.ts`, `lib/orchestrator/persistence/prisma.ts`, `lib/brand-knowledge/storage.ts` | Add `requireDb(operation?: string)`; replace inline `if (!dbAvailable \|\| !prisma) throw` |
| 3 | **Unify API JSON parsing** | `lib/api/route-helpers.ts` (new), `app/api/agents/run/route.ts`, `app/api/generate/route.ts` | Add `parseJsonBody(req)`; replace duplicated try/catch JSON parse |

---

## Medium Impact (deferred)

| # | Item | Files | Notes |
|---|------|-------|-------|
| 4 | Split oversized components | `ai-workspace.tsx` (699), `new-project-form.tsx` (468), `campaign-draft-view.tsx` (247) | Extract subcomponents; keep single responsibility |
| 5 | Reduce type casting | `app/api/agents/run/route.ts`, `server/trpc/routers/campaigns.ts` | Introduce shared response types; replace `as Record<string, unknown>` where possible |
| 6 | Standardize API error responses | Both API routes | Unify `{ error }` shape; align 401 handling; consistent status codes |

---

## Low Impact (deferred)

| # | Item | Files | Notes |
|---|------|-------|-------|
| 7 | Refactor agent switch | `lib/orchestrator/run-single-agent.ts` | Extract agent runner map; reduce switch verbosity |
| 8 | Consolidate OpenAI init | API routes | Single `getOpenAI()` helper; lazy init |
| 9 | UI component size | `sidebar.tsx` (726), `chart.tsx` (366) | Consider splitting; lower priority than app logic |
