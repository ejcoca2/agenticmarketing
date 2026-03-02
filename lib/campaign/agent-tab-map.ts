import type { AgentId } from "@/lib/agents/config"

/**
 * Maps each AIWorkspace tab to the agent(s) that produce its content.
 * Used for per-tab "Regenerate" buttons.
 */
export const TAB_TO_AGENTS: Record<string, AgentId[]> = {
  strategy: ["marketing_strategist", "campaign_planner"],
  copy: ["copy_writer"],
  visuals: ["graphic_designer", "motion_designer"],
  variations: ["marketing_strategist", "campaign_planner"],
  media: ["media_buyer"],
  seo: ["seo_specialist"],
  performance: ["performance_analyst"],
}
