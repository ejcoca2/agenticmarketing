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

export type { AgentId }

export interface PriorOutputs {
  strategy?: MarketingStrategy
  plan?: CampaignPlan
  copy?: AdCreative
  review?: ReviewResult
  creatives?: CreativeOutput
  mediaPlan?: MediaPlan
  seo?: SeoCopy
  performance?: PerformanceForecast
}

export interface SingleAgentResult {
  success: true
  agentId: AgentId
  data: Record<string, unknown>
}

export interface SingleAgentError {
  success: false
  agentId: AgentId
  error: string
}

export type SingleAgentOutput = SingleAgentResult | SingleAgentError

/** Build PriorOutputs from campaign draft. Strategy column stores plan + mediaPlan, seo, performance. */
export function buildPriorFromDraft(draft: {
  strategy?: Record<string, unknown>
  copy?: Record<string, unknown>
  creatives?: Record<string, unknown>
  review?: Record<string, unknown>
  mediaPlan?: Record<string, unknown>
  seo?: Record<string, unknown>
  performance?: Record<string, unknown>
}): PriorOutputs {
  const s = draft.strategy as Record<string, unknown> | undefined
  const plan = s as CampaignPlan | undefined
  const mediaPlan = (draft.mediaPlan ?? s?.mediaPlan) as MediaPlan | undefined
  const seo = (draft.seo ?? s?.seo) as SeoCopy | undefined
  const perf = (draft.performance ?? s?.performance) as PerformanceForecast | undefined
  return {
    plan,
    copy: draft.copy as AdCreative | undefined,
    review: draft.review as ReviewResult | undefined,
    creatives: draft.creatives as CreativeOutput | undefined,
    mediaPlan,
    seo,
    performance: perf,
  }
}

export interface AgentSequenceResult {
  success: true
  agentIds: AgentId[]
  merged: PriorOutputs
}

export interface AgentSequenceError {
  success: false
  agentId: AgentId
  error: string
}

export type AgentSequenceOutput = AgentSequenceResult | AgentSequenceError

/**
 * Runs multiple agents in sequence. Each agent receives prior outputs from the merged result.
 * Returns the merged prior after all agents complete (for UI to update draft).
 */
export async function runAgentSequence(
  agentIds: AgentId[],
  intake: Intake,
  prior: PriorOutputs,
  openai: OpenAI
): Promise<AgentSequenceOutput> {
  let merged: PriorOutputs = { ...prior }

  for (const id of agentIds) {
    const out = await runSingleAgent(id, intake, merged, openai)
    if (!out.success) return { success: false, agentId: id, error: out.error }
    merged = mergeAgentOutput(merged, id, out.data)
  }

  return { success: true, agentIds, merged }
}

export function mergeAgentOutput(prior: PriorOutputs, agentId: AgentId, data: Record<string, unknown>): PriorOutputs {
  switch (agentId) {
    case "marketing_strategist":
      return { ...prior, strategy: data as MarketingStrategy }
    case "campaign_planner":
      return { ...prior, plan: data as CampaignPlan }
    case "copy_writer":
      return { ...prior, copy: data as AdCreative }
    case "brand_voice_guardian":
      return { ...prior, review: data as ReviewResult }
    case "graphic_designer":
      return { ...prior, creatives: { ...prior.creatives, ...data } as CreativeOutput }
    case "motion_designer":
      return {
        ...prior,
        creatives: {
          ...prior.creatives,
          motion_concepts: (data as { motion_concepts?: unknown }).motion_concepts,
          animation_ideas: (data as { animation_ideas?: unknown }).animation_ideas,
        } as CreativeOutput,
      }
    case "media_buyer":
      return { ...prior, mediaPlan: data as MediaPlan }
    case "seo_specialist":
      return { ...prior, seo: data as SeoCopy }
    case "performance_analyst":
      return { ...prior, performance: data as PerformanceForecast }
    default:
      return prior
  }
}

/**
 * Runs a single agent with intake and prior outputs from upstream agents.
 * Returns the new output for that agent.
 */
export async function runSingleAgent(
  agentId: AgentId,
  intake: Intake,
  prior: PriorOutputs,
  openai: OpenAI
): Promise<SingleAgentOutput> {
  switch (agentId) {
    case "marketing_strategist": {
      const r = await runMarketingStrategistAgent(intake, openai)
      if (!r.success) return { success: false, agentId, error: r.error }
      return { success: true, agentId, data: r.data as Record<string, unknown> }
    }
    case "campaign_planner": {
      const strat = prior.strategy
      if (!strat) return { success: false, agentId, error: "Missing strategy from Marketing Strategist" }
      const r = await runCampaignPlannerAgent(intake, strat, openai)
      if (!r.success) return { success: false, agentId, error: r.error }
      return { success: true, agentId, data: r.data as Record<string, unknown> }
    }
    case "copy_writer": {
      const plan = prior.plan
      if (!plan) return { success: false, agentId, error: "Missing plan from Campaign Planner" }
      const r = await runCopyWriterAgent(intake, plan, openai)
      if (!r.success) return { success: false, agentId, error: r.error }
      return { success: true, agentId, data: r.data as Record<string, unknown> }
    }
    case "brand_voice_guardian": {
      const copy = prior.copy
      if (!copy) return { success: false, agentId, error: "Missing copy from Copy Writer" }
      const r = await runBrandVoiceGuardianAgent(intake, copy, openai)
      if (!r.success) return { success: false, agentId, error: r.error }
      return { success: true, agentId, data: r.data as Record<string, unknown> }
    }
    case "graphic_designer": {
      const plan = prior.plan
      const copy = prior.copy
      if (!plan || !copy) return { success: false, agentId, error: "Missing plan or copy" }
      const r = await runGraphicDesignerAgent(intake, plan, copy, openai)
      if (!r.success) return { success: false, agentId, error: r.error }
      return { success: true, agentId, data: r.data as Record<string, unknown> }
    }
    case "motion_designer": {
      const plan = prior.plan
      if (!plan) return { success: false, agentId, error: "Missing plan from Campaign Planner" }
      const r = await runMotionDesignerAgent(intake, plan, openai)
      if (!r.success) return { success: false, agentId, error: r.error }
      return { success: true, agentId, data: r.data as Record<string, unknown> }
    }
    case "media_buyer": {
      const plan = prior.plan
      if (!plan) return { success: false, agentId, error: "Missing plan from Campaign Planner" }
      const r = await runMediaBuyerAgent(intake, plan, openai)
      if (!r.success) return { success: false, agentId, error: r.error }
      return { success: true, agentId, data: r.data as Record<string, unknown> }
    }
    case "seo_specialist": {
      const plan = prior.plan
      const copy = prior.copy
      if (!plan || !copy) return { success: false, agentId, error: "Missing plan or copy" }
      const r = await runSeoSpecialistAgent(intake, plan, copy, openai)
      if (!r.success) return { success: false, agentId, error: r.error }
      return { success: true, agentId, data: r.data as Record<string, unknown> }
    }
    case "performance_analyst": {
      const plan = prior.plan
      const mediaPlan = prior.mediaPlan
      if (!plan || !mediaPlan) return { success: false, agentId, error: "Missing plan or media plan" }
      const r = await runPerformanceAnalystAgent(intake, plan, mediaPlan, openai)
      if (!r.success) return { success: false, agentId, error: r.error }
      return { success: true, agentId, data: r.data as Record<string, unknown> }
    }
    default: {
      const _: never = agentId
      return { success: false, agentId, error: `Unknown agent: ${agentId}` }
    }
  }
}
