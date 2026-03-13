export { JOB_TYPES, JOB_TYPE_OPTIONS } from "./types"
export type {
  JobType,
  JobIntake,
  BaseIntake,
  AgentRole,
  CampaignIntake,
  AdCreativeBatchIntake,
  SocialContentBatchIntake,
  EmailSequenceIntake,
  LandingPageIntake,
  SeoArticleIntake,
  JobTypeOption,
} from "./types"

export {
  jobIntakeSchema,
  jobTypeSchema,
  campaignSchema,
  adCreativeBatchSchema,
  socialContentBatchSchema,
  emailSequenceSchema,
  landingPageSchema,
  seoArticleSchema,
} from "./schemas"
export type { JobIntakeSchema } from "./schemas"

export { JOB_PIPELINES, resolvePipeline } from "./pipelines"
export { PLATFORMS, OBJECTIVES, OBJECTIVE_OUTPUT_GUIDELINES, TONES, INDUSTRIES, GEO_REGIONS } from "./config"
export type { CampaignObjectiveValue } from "./config"
