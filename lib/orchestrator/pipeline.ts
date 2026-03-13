import OpenAI from "openai"
import type Anthropic from "@anthropic-ai/sdk"
import type { Intake } from "@/lib/schemas/campaign"
import type {
  MarketingStrategy,
  CampaignPlan,
  AdCreative,
  ReviewResult,
  CreativeOutput,
  MediaPlan,
  SeoCopy,
  PerformanceForecast,
} from "@/lib/schemas/campaign"
import { runMarketingStrategistAgent } from "@/lib/agents/marketing-strategist"
import { runCampaignPlannerAgent } from "@/lib/agents/campaign-planner"
import { runCopyWriterAgent } from "@/lib/agents/copy-writer"
import { runBrandVoiceGuardianAgent } from "@/lib/agents/brand-voice-guardian"
import { runGraphicDesignerAgent } from "@/lib/agents/graphic-designer"
import { runMotionDesignerAgent } from "@/lib/agents/motion-designer"
import { runMediaBuyerAgent } from "@/lib/agents/media-buyer"
import { runSeoSpecialistAgent } from "@/lib/agents/seo-specialist"
import { runPerformanceAnalystAgent } from "@/lib/agents/performance-analyst"
import type { AgentId } from "@/lib/agents/config"
import { getClientForAgent } from "@/lib/agents/config"
import type { AgentUsageItem, RunUsageSummary } from "@/lib/agents/usage"
import { aggregateUsage } from "@/lib/agents/usage"

export interface PipelineResult {
  success: true
  strategy: MarketingStrategy
  plan: CampaignPlan
  copy: AdCreative
  review: ReviewResult
  creatives: CreativeOutput & { motion_concepts?: unknown[] }
  mediaPlan: MediaPlan
  seo: SeoCopy
  performance: PerformanceForecast
  usage: RunUsageSummary
}

export interface PipelineError {
  success: false
  step: AgentId
  error: string
}

export type PipelineOutput = PipelineResult | PipelineError

/**
 * Runs the full 9-agent pipeline sequentially.
 * Stops on first failure and returns the error.
 */
export async function runCampaignPipeline(
  intake: Intake,
  openai: OpenAI,
  anthropic?: Anthropic
): Promise<PipelineOutput> {
  const usageByAgent: AgentUsageItem[] = []
  const addUsage = (agentId: AgentId, r: { usage?: { inputTokens: number; outputTokens: number; totalTokens: number; estimatedCostUsd?: number } }) => {
    if (r.usage) {
      usageByAgent.push({
        agentId,
        inputTokens: r.usage.inputTokens,
        outputTokens: r.usage.outputTokens,
        totalTokens: r.usage.totalTokens,
        estimatedCostUsd: r.usage.estimatedCostUsd,
      })
    } else {
      usageByAgent.push({ agentId, inputTokens: 0, outputTokens: 0, totalTokens: 0 })
    }
  }

  const clients1 = { openai: getClientForAgent("marketing_strategist", openai), anthropic }
  const r1 = await runMarketingStrategistAgent(intake, clients1)
  if (!r1.success) return { success: false, step: "marketing_strategist", error: (r1 as { error: string }).error }
  addUsage("marketing_strategist", r1)

  const clients2 = { openai: getClientForAgent("campaign_planner", openai), anthropic }
  const r2 = await runCampaignPlannerAgent(intake, r1.data, clients2)
  if (!r2.success) return { success: false, step: "campaign_planner", error: (r2 as { error: string }).error }
  addUsage("campaign_planner", r2)

  const clients3 = { openai: getClientForAgent("copy_writer", openai), anthropic }
  const r3 = await runCopyWriterAgent(intake, r2.data, clients3)
  if (!r3.success) return { success: false, step: "copy_writer", error: (r3 as { error: string }).error }
  addUsage("copy_writer", r3)

  const clients4 = { openai: getClientForAgent("brand_voice_guardian", openai), anthropic }
  const r4 = await runBrandVoiceGuardianAgent(intake, r3.data, clients4)
  if (!r4.success) return { success: false, step: "brand_voice_guardian", error: (r4 as { error: string }).error }
  addUsage("brand_voice_guardian", r4)

  const clients5 = { openai: getClientForAgent("graphic_designer", openai), anthropic }
  const r5 = await runGraphicDesignerAgent(intake, r2.data, r3.data, clients5)
  if (!r5.success) return { success: false, step: "graphic_designer", error: (r5 as { error: string }).error }
  addUsage("graphic_designer", r5)

  const clients6 = { openai: getClientForAgent("motion_designer", openai), anthropic }
  const r6 = await runMotionDesignerAgent(intake, r2.data, clients6)
  if (!r6.success) return { success: false, step: "motion_designer", error: (r6 as { error: string }).error }
  addUsage("motion_designer", r6)

  const clients7 = { openai: getClientForAgent("media_buyer", openai), anthropic }
  const r7 = await runMediaBuyerAgent(intake, r2.data, clients7)
  if (!r7.success) return { success: false, step: "media_buyer", error: (r7 as { error: string }).error }
  addUsage("media_buyer", r7)

  const clients8 = { openai: getClientForAgent("seo_specialist", openai), anthropic }
  const r8 = await runSeoSpecialistAgent(intake, r2.data, r3.data, clients8)
  if (!r8.success) return { success: false, step: "seo_specialist", error: (r8 as { error: string }).error }
  addUsage("seo_specialist", r8)

  const clients9 = { openai: getClientForAgent("performance_analyst", openai), anthropic }
  const r9 = await runPerformanceAnalystAgent(intake, r2.data, r7.data, clients9)
  if (!r9.success) return { success: false, step: "performance_analyst", error: (r9 as { error: string }).error }
  addUsage("performance_analyst", r9)

  return {
    success: true,
    strategy: r1.data,
    plan: r2.data,
    copy: r3.data,
    review: r4.data,
    creatives: {
      ...r5.data,
      motion_concepts: r6.data.motion_concepts,
      animation_ideas: r6.data.animation_ideas,
    },
    mediaPlan: r7.data,
    seo: r8.data,
    performance: r9.data,
    usage: aggregateUsage(usageByAgent),
  }
}
