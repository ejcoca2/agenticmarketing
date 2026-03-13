import { z } from "zod"
import { JOB_TYPES } from "./types"

// ─── Base schema (shared fields) ─────────────────────────────────────────────

const baseFields = {
  name: z.string().min(1, "Job name is required"),
  clientId: z.string().optional(),
  objective: z.string().optional(),
  targetAudience: z.string().optional(),
  brandProfileId: z.string().optional(),
  toneOverride: z.string().optional(),
  timeline: z.string().optional(),
  references: z.string().optional(),
  notes: z.string().optional(),
  generateAssets: z.boolean().default(true),
}

// ─── Per-job schemas ─────────────────────────────────────────────────────────

const campaignSchema = z.object({
  ...baseFields,
  jobType: z.literal("campaign"),
  budget: z.string().min(1, "Budget is required"),
  channels: z.array(z.string()).min(1, "Select at least one channel"),
})

const adCreativeBatchSchema = z.object({
  ...baseFields,
  jobType: z.literal("ad_creative_batch"),
  platforms: z.array(z.string()).min(1, "Select at least one platform"),
  numberOfConcepts: z.number().int().min(1).max(20).default(5),
  includeMotion: z.boolean().default(false),
})

const socialContentBatchSchema = z.object({
  ...baseFields,
  jobType: z.literal("social_content_batch"),
  platforms: z.array(z.string()).min(1, "Select at least one platform"),
  numberOfPosts: z.number().int().min(1).max(30).default(5),
  includeReels: z.boolean().default(false),
})

const emailSequenceSchema = z.object({
  ...baseFields,
  jobType: z.literal("email_sequence"),
  sequenceLength: z.number().int().min(1).max(20).default(3),
  goal: z.string().min(1, "Goal is required"),
})

const landingPageSchema = z.object({
  ...baseFields,
  jobType: z.literal("landing_page"),
  goal: z.string().min(1, "Goal is required"),
  offer: z.string().min(1, "Offer is required"),
})

const seoArticleSchema = z.object({
  ...baseFields,
  jobType: z.literal("seo_article"),
  keyword: z.string().min(1, "Target keyword is required"),
  wordCount: z.number().int().min(300).max(10000).default(1500),
})

// ─── Discriminated union ─────────────────────────────────────────────────────

export const jobIntakeSchema = z.discriminatedUnion("jobType", [
  campaignSchema,
  adCreativeBatchSchema,
  socialContentBatchSchema,
  emailSequenceSchema,
  landingPageSchema,
  seoArticleSchema,
])

export type JobIntakeSchema = z.infer<typeof jobIntakeSchema>

/** Validate a jobType string */
export const jobTypeSchema = z.enum(JOB_TYPES)

/** Individual schemas exported for form-level validation */
export {
  campaignSchema,
  adCreativeBatchSchema,
  socialContentBatchSchema,
  emailSequenceSchema,
  landingPageSchema,
  seoArticleSchema,
}
