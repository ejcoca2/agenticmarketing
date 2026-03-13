# RBAC and Tenancy Model

Design document for roles, access boundaries, and tenancy. **Auth is not implemented yet**; this defines the model so it can be enforced when auth is added.

---

## 1. Current auth and tenant assumptions (audit)

### Auth

- **No authentication.** All tRPC procedures use `publicProcedure`; there is no session, user identity, or middleware that restricts access.
- **ARCHITECTURE_AUDIT.md** states: "No global auth state (no auth)."
- API routes (`/api/agents/run`, `/api/agents/render`) do not check caller identity; any client can trigger pipeline runs and renders.

### Tenancy

- **Root:** `Organization` (multi-tenant root). Seed uses a single org via `findFirst()`.
- **Hierarchy:** `Organization` → `Client` → `Campaign`. `Asset` belongs to `Organization` and optionally `Client` and `Campaign`. `Run` / `Step` / `AgentRun` are tied to campaigns or org.
- **Data access today:** No user scoping. `getCampaigns()`, `getClients()`, `getAssets()` return all data the DB holds. Routers do not filter by org or user.
- **Asset scope:** `Asset.scope` is `"client"` (private to that client) or `"public"` (available to whole org). UI and some queries use `"common"` as an alias for public; DB stores `"public"` (or `"common"` where used). Only system/agency can create public assets (`ALLOW_PUBLIC_ASSET_CREATE`).

### App surfaces (no role-based UI today)

| Surface | Route / entry | Current behavior |
|--------|----------------|-------------------|
| **Campaigns** | `/campaigns`, `/campaigns/new`, `/campaigns/[id]` | List all, create for any client, view/edit any campaign. |
| **Jobs** | Job-based intake and execution plan; jobs live inside campaign intake JSON. | No restriction on who can create or run jobs. |
| **Assets** | `/assets` (library), intake “Reuse assets” | getAll / getForReuse by orgId/clientId in params; no user-based filtering. |
| **Comments / review** | Campaign `review` JSON (Brand Guardian); UI “proposed changes” / tab comments. | Review is stored on campaign; “comments” are in-memory feedback passed to regenerate (additionalContext), not a separate comments entity. |
| **Client portal** | No separate app. `/clients/[id]` is agency view of a client (brand). | No client login; “client” = brand/customer of the agency. |

### Relevant files

- **Data / tenancy:** `prisma/schema.prisma`, `lib/db/queries.ts`, `server/trpc/routers/clients.ts`, `server/trpc/routers/campaigns.ts`, `server/trpc/routers/assets.ts`
- **Docs:** `docs/SCHEMA_ALIGNMENT.md` (target User/Team roles), `docs/ARCHITECTURE_AUDIT.md` (state: no auth)
- **Types:** `lib/rbac/types.ts` (role/resource/permission enums and helpers)

---

## 2. Proposed roles

| Role | Description | Typical principal |
|------|-------------|-------------------|
| **platform_admin** | Full access across all organizations (e.g. support, super-admin). | Internal / SaaS operator. |
| **agency_admin** | Full access within one organization: clients, campaigns, assets, settings, team. | Agency owner or lead. |
| **agency_team_member** | Can work on campaigns and assets within the org; may be restricted by team/client assignment. | Agency staff. |
| **client_reviewer** | Can view and comment on campaigns (and optionally assets) for clients they are assigned to; no pipeline run or settings. | Client-side reviewer (e.g. brand manager). |
| **saas_owner** | For SaaS mode: owner of the single org (tenant); same as agency_admin within that org. | Subscriber who owns the account. |
| **saas_team_member** | For SaaS mode: member of the org; same as agency_team_member within that org. | Subscriber’s teammate. |

**Note:** `client_reviewer` is the only “client” role that implies a login; “Client” in the data model remains the brand/customer (no login). Distinguish “client user” (client_reviewer) from “Client” (entity).

---

## 3. Resources and actions

- **campaign** – create, read, update, delete, list (within org/client scope).
- **job** – create/update (as part of campaign intake), run (execute agents for that job).
- **asset** – create, read, update, delete, list; reuse (link to campaign); create_public (create scope=public).
- **review** – read (Brand Guardian result on campaign); submit_feedback (proposed changes / comments that feed regenerate).
- **agent_run** – run pipeline or single agents; trigger render (image/motion).
- **client** – create, read, update, list (agency/SaaS only).
- **organization** – read, update (org settings); manage_team (agency/SaaS only).
- **analytics** – read (dashboard/analytics surfaces).

---

## 4. RBAC matrix (who can do what)

