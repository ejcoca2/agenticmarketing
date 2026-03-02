export { buildIntake, type IntakeFormValues } from "./build-intake"
export { normalizeIntakeForApi } from "./normalize-intake"
export { intakeFormSchema, type IntakeFormSchema } from "./intake-form-schema"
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

export function buildDraftFromCampaign(c: CampaignLike): CampaignDraft | undefined {
  if (!c.strategy || !c.copy) return undefined
  const s = c.strategy as Record<string, unknown>
  return {
    strategy: c.strategy,
    copy: c.copy,
    creatives: c.creatives ?? {},
    review: c.review,
    mediaPlan: s.mediaPlan as Record<string, unknown> | undefined,
    seo: s.seo as Record<string, unknown> | undefined,
    performance: s.performance as Record<string, unknown> | undefined,
  }
}
