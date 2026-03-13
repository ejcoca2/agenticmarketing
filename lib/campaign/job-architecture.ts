/**
 * Central job architecture config: single source of truth for
 * - job types (campaign flow + legacy flow)
 * - campaign modes
 * - role pipelines per job
 * - output sections per job (API response filtering)
 * - whether rendering is allowed per job type
 *
 * Field visibility/requiredness and per-job config shapes remain in
 * campaign-intake-types, campaign-intake-schemas, and job-config-panel
 * (getDefaultJobConfig) to limit scope. They can be migrated later.
 */

import type { AgentId } from "@/lib/agents/config"

// ─── Campaign modes ───────────────────────────────────────────────────────

export const CAMPAIGN_MODES = [
  {
    value: "content_only",
    label: "Content only",
    description:
      "Create content and concepts only; no budget or launch planning.",
  },
  {
    value: "launch_plan",
    label: "Launch plan",
    description:
      "Include budget, timeline, KPI focus, and tracking for launch planning (no publishing yet).",
  },
] as const

export type CampaignMode = (typeof CAMPAIGN_MODES)[number]["value"]

// ─── Campaign flow job types (campaign-as-container) ────────────────────────

export const CAMPAIGN_JOB_TYPES = [
  "campaign_strategy",
  "ad_creative_batch",
  "social_content_batch",
  "email_sequence",
  "landing_page",
] as const

export type CampaignJobType = (typeof CAMPAIGN_JOB_TYPES)[number]

export const CAMPAIGN_JOB_TYPE_OPTIONS: { value: CampaignJobType; label: string }[] = [
  { value: "campaign_strategy", label: "Campaign Strategy" },
  { value: "ad_creative_batch", label: "Ad Creative Batch" },
  { value: "social_content_batch", label: "Social Content Batch" },
  { value: "email_sequence", label: "Email Sequence" },
  { value: "landing_page", label: "Landing Page" },
]

// ─── Legacy flow job types (single-job / wizard; used by API run route) ─────

export const LEGACY_JOB_TYPES = [
  "campaign",
  "ad_creative_batch",
  "social_content_batch",
  "email_sequence",
  "landing_page",
  "seo_article",
] as const

export type LegacyJobType = (typeof LEGACY_JOB_TYPES)[number]

/** Job types supported by the /api/agents/run response filter (no seo_article). */
export type ApiJobType = Exclude<LegacyJobType, "seo_article">

export const LEGACY_JOB_TYPE_OPTIONS: {
  value: LegacyJobType
  label: string
  description: string
}[] = [
  {
    value: "campaign",
    label: "Full Campaign",
    description:
      "Strategy, copy, visuals, media plan, SEO, and performance forecast",
  },
  {
    value: "ad_creative_batch",
    label: "Ad Creatives",
    description: "Batch of ad concepts for selected platforms",
  },
  {
    value: "social_content_batch",
    label: "Social Content",
    description: "Batch of social media posts and optional Reels",
  },
  {
    value: "email_sequence",
    label: "Email Sequence",
    description: "Multi-step email drip sequence",
  },
  {
    value: "landing_page",
    label: "Landing Page",
    description: "Copy, layout, and SEO for a landing page",
  },
  {
    value: "seo_article",
    label: "SEO Article",
    description: "Keyword-optimized long-form article",
  },
]

// ─── Pipelines: campaign flow (campaign-as-container) ───────────────────────

export const PIPELINES_CAMPAIGN_FLOW: Record<CampaignJobType, AgentId[]> = {
  campaign_strategy: ["marketing_strategist", "campaign_planner"],
  ad_creative_batch: [
    "marketing_strategist",
    "copy_writer",
    "graphic_designer",
    "motion_designer",
    "brand_voice_guardian",
  ],
  social_content_batch: [
    "copy_writer",
    "graphic_designer",
    "motion_designer",
    "brand_voice_guardian",
  ],
  email_sequence: [
    "marketing_strategist",
    "copy_writer",
    "brand_voice_guardian",
  ],
  landing_page: [
    "campaign_planner",
    "copy_writer",
    "graphic_designer",
    "seo_specialist",
    "brand_voice_guardian",
  ],
}

// ─── Pipelines: legacy flow (single-job / wizard) ───────────────────────────

export const PIPELINES_LEGACY_FLOW: Record<LegacyJobType, AgentId[]> = {
  campaign: [
    "marketing_strategist",
    "campaign_planner",
    "copy_writer",
    "brand_voice_guardian",
    "graphic_designer",
    "motion_designer",
    "media_buyer",
    "seo_specialist",
    "performance_analyst",
  ],
  ad_creative_batch: [
    "campaign_planner",
    "copy_writer",
    "brand_voice_guardian",
    "graphic_designer",
    "motion_designer",
  ],
  social_content_batch: [
    "campaign_planner",
    "copy_writer",
    "brand_voice_guardian",
    "graphic_designer",
    "motion_designer",
  ],
  email_sequence: [
    "marketing_strategist",
    "copy_writer",
    "brand_voice_guardian",
  ],
  landing_page: [
    "copy_writer",
    "brand_voice_guardian",
    "graphic_designer",
    "seo_specialist",
  ],
  seo_article: ["seo_specialist", "copy_writer", "brand_voice_guardian"],
}

// ─── Output sections (API response keys per job type) ───────────────────────

export const OUTPUT_SECTIONS_BY_JOB: Record<ApiJobType, string[]> = {
  campaign: [
    "strategy",
    "plan",
    "copy",
    "creatives",
    "review",
    "mediaPlan",
    "seo",
    "performance",
  ],
  ad_creative_batch: ["copy", "creatives", "review"],
  social_content_batch: ["copy", "creatives", "review"],
  email_sequence: ["strategy", "plan", "copy", "review"],
  landing_page: ["copy", "creatives", "review", "seo"],
}

// ─── Rendering allowed (per job type: can this job produce renderable assets?) ─

export const RENDERING_ALLOWED_BY_JOB: Record<LegacyJobType, boolean> = {
  campaign: true,
  ad_creative_batch: true,
  social_content_batch: true,
  email_sequence: false,
  landing_page: true,
  seo_article: false,
}

/** Campaign job types: rendering allowed (for campaign flow). */
export const RENDERING_ALLOWED_CAMPAIGN: Record<CampaignJobType, boolean> = {
  campaign_strategy: false,
  ad_creative_batch: true,
  social_content_batch: true,
  email_sequence: false,
  landing_page: true,
}
