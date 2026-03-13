/**
 * Campaign-as-container intake: shared context + multiple jobs with per-job config.
 * Submission payload: { campaign: CampaignContext, jobs: JobEntry[] }
 * campaignMode drives which fields are shown and required (content_only vs launch_plan).
 *
 * Job types and campaign modes are defined in job-architecture.ts (single source of truth).
 */

import type { CampaignMode, CampaignJobType } from "./job-architecture"

export {
  CAMPAIGN_MODES,
  CAMPAIGN_JOB_TYPES,
  CAMPAIGN_JOB_TYPE_OPTIONS,
  type CampaignMode,
  type CampaignJobType,
} from "./job-architecture"

// ─── Campaign context (shared; always collected + launch_plan-only optional) ───

export interface CampaignContext {
  campaignMode: CampaignMode
  name: string
  objective: string
  audience: string
  offer: string
  /** Tone and constraints (brand voice, do's and don'ts). */
  toneOrConstraints: string
  references?: string
  assets?: string
  clientId?: string
  /** Shown only for launch_plan */
  budget?: string
  timeline?: string
  kpiFocus?: string
  tracking?: string
}

// ─── Per-job configs (content_only base + launch_plan-only optional fields) ────

export interface CampaignStrategyJobConfig {
  channels: string[]
  budget?: string
  kpis?: string
}

/** content_only: paidPlatforms, numConcepts, formats, generateAssets, includeMotion. launch_plan adds: funnelStage, targetingNotes, placements?, destinationUrl? */
export interface AdCreativeBatchJobConfig {
  paidPlatforms: string[]
  numConcepts: number
  formats: string[]
  generateAssets: boolean
  includeMotion: boolean
  /** Optional guidelines for AI-generated visual assets (style, mood, desired outcome). */
  assetGuidelines?: string
  /** Optional guidelines for AI-generated motion/video (pace, style, desired outcome). Shown when includeMotion is true. */
  motionGuidelines?: string
  funnelStage?: string
  targetingNotes?: string
  placements?: string
  destinationUrl?: string
}

/** content_only: organicPlatforms, numPosts, includeCarousels, includeReels, generateAssets, themes?. launch_plan adds: cadence, offerTieIn?, repurposingToggle */
export interface SocialContentBatchJobConfig {
  organicPlatforms: string[]
  numPosts: number
  includeCarousels: boolean
  includeReels: boolean
  generateAssets: boolean
  /** Optional guidelines for AI-generated visual assets (style, mood, desired outcome). */
  assetGuidelines?: string
  /** Optional guidelines for AI-generated Reels/short video (pace, style, desired outcome). Shown when includeReels is true. */
  motionGuidelines?: string
  themes?: string
  cadence?: string
  offerTieIn?: string
  repurposingToggle?: boolean
}

/** content_only: goal, sequenceLength, primaryCTA, segment?. launch_plan adds: schedulePrefs, segmentationRules, espTarget? */
export interface EmailSequenceJobConfig {
  goal: string
  sequenceLength: number
  primaryCTA: string
  segment?: string
  schedulePrefs?: string
  segmentationRules?: string
  espTarget?: string
}

/** content_only: pageGoal, offer, proofPoints?, faqs?. launch_plan adds: conversionEventName, formFields, trackingNotes, abTestPlanToggle */
export interface LandingPageJobConfig {
  pageGoal: string
  offer: string
  proofPoints?: string
  faqs?: string
  conversionEventName?: string
  formFields?: string
  trackingNotes?: string
  abTestPlanToggle?: boolean
}

export type JobConfigMap = {
  campaign_strategy: CampaignStrategyJobConfig
  ad_creative_batch: AdCreativeBatchJobConfig
  social_content_batch: SocialContentBatchJobConfig
  email_sequence: EmailSequenceJobConfig
  landing_page: LandingPageJobConfig
}

// ─── Job entry and payload ───────────────────────────────────────────────────

export type JobEntry =
  | { jobType: "campaign_strategy"; config: CampaignStrategyJobConfig }
  | { jobType: "ad_creative_batch"; config: AdCreativeBatchJobConfig }
  | { jobType: "social_content_batch"; config: SocialContentBatchJobConfig }
  | { jobType: "email_sequence"; config: EmailSequenceJobConfig }
  | { jobType: "landing_page"; config: LandingPageJobConfig }

export interface CampaignIntakePayload {
  campaign: CampaignContext
  jobs: JobEntry[]
}
