import { z } from "zod"
import type { AgentId } from "@/lib/agents/config"
import {
  LEGACY_JOB_TYPE_OPTIONS,
  PIPELINES_LEGACY_FLOW,
  type ApiJobType,
} from "./job-architecture"

// ─── Job types (from job-architecture; API flow uses 5 types, no seo_article) ─

export type JobType = ApiJobType

export const JOB_TYPE_OPTIONS = LEGACY_JOB_TYPE_OPTIONS.filter(
  (o): o is (typeof LEGACY_JOB_TYPE_OPTIONS)[number] & { value: ApiJobType } =>
    o.value !== "seo_article"
)

// ─── Platform sets ───────────────────────────────────────────────────────────

export const PAID_PLATFORMS = [
  { id: "meta", channel: "Meta" },
  { id: "google", channel: "Google Ads" },
  { id: "linkedin", channel: "LinkedIn" },
  { id: "tiktok", channel: "TikTok" },
] as const

export const ORGANIC_PLATFORMS = [
  { id: "instagram", channel: "Instagram" },
  { id: "tiktok", channel: "TikTok" },
  { id: "linkedin", channel: "LinkedIn" },
  { id: "twitter", channel: "X (Twitter)" },
] as const

// ─── Per-job config (drives both UI visibility and validation) ───────────────

export type IntakeField =
  | "budget" | "channels" | "offer" | "timeline"
  | "numberOfConcepts" | "includeMotion" | "generateAssets"
  | "numberOfPosts" | "includeReels"
  | "sequenceLength" | "goal"

export interface JobTypeConfig {
  fields: Set<IntakeField>
  platforms?: readonly { id: string; channel: string }[]
}

export const JOB_TYPE_CONFIG: Record<JobType, JobTypeConfig> = {
  campaign: {
    fields: new Set(["budget", "channels", "offer", "timeline"]),
  },
  ad_creative_batch: {
    fields: new Set(["channels", "numberOfConcepts", "includeMotion", "generateAssets"]),
    platforms: PAID_PLATFORMS,
  },
  social_content_batch: {
    fields: new Set(["channels", "numberOfPosts", "includeReels", "generateAssets"]),
    platforms: ORGANIC_PLATFORMS,
  },
  email_sequence: {
    fields: new Set(["sequenceLength", "goal"]),
  },
  landing_page: {
    fields: new Set(["offer", "goal"]),
  },
}

// ─── JOB_PIPELINES (from job-architecture) ───────────────────────────────────

export const JOB_PIPELINES: Record<JobType, AgentId[]> = PIPELINES_LEGACY_FLOW

// ─── Flow UI (step labels, page title, which tabs to show after generation) ───

export const WORKSPACE_TAB_IDS = [
  "strategy", "copy", "visuals", "motion", "variations", "media", "seo", "performance",
] as const

export type WorkspaceTabId = (typeof WORKSPACE_TAB_IDS)[number]

export interface JobTypeFlowConfig {
  flowTitle: string
  step1Label: string
  step2Label: string
  /** Tabs to show in the review workspace; first is default. */
  tabs: readonly WorkspaceTabId[]
  showPlatformPreview: boolean
}

export const JOB_TYPE_FLOW: Record<JobType, JobTypeFlowConfig> = {
  campaign: {
    flowTitle: "New Campaign",
    step1Label: "Campaign Brief",
    step2Label: "Review & Launch",
    tabs: ["strategy", "copy", "visuals", "motion", "variations", "media", "seo", "performance"],
    showPlatformPreview: true,
  },
  ad_creative_batch: {
    flowTitle: "New Ad Creatives",
    step1Label: "Ad Creative Brief",
    step2Label: "Review Ad Creatives",
    tabs: ["copy", "visuals", "motion"],
    showPlatformPreview: false,
  },
  social_content_batch: {
    flowTitle: "New Social Content",
    step1Label: "Social Content Brief",
    step2Label: "Review Social Content",
    tabs: ["copy", "visuals", "motion"],
    showPlatformPreview: false,
  },
  email_sequence: {
    flowTitle: "New Email Sequence",
    step1Label: "Email Brief",
    step2Label: "Review Email Sequence",
    tabs: ["strategy", "copy"],
    showPlatformPreview: false,
  },
  landing_page: {
    flowTitle: "New Landing Page",
    step1Label: "Landing Page Brief",
    step2Label: "Review Landing Page",
    tabs: ["copy", "visuals", "seo"],
    showPlatformPreview: false,
  },
}

