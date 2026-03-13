/**
 * Maps campaign intake jobs to agent IDs for generation and workspace tabs.
 * Aligned to strategy/planning, paid ads, social, content, email, website, and product jobs.
 * Performance Analyst is used only for analytics/optimization jobs (e.g. performance analysis, A/B plan),
 * not for content-creation campaigns.
 */

import type { AgentId } from "@/lib/agents/config"
import type { CampaignJobType, JobEntry } from "./campaign-intake-types"
import { CAMPAIGN_JOB_TYPE_OPTIONS, PIPELINES_CAMPAIGN_FLOW } from "./job-architecture"

/** Human-readable agent names for UI summary. */
export const AGENT_DISPLAY_NAMES: Record<AgentId, string> = {
  marketing_strategist: "Strategist",
  campaign_planner: "Campaign Planner",
  copy_writer: "Copywriter",
  brand_voice_guardian: "Brand Guardian",
  graphic_designer: "Graphic Designer",
  motion_designer: "Motion Designer",
  media_buyer: "Media Buyer",
  seo_specialist: "SEO Specialist",
  performance_analyst: "Performance Analyst",
}

/**
 * Agents per campaign job type (content creation).
 * Sourced from job-architecture.ts (PIPELINES_CAMPAIGN_FLOW).
 */
const CAMPAIGN_JOB_AGENTS = PIPELINES_CAMPAIGN_FLOW

function agentsForJob(entry: JobEntry): AgentId[] {
  const base = [...CAMPAIGN_JOB_AGENTS[entry.jobType]]

  if (entry.jobType === "ad_creative_batch") {
    const c = entry.config
    if (c.generateAssets === false) {
      return base.filter((id) => id !== "graphic_designer" && id !== "motion_designer")
    }
    if (!c.includeMotion) {
      return base.filter((id) => id !== "motion_designer")
    }
  }

  if (entry.jobType === "social_content_batch") {
    const c = entry.config
    if (c.generateAssets === false) {
      return base.filter((id) => id !== "graphic_designer" && id !== "motion_designer")
    }
    if (!c.includeReels) {
      return base.filter((id) => id !== "motion_designer")
    }
  }

  return base
}

/**
 * Returns the set of agent IDs used by this campaign based on intake.jobs.
 */
export function getCampaignUsedAgentIds(
  intake: Record<string, unknown> | undefined | null
): AgentId[] | undefined {
  if (!intake || typeof intake !== "object") return undefined
  const jobs = intake.jobs
  if (!Array.isArray(jobs) || jobs.length === 0) return undefined

  const set = new Set<AgentId>()
  for (const j of jobs) {
    if (j && typeof j === "object" && "jobType" in j && "config" in j) {
      const entry = j as JobEntry
      if (CAMPAIGN_JOB_AGENTS[entry.jobType]) {
        agentsForJob(entry).forEach((id) => set.add(id))
      }
    }
  }
  return set.size > 0 ? Array.from(set) : undefined
}

export interface JobWithAgents {
  jobType: CampaignJobType
  jobLabel: string
  agents: AgentId[]
}

/**
 * Returns the list of jobs in this campaign with the agents that support each job.
 * Used to render the "Jobs & agents" summary in the AI workspace.
 */
export function getCampaignJobsWithAgents(
  intake: Record<string, unknown> | undefined | null
): JobWithAgents[] {
  if (!intake || typeof intake !== "object") return []
  const jobs = intake.jobs
  if (!Array.isArray(jobs) || jobs.length === 0) return []

  const labelByType = Object.fromEntries(
    CAMPAIGN_JOB_TYPE_OPTIONS.map((o) => [o.value, o.label])
  ) as Record<CampaignJobType, string>

  const result: JobWithAgents[] = []
  for (const j of jobs) {
    if (j && typeof j === "object" && "jobType" in j && "config" in j) {
      const entry = j as JobEntry
      if (CAMPAIGN_JOB_AGENTS[entry.jobType]) {
        result.push({
          jobType: entry.jobType,
          jobLabel: labelByType[entry.jobType] ?? entry.jobType,
          agents: agentsForJob(entry),
        })
      }
    }
  }
  return result
}
