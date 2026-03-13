import type { AgentId } from "@/lib/agents/config"
import {
  LEGACY_JOB_TYPES,
  LEGACY_JOB_TYPE_OPTIONS,
  PIPELINES_LEGACY_FLOW,
  type LegacyJobType,
} from "@/lib/campaign/job-architecture"

// ─── Job types (from job-architecture) ───────────────────────────────────────

export const JOB_TYPES = LEGACY_JOB_TYPES
export type JobType = LegacyJobType

export type AgentRole = AgentId

// ─── Base intake (shared across all job types) ───────────────────────────────

export interface BaseIntake {
  jobType: JobType
  name: string
  clientId?: string
  objective?: string
  targetAudience?: string
  brandProfileId?: string
  toneOverride?: string
  timeline?: string
  references?: string
  notes?: string
  generateAssets: boolean
}

// ─── Per-job extensions ──────────────────────────────────────────────────────

export interface CampaignIntake extends BaseIntake {
  jobType: "campaign"
  budget: string
  channels: string[]
}

export interface AdCreativeBatchIntake extends BaseIntake {
  jobType: "ad_creative_batch"
  platforms: string[]
  numberOfConcepts: number
  includeMotion: boolean
}

export interface SocialContentBatchIntake extends BaseIntake {
  jobType: "social_content_batch"
  platforms: string[]
  numberOfPosts: number
  includeReels: boolean
}

export interface EmailSequenceIntake extends BaseIntake {
  jobType: "email_sequence"
  sequenceLength: number
  goal: string
}

export interface LandingPageIntake extends BaseIntake {
  jobType: "landing_page"
  goal: string
  offer: string
}

export interface SeoArticleIntake extends BaseIntake {
  jobType: "seo_article"
  keyword: string
  wordCount: number
}

// ─── Discriminated union ─────────────────────────────────────────────────────

export type JobIntake =
  | CampaignIntake
  | AdCreativeBatchIntake
  | SocialContentBatchIntake
  | EmailSequenceIntake
  | LandingPageIntake
  | SeoArticleIntake

// ─── Job metadata for UI (from job-architecture) ─────────────────────────────

export interface JobTypeOption {
  value: JobType
  label: string
  description: string
}

export const JOB_TYPE_OPTIONS: JobTypeOption[] = [...LEGACY_JOB_TYPE_OPTIONS]