/**
 * Resolves the actual agent list for a given form submission.
 * Strips designer/motion roles based on generateAssets, includeMotion, includeReels.
 */
export function resolvePipeline(values: {
  jobType: JobType
  generateAssets?: boolean
  includeMotion?: boolean
  includeReels?: boolean
}): AgentId[] {
  let pipeline = [...JOB_PIPELINES[values.jobType]]
  if (values.generateAssets === false) {
    pipeline = pipeline.filter((id) => id !== "graphic_designer" && id !== "motion_designer")
  } else {
    if (values.jobType === "ad_creative_batch" && !values.includeMotion) {
      pipeline = pipeline.filter((id) => id !== "motion_designer")
    }
    if (values.jobType === "social_content_batch" && !values.includeReels) {
      pipeline = pipeline.filter((id) => id !== "motion_designer")
    }
  }
  return pipeline
}

// ─── Zod schema ──────────────────────────────────────────────────────────────

export const intakeFormSchema = z.object({
  jobType: z.enum(["campaign", "ad_creative_batch", "social_content_batch", "email_sequence", "landing_page"]),
  clientId: z.string().min(1, "Select a client"),
  brandName: z.string().min(1, "Brand name is required"),
  industry: z.string().min(1, "Industry is required"),
  objective: z.enum([
    "brand_awareness",
    "audience_engagement",
    "traffic_website_visits",
    "lead_generation",
    "conversion_sales",
    "product_launch",
    "event_promotion",
    "customer_education",
    "customer_retention",
    "re_engagement",
  ]),
  audience: z.string().min(1, "Target audience is required"),
  tone: z.string().min(1, "Tone is required"),

  // Conditional fields (optional at schema level, enforced in superRefine)
  budget: z.string().optional(),
  offer: z.string().optional(),
  channels: z.array(z.string()).optional(),
  timeline: z.string().optional(),

  // ad_creative_batch
  numberOfConcepts: z.number().int().min(1).max(20).optional(),
  includeMotion: z.boolean().optional(),
  generateAssets: z.boolean().optional(),

  // social_content_batch
  numberOfPosts: z.number().int().min(1).max(30).optional(),
  includeReels: z.boolean().optional(),

  // email_sequence / landing_page
  sequenceLength: z.number().int().min(1).max(20).optional(),
  goal: z.string().optional(),

  // Extended / brand kit fields
  businessGoals: z.string().optional(),
  targetKpiPrimary: z.string().optional(),
  targetKpiTarget: z.string().optional(),
  competitors: z.string().optional(),
  launchDate: z.string().optional(),
  brandColors: z.string().optional(),
  brandFonts: z.string().optional(),
  logoDescription: z.string().optional(),
  complianceRules: z.string().optional(),
  geoTargeting: z.array(z.string()).optional(),
  seoKeywords: z.string().optional(),
  existingUrls: z.string().optional(),
  additionalContext: z.string().optional(),
}).superRefine((data, ctx) => {
  const cfg = JOB_TYPE_CONFIG[data.jobType]
  if (!cfg) return

  if (cfg.fields.has("channels") && (!data.channels || data.channels.length === 0)) {
    ctx.addIssue({ code: z.ZodIssueCode.custom, message: "Select at least one platform", path: ["channels"] })
  }
  if (cfg.fields.has("offer") && (!data.offer || data.offer.trim().length === 0)) {
    ctx.addIssue({ code: z.ZodIssueCode.custom, message: "Offer / key message is required", path: ["offer"] })
  }
  if (cfg.fields.has("goal") && (!data.goal || data.goal.trim().length === 0)) {
    ctx.addIssue({ code: z.ZodIssueCode.custom, message: "Goal is required", path: ["goal"] })
  }
  if (cfg.fields.has("budget") && (!data.budget || data.budget.trim().length === 0)) {
    ctx.addIssue({ code: z.ZodIssueCode.custom, message: "Budget is required", path: ["budget"] })
  }
})

export type IntakeFormSchema = z.infer<typeof intakeFormSchema>