Legend: ✅ allowed, ❌ denied, ⚠️ scoped (allowed only within org/client/team scope as defined below).

| Resource / Action | platform_admin | agency_admin | agency_team_member | client_reviewer | saas_owner | saas_team_member |
|-------------------|----------------|-------------|--------------------|-----------------|------------|------------------|
| **campaign** create | ✅ all orgs | ✅ org | ⚠️ org (optional: team/client) | ❌ | ✅ org | ⚠️ org |
| **campaign** read | ✅ all | ✅ org | ⚠️ org | ⚠️ assigned clients | ✅ org | ⚠️ org |
| **campaign** update | ✅ all | ✅ org | ⚠️ org | ❌ | ✅ org | ⚠️ org |
| **campaign** delete | ✅ all | ✅ org | ⚠️ org | ❌ | ✅ org | ⚠️ org |
| **campaign** list | ✅ all | ✅ org | ⚠️ org | ⚠️ assigned clients | ✅ org | ⚠️ org |
| **job** create/update | ✅ | ✅ org | ⚠️ org | ❌ | ✅ org | ⚠️ org |
| **job** run (agents) | ✅ | ✅ org | ⚠️ org | ❌ | ✅ org | ⚠️ org |
| **asset** create | ✅ | ✅ org | ⚠️ org | ❌ | ✅ org | ⚠️ org |
| **asset** create_public | ✅ | ⚠️ org (if allowed) | ❌ | ❌ | ⚠️ org | ❌ |
| **asset** read/list | ✅ | ✅ org | ⚠️ org | ⚠️ assigned clients | ✅ org | ⚠️ org |
| **asset** update/delete | ✅ | ✅ org | ⚠️ org | ❌ | ✅ org | ⚠️ org |
| **asset** reuse | ✅ | ✅ org | ⚠️ org | ❌ | ✅ org | ⚠️ org |
| **review** read | ✅ | ✅ org | ⚠️ org | ⚠️ assigned clients | ✅ org | ⚠️ org |
| **review** submit_feedback | ✅ | ✅ org | ⚠️ org | ⚠️ assigned clients | ✅ org | ⚠️ org |
| **agent_run** run | ✅ | ✅ org | ⚠️ org | ❌ | ✅ org | ⚠️ org |
| **agent_run** render | ✅ | ✅ org | ⚠️ org | ❌ | ✅ org | ⚠️ org |
| **client** CRUD / list | ✅ | ✅ org | ⚠️ org (optional) | ❌ | ✅ org | ⚠️ org |
| **organization** read/update | ✅ | ✅ own org | ❌ (read only if needed) | ❌ | ✅ own org | ❌ |
| **organization** manage_team | ✅ | ✅ org | ❌ | ❌ | ✅ org | ❌ |
| **analytics** read | ✅ | ✅ org | ⚠️ org | ❌ or ⚠️ clients | ✅ org | ⚠️ org |

Scoping rules (when ⚠️):

- **org:** All data filtered by `user.orgId` (and optionally `client.orgId` for campaign/asset).
- **assigned clients:** For `client_reviewer`, only clients (and their campaigns/assets/review) linked to that user (e.g. via ClientStaff or a User–Client join).
- **team:** Optional: further restrict agency_team_member / saas_team_member by team → client assignment (see SCHEMA_ALIGNMENT.md Team/Client).

---

## 5. Tenancy rules (summary)

- **Organization** is the tenant boundary. Every Client, Campaign, Asset, and Run belongs to one org (via Client or direct orgId).
- **Platform admin** can act across orgs; everyone else is scoped to at most one org.
- **Asset reuse:** Users can reuse assets they can read: org public assets + client-scoped assets for clients they can access.
- **Public (common) assets:** Only platform_admin or agency_admin/saas_owner (if org policy allows) can create; enforcement via existing `ALLOW_PUBLIC_ASSET_CREATE` or future org flag.

---

## 6. Where this is documented in the codebase

| Item | Location |
|------|----------|
| Role and resource enums | `lib/rbac/types.ts` |
| Types and context interfaces | `lib/rbac/types.ts` (`RbacRole`, `RbacResource`, `RbacAction`, `RbacContext`) |
| This design doc | `docs/RBAC_AND_TENANCY.md` |
| Target User/Team schema | `docs/SCHEMA_ALIGNMENT.md` |
| Current architecture (no auth) | `docs/ARCHITECTURE_AUDIT.md` |

No auth implementation exists yet; routers and API routes do not use these types. When adding auth, use `lib/rbac/types.ts` and this doc to enforce checks.
