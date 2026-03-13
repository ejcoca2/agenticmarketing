import type { AgentId } from "@/lib/agents/config"

/**
 * Maps each AIWorkspace tab (by agent id) to the single agent that produces its content.
 * Used for 9-tab workspace: one tab per agent; only tabs for campaign-used agents are enabled.
 */
export const AGENT_TAB_IDS: AgentId[] = [
  "marketing_strategist",
  "campaign_planner",
  "copy_writer",
  "brand_voice_guardian",
  "graphic_designer",
  "motion_designer",
  "media_buyer",
  "seo_specialist",
  "performance_analyst",
]

export const AGENT_TAB_LABELS: Record<AgentId, string> = {
  marketing_strategist: "Strategy",
  campaign_planner: "Plan",
  copy_writer: "Copy",
  brand_voice_guardian: "Brand",
  graphic_designer: "Visuals",
  motion_designer: "Motion",
  media_buyer: "Media",
  seo_specialist: "SEO",
  performance_analyst: "Performance",
}

/**
 * Legacy: maps composite tab id to agent(s) for per-tab regenerate.
 * Used when workspace is in "7 tabs" mode (jobType flow).
 */
export const TAB_TO_AGENTS: Record<string, AgentId[]> = {
  strategy: ["marketing_strategist", "campaign_planner"],
  copy: ["copy_writer"],
  visuals: ["graphic_designer"],
  motion: ["motion_designer"],
  variations: ["marketing_strategist", "campaign_planner"],
  media: ["media_buyer"],
  seo: ["seo_specialist"],
  performance: ["performance_analyst"],
}
