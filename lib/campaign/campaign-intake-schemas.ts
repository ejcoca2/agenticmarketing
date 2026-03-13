import { z } from "zod"
import { PAID_PLATFORMS, ORGANIC_PLATFORMS } from "./intake-form-schema"

// ─── Campaign context ────────────────────────────────────────────────────────

export const campaignContextSchema = z.object({
  campaignMode: z.enum(["content_only", "launch_plan"]),
  name: z.string().min(1, "Campaign name is required"),
  objective: z.string().min(1, "Objective is required"),
  audience: z.string().min(1, "Audience is required"),
  offer: z.string().min(1, "Offer is required"),
  toneOrConstraints: z.string().min(1, "Tone / constraints is required"),
  references: z.string().optional(),
  assets: z.string().optional(),
  clientId: z.string().optional(),
  budget: z.string().optional(),
  timeline: z.string().optional(),
  kpiFocus: z.string().optional(),
  tracking: z.string().optional(),
})

export type CampaignContextSchema = z.infer<typeof campaignContextSchema>

// ─── Per-job config schemas ──────────────────────────────────────────────────

export const campaignStrategyJobConfigSchema = z.object({
  channels: z.array(z.string()).min(1, "Select at least one channel"),
  budget: z.string().optional(),
  kpis: z.string().optional(),
})

export const adCreativeBatchJobConfigSchema = z.object({
  paidPlatforms: z.array(z.string()).min(1, "Select at least one platform"),
  numConcepts: z.number().int().min(1).max(20),
  formats: z.array(z.string()).min(1, "Select at least one format"),
  generateAssets: z.boolean(),
  includeMotion: z.boolean(),
  assetGuidelines: z.string().optional(),
  motionGuidelines: z.string().optional(),
  funnelStage: z.string().optional(),
  targetingNotes: z.string().optional(),
  placements: z.string().optional(),
  destinationUrl: z.string().optional(),
})

export const socialContentBatchJobConfigSchema = z.object({
  organicPlatforms: z.array(z.string()).min(1, "Select at least one platform"),
  numPosts: z.number().int().min(1).max(30),
  includeCarousels: z.boolean(),
  includeReels: z.boolean(),
  generateAssets: z.boolean(),
  assetGuidelines: z.string().optional(),
  motionGuidelines: z.string().optional(),
  themes: z.string().optional(),
  cadence: z.string().optional(),
  offerTieIn: z.string().optional(),
  repurposingToggle: z.boolean().optional(),
})

export const emailSequenceJobConfigSchema = z.object({
  goal: z.string().min(1, "Goal is required"),
  sequenceLength: z.number().int().min(1).max(20),
  primaryCTA: z.string().min(1, "Primary CTA is required"),
  segment: z.string().optional(),
  schedulePrefs: z.string().optional(),
  segmentationRules: z.string().optional(),
  espTarget: z.string().optional(),
})

export const landingPageJobConfigSchema = z.object({
  pageGoal: z.string().min(1, "Page goal is required"),
  offer: z.string().min(1, "Offer is required"),
  proofPoints: z.string().optional(),
  faqs: z.string().optional(),
  conversionEventName: z.string().optional(),
  formFields: z.string().optional(),
  trackingNotes: z.string().optional(),
  abTestPlanToggle: z.boolean().optional(),
})

// ─── Job entry (discriminated union) ─────────────────────────────────────────

export const jobEntrySchema = z.discriminatedUnion("jobType", [
  z.object({ jobType: z.literal("campaign_strategy"), config: campaignStrategyJobConfigSchema }),
  z.object({ jobType: z.literal("ad_creative_batch"), config: adCreativeBatchJobConfigSchema }),
  z.object({ jobType: z.literal("social_content_batch"), config: socialContentBatchJobConfigSchema }),
  z.object({ jobType: z.literal("email_sequence"), config: emailSequenceJobConfigSchema }),
  z.object({ jobType: z.literal("landing_page"), config: landingPageJobConfigSchema }),
])

export const campaignIntakePayloadSchema = z.object({
  campaign: campaignContextSchema,
  jobs: z.array(jobEntrySchema).min(1, "Select at least one job type"),
})

export type CampaignIntakePayloadSchema = z.infer<typeof campaignIntakePayloadSchema>

export { PAID_PLATFORMS, ORGANIC_PLATFORMS }

export const AD_FORMATS = [
  { id: "static", label: "Static image" },
  { id: "video", label: "Video" },
  { id: "carousel", label: "Carousel" },
  { id: "story", label: "Story" },
] as const
