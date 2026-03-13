import type { AgentRole, JobIntake, JobType } from "./types"
import { PIPELINES_LEGACY_FLOW } from "@/lib/campaign/job-architecture"

/**
 * Default agent pipeline per job type (from job-architecture).
 * Order matters — agents run sequentially and later agents depend on earlier outputs.
 */
export const JOB_PIPELINES: Record<JobType, AgentRole[]> = PIPELINES_LEGACY_FLOW

const ASSET_AGENTS: Set<AgentRole> = new Set(["graphic_designer", "motion_designer"])

/**
 * Resolves the actual pipeline for a given intake.
 * Strips designer/motion agents when generateAssets is false.
 */
export function resolvePipeline(intake: JobIntake): AgentRole[] {
  const base = JOB_PIPELINES[intake.jobType]
  if (!intake.generateAssets) {
    return base.filter((id) => !ASSET_AGENTS.has(id))
  }

  if (intake.jobType === "ad_creative_batch" && !intake.includeMotion) {
    return base.filter((id) => id !== "motion_designer")
  }
  if (intake.jobType === "social_content_batch" && !intake.includeReels) {
    return base.filter((id) => id !== "motion_designer")
  }

  return base
}
