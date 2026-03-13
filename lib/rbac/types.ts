/**
 * RBAC and tenancy types (design only; no auth enforcement).
 * See docs/RBAC_AND_TENANCY.md for the full matrix and tenancy rules.
 */

/** User role for access control. Align with future User.role (e.g. SCHEMA_ALIGNMENT.md). */
export const RBAC_ROLES = [
  "platform_admin",
  "agency_admin",
  "agency_team_member",
  "client_reviewer",
  "saas_owner",
  "saas_team_member",
] as const

export type RbacRole = (typeof RBAC_ROLES)[number]

/** Resource types that can be permission-scoped. */
export const RBAC_RESOURCES = [
  "organization",
  "client",
  "campaign",
  "job",
  "asset",
  "review",
  "agent_run",
  "analytics",
] as const

export type RbacResource = (typeof RBAC_RESOURCES)[number]

/** Actions on resources. */
export const RBAC_ACTIONS = [
  "read",
  "create",
  "update",
  "delete",
  "list",
  "run_agents",
  "comment",
  "reuse_assets",
  "create_public",
  "submit_feedback",
  "render",
  "manage_team",
] as const

export type RbacAction = (typeof RBAC_ACTIONS)[number]

/** Scope of access: all orgs (platform_admin), single org, or assigned clients only (client_reviewer). */
export type RbacScope = "all" | "org" | "assigned_clients"

/** Permission check input (for future middleware/helpers). */
export interface RbacContext {
  role: RbacRole
  orgId: string | null
  /** For client_reviewer: client IDs the user can access. */
  clientIds: string[]
}

/** Optional: resource context for a permission check (e.g. campaign's clientId). */
export interface RbacResourceContext {
  orgId?: string | null
  clientId?: string | null
}
