export { buildIntake, type IntakeFormValues } from "./build-intake"
export { normalizeIntakeForApi } from "./normalize-intake"
export { intakeFormSchema, type IntakeFormSchema } from "./intake-form-schema"
export type { CampaignIntakePayload, CampaignContext, JobEntry, CampaignJobType, CampaignMode } from "./campaign-intake-types"
export { campaignIntakePayloadSchema } from "./campaign-intake-schemas"
export {
  buildExecutionPlan,
  type ExecutionPlan,
  type ExecutionPlanCampaign,
  type ExecutionPlanJob,
  type ExecutionPlanJobType,
  type ExecutionPlanReusedAssets,
  type ExecutionPlanPayloadInput,
} from "./execution-plan"
export { getCampaignUsedAgentIds, getCampaignJobsWithAgents, AGENT_DISPLAY_NAMES } from "./campaign-pipeline"
export type { JobWithAgents } from "./campaign-pipeline"
export {
  PLATFORMS,
  OBJECTIVES,
  INDUSTRIES,
  TONES,
  GEO_REGIONS,
} from "./intake-config"

import type { CampaignDraft } from "@/lib/types"

interface CampaignLike {
  strategy?: Record<string, unknown>
  copy?: Record<string, unknown>
  creatives?: Record<string, unknown>
  review?: Record<string, unknown>
}

/** Unpack strategy JSON: may be { _strategist, _plan, mediaPlan, seo, performance } or legacy single blob. */
export function buildDraftFromCampaign(c: CampaignLike): CampaignDraft | undefined {
  if (!c.strategy || !c.copy) return undefined
  const s = c.strategy as Record<string, unknown>
  const strategist = s._strategist as Record<string, unknown> | undefined
  const planOutput = s._plan as Record<string, unknown> | undefined
  const legacyBlob = !strategist && !planOutput ? s : undefined
  return {
    strategy: (strategist ?? legacyBlob ?? {}) as Record<string, unknown>,
    plan: planOutput ?? (legacyBlob?.campaign_name ? legacyBlob : undefined),
    copy: c.copy,
    creatives: c.creatives ?? {},
    review: c.review,
    mediaPlan: s.mediaPlan as Record<string, unknown> | undefined,
    seo: s.seo as Record<string, unknown> | undefined,
    performance: s.performance as Record<string, unknown> | undefined,
  }
}
