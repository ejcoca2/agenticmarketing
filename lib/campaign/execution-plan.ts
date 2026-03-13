/**
 * Canonical ExecutionPlan: single source of truth between intake and pipeline execution.
 * Represents the fully resolved plan for running AI jobs (does not trigger execution).
 *
 * Intake Wizard → ExecutionPlan → Agent Pipeline
 */

import type { AgentId } from "@/lib/agents/config"
import type { CampaignMode, LegacyJobType } from "./job-architecture"
import {
  PIPELINES_LEGACY_FLOW,
  RENDERING_ALLOWED_BY_JOB,
} from "./job-architecture"

// ─── Campaign context (resolved for execution) ───────────────────────────────

export interface ExecutionPlanCampaign {
  /** Set when campaign is persisted. */
  id?: string
  name: string
  clientId?: string
  campaignMode?: CampaignMode
  objective?: string
  audience?: string
  offer?: string
  tone?: string
  brandProfileId?: string
  constraints?: string
  timeline?: string
  /** Instructions for how the AI should use selected/uploaded assets. */
  assetsUsageNotes?: string
  /** New files uploaded in the Assets step (data URLs + rich metadata). */
  uploadedAssets?: {
    name: string
    dataUrl: string
    context: string
    description?: string
    usage?: string
    category?: "uploaded" | "reference" | "generated" | "branding" | "logo"
    scope?: "campaign" | "account"
  }[]
}

// ─── Reused assets (resolved for execution) ──────────────────────────────────

export interface ExecutionPlanReusedAssets {
  /** Flat list of all asset IDs selected for reuse. */
  assetIds: string[]
  /** Asset IDs grouped by type (for agent context). */
  assetsByType: {
    copy: string[]
    images: string[]
    motion: string[]
    audio: string[]
    concepts: string[]
  }
  /** How to use reused assets (e.g. "use_as_context"). */
  reuseStrategy?: string
}

// ─── Job in execution plan (resolved pipeline + flags) ──────────────────────

export type ExecutionPlanJobType = LegacyJobType

export interface ExecutionPlanJob {
  jobType: ExecutionPlanJobType
  /** Job-specific config from intake (unchanged). */
  config: Record<string, unknown>
  /** Resolved agent roles for this job (from job-architecture). */
  roles: AgentId[]
  /** Whether this job should produce renderable assets (concept-first; render on demand). */
  renderAssets: boolean
  /** Asset IDs to pass as context for this job (subset of reused assets by relevance). */
  reusedAssetIds?: string[]
}

// ─── Execution plan ─────────────────────────────────────────────────────────

export interface ExecutionPlan {
  campaign: ExecutionPlanCampaign
  reusedAssets: ExecutionPlanReusedAssets
  jobs: ExecutionPlanJob[]
}

// ─── Resolve pipeline for a legacy job (mirrors lib/jobs/pipelines logic) ───

function resolveRolesForLegacyJob(
  jobType: LegacyJobType,
  config: Record<string, unknown>
): AgentId[] {
  const base = [...PIPELINES_LEGACY_FLOW[jobType]]
  const generateAssets = config.generateAssets as boolean | undefined
  if (generateAssets === false) {
    return base.filter(
      (id) => id !== "graphic_designer" && id !== "motion_designer"
    )
  }
  if (jobType === "ad_creative_batch" && !config.includeMotion) {
    return base.filter((id) => id !== "motion_designer")
  }
  if (jobType === "social_content_batch" && !config.includeReels) {
    return base.filter((id) => id !== "motion_designer")
  }
  return base
}

/** Whether this job should produce renderable assets (type allows + config permits). */
function resolveRenderAssets(
  jobType: LegacyJobType,
  config: Record<string, unknown>
): boolean {
  if (!RENDERING_ALLOWED_BY_JOB[jobType]) return false
  const generateAssets = config.generateAssets as boolean | undefined
  return generateAssets !== false
}

// ─── Intake payload shape (wizard output) ───────────────────────────────────

export interface ExecutionPlanPayloadInput {
  campaign: {
    name: string
    clientId?: string
    campaignMode?: string
    objective?: string
    audience?: string
    offer?: string
    toneOverride?: string
    constraints?: string
    assetsUsageNotes?: string
    uploadedAssets?: {
      name: string
      dataUrl: string
      context: string
      description?: string
      usage?: string
      category?: "uploaded" | "reference" | "generated" | "branding" | "logo"
      scope?: "campaign" | "account"
    }[]
  }
  reusedAssets: {
    copy: string[]
    images: string[]
    motion: string[]
    audio: string[]
    concepts: string[]
  }
  jobs: Array<{
    jobType: LegacyJobType
    config: Record<string, unknown>
  }>
}

// ─── Builder ───────────────────────────────────────────────────────────────

/**
 * Builds the canonical ExecutionPlan from intake payload (wizard output).
 * Resolves job pipelines from job-architecture, attaches campaign context,
 * includes reused asset references, and sets render flags.
 */
export function buildExecutionPlan(
  payload: ExecutionPlanPayloadInput
): ExecutionPlan {
  const assetIds: string[] = []
  const { copy, images, motion, audio, concepts } = payload.reusedAssets
  assetIds.push(...copy, ...images, ...motion, ...audio, ...concepts)

  const jobs: ExecutionPlanJob[] = payload.jobs.map((job) => {
    const reusedAssetIds: string[] = []
    if (job.jobType === "campaign" || job.jobType === "ad_creative_batch" || job.jobType === "social_content_batch") {
      reusedAssetIds.push(...copy, ...images, ...motion, ...concepts)
    }
    if (job.jobType === "email_sequence" || job.jobType === "landing_page") {
      reusedAssetIds.push(...copy)
    }
    return {
      jobType: job.jobType,
      config: job.config,
      roles: resolveRolesForLegacyJob(job.jobType, job.config),
      renderAssets: resolveRenderAssets(job.jobType, job.config),
      reusedAssetIds: reusedAssetIds.length > 0 ? reusedAssetIds : undefined,
    }
  })

  const campaign: ExecutionPlanCampaign = {
    name: payload.campaign.name,
    clientId: payload.campaign.clientId,
    campaignMode:
      payload.campaign.campaignMode === "content_only" ||
      payload.campaign.campaignMode === "launch_plan"
        ? payload.campaign.campaignMode
        : undefined,
    objective: payload.campaign.objective,
    audience: payload.campaign.audience,
    offer: payload.campaign.offer,
    tone: payload.campaign.toneOverride,
    constraints: payload.campaign.constraints,
    assetsUsageNotes: payload.campaign.assetsUsageNotes,
    uploadedAssets: payload.campaign.uploadedAssets,
  }

  return {
    campaign,
    reusedAssets: {
      assetIds,
      assetsByType: {
        copy: [...copy],
        images: [...images],
        motion: [...motion],
        audio: [...audio],
        concepts: [...concepts],
      },
      reuseStrategy: assetIds.length > 0 ? "use_as_context" : undefined,
    },
    jobs,
  }
}
