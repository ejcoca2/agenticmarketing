import OpenAI from "openai"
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
  openai: OpenAI
): Promise<PipelineOutput> {
  const r1 = await runMarketingStrategistAgent(intake, openai)
  if (!r1.success) return { success: false, step: "marketing_strategist", error: r1.error }

  const r2 = await runCampaignPlannerAgent(intake, r1.data, openai)
  if (!r2.success) return { success: false, step: "campaign_planner", error: r2.error }

  const r3 = await runCopyWriterAgent(intake, r2.data, openai)
  if (!r3.success) return { success: false, step: "copy_writer", error: r3.error }

  const r4 = await runBrandVoiceGuardianAgent(intake, r3.data, openai)
  if (!r4.success) return { success: false, step: "brand_voice_guardian", error: r4.error }

  const r5 = await runGraphicDesignerAgent(intake, r2.data, r3.data, openai)
  if (!r5.success) return { success: false, step: "graphic_designer", error: r5.error }

  const r6 = await runMotionDesignerAgent(intake, r2.data, openai)
  if (!r6.success) return { success: false, step: "motion_designer", error: r6.error }

  const r7 = await runMediaBuyerAgent(intake, r2.data, openai)
  if (!r7.success) return { success: false, step: "media_buyer", error: r7.error }

  const r8 = await runSeoSpecialistAgent(intake, r2.data, r3.data, openai)
  if (!r8.success) return { success: false, step: "seo_specialist", error: r8.error }

  const r9 = await runPerformanceAnalystAgent(intake, r2.data, r7.data, openai)
  if (!r9.success) return { success: false, step: "performance_analyst", error: r9.error }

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
  }
}
