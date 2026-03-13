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
import { getClientForAgent, type AgentId } from "@/lib/agents/config"
import type { AgentUsageItem, RunUsageSummary } from "@/lib/agents/usage"
import { aggregateUsage } from "@/lib/agents/usage"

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
  usage?: AgentUsageItem
}

export interface SingleAgentError {
  success: false
  agentId: AgentId
  error: string
}

export type SingleAgentOutput = SingleAgentResult | SingleAgentError

/** Build PriorOutputs from campaign draft. Strategy = strategist output, plan = planner output; legacy drafts may only have strategy (plan-shaped). */
export function buildPriorFromDraft(draft: {
  strategy?: Record<string, unknown>
  plan?: Record<string, unknown>
  copy?: Record<string, unknown>
  creatives?: Record<string, unknown>
  review?: Record<string, unknown>
  mediaPlan?: Record<string, unknown>
  seo?: Record<string, unknown>
  performance?: Record<string, unknown>
}): PriorOutputs {
  const strategy = draft.strategy as MarketingStrategy | undefined
  const plan = (draft.plan ?? draft.strategy) as CampaignPlan | undefined
  const mediaPlan = (draft.mediaPlan ?? (draft.plan ?? draft.strategy)?.mediaPlan) as MediaPlan | undefined
  const seo = (draft.seo ?? (draft.plan ?? draft.strategy)?.seo) as SeoCopy | undefined
  const perf = (draft.performance ?? (draft.plan ?? draft.strategy)?.performance) as PerformanceForecast | undefined
  return {
    strategy,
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
  usage: RunUsageSummary
}

export interface AgentSequenceError {
  success: false
  agentId: AgentId
  error: string
}

export type AgentSequenceOutput = AgentSequenceResult | AgentSequenceError

function toAgentUsageItem(
  agentId: AgentId,
  u: { inputTokens: number; outputTokens: number; totalTokens: number; estimatedCostUsd?: number }
): AgentUsageItem {
  return { agentId, inputTokens: u.inputTokens, outputTokens: u.outputTokens, totalTokens: u.totalTokens, estimatedCostUsd: u.estimatedCostUsd }
}

/**
 * Runs multiple agents in sequence. Each agent receives prior outputs from the merged result.
 * Returns the merged prior after all agents complete (for UI to update draft).
 */
export async function runAgentSequence(
  agentIds: AgentId[],
  intake: Intake,
  prior: PriorOutputs,
  openai: OpenAI,
  anthropic?: Anthropic
): Promise<AgentSequenceOutput> {
  let merged: PriorOutputs = { ...prior }
  const usageByAgent: AgentUsageItem[] = []

  for (const id of agentIds) {
    const out = await runSingleAgent(id, intake, merged, openai, anthropic)
    if (!out.success) return { success: false, agentId: id, error: out.error }
    if (out.usage) {
      usageByAgent.push(out.usage)
    } else {
      usageByAgent.push({ agentId: id, inputTokens: 0, outputTokens: 0, totalTokens: 0 })
    }
    merged = mergeAgentOutput(merged, id, out.data)
  }

  return {
    success: true,
    agentIds,
    merged,
    usage: aggregateUsage(usageByAgent),
  }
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
/**
 * Synthesize a minimal MarketingStrategy from the intake when
 * marketing_strategist wasn't in the pipeline.
 */
function fallbackStrategy(intake: Intake): MarketingStrategy {
  return {
    strategic_direction: `Campaign for ${intake.brand.name} targeting ${intake.audience.primarySegment}.`,
    target_positioning: intake.brand.description,
    key_differentiators: intake.brand.uniqueValueProps ?? [],
    competitive_angles: [],
    strategic_recommendations: [],
  }
}

/**
 * Synthesize a minimal CampaignPlan from the intake when
 * campaign_planner wasn't in the pipeline.
 */
function fallbackPlan(intake: Intake): CampaignPlan {
  return {
    campaign_name: intake.brand.name,
    positioning: {
      core_promise: intake.brand.description,
    },
    audience_segments: [intake.audience.primarySegment],
    channel_plan: Object.fromEntries(intake.channels.map((c) => [c, {}])),
  }
}

/**
 * Synthesize a minimal AdCreative from the intake when
 * copy_writer wasn't in the pipeline.
 */
function fallbackCopy(): AdCreative {
  return {}
}

/**
 * Synthesize a minimal MediaPlan when media_buyer wasn't in the pipeline.
 */
function fallbackMediaPlan(intake: Intake): MediaPlan {
  return {
    budget_allocation: intake.channels.map((c) => ({
      channel: c,
      amount_pct: Math.round(100 / (intake.channels.length || 1)),
    })),
  }
}

/**
 * Runs a single agent with intake and prior outputs from upstream agents.
 * When an upstream dependency is missing (because it wasn't in the pipeline),
 * a minimal fallback is synthesized from the intake so the agent can still run.
 */
export async function runSingleAgent(
  agentId: AgentId,
  intake: Intake,
  prior: PriorOutputs,
  openai: OpenAI,
  anthropic?: Anthropic,
  options?: { regenerateConceptIndex?: number; regenerateConceptKind?: "visual" | "motion" }
): Promise<SingleAgentOutput> {
  const clients = { openai: getClientForAgent(agentId, openai), anthropic }
  switch (agentId) {
    case "marketing_strategist": {
      const r = await runMarketingStrategistAgent(intake, clients)
      if (!r.success) return { success: false, agentId, error: (r as { error: string }).error }
      return { success: true, agentId, data: r.data as Record<string, unknown>, usage: r.usage ? toAgentUsageItem(agentId, r.usage) : undefined }
    }
    case "campaign_planner": {
      const strat = prior.strategy ?? fallbackStrategy(intake)
      const r = await runCampaignPlannerAgent(intake, strat, clients)
      if (!r.success) return { success: false, agentId, error: (r as { error: string }).error }
      return { success: true, agentId, data: r.data as Record<string, unknown>, usage: r.usage ? toAgentUsageItem(agentId, r.usage) : undefined }
    }
    case "copy_writer": {
      const plan = prior.plan ?? fallbackPlan(intake)
      const r = await runCopyWriterAgent(intake, plan, clients)
      if (!r.success) return { success: false, agentId, error: (r as { error: string }).error }
      return { success: true, agentId, data: r.data as Record<string, unknown>, usage: r.usage ? toAgentUsageItem(agentId, r.usage) : undefined }
    }
    case "brand_voice_guardian": {
      const copy = prior.copy ?? fallbackCopy()
      const r = await runBrandVoiceGuardianAgent(intake, copy, clients, { priorReview: prior.review })
      if (!r.success) return { success: false, agentId, error: (r as { error: string }).error }
      return { success: true, agentId, data: r.data as Record<string, unknown>, usage: r.usage ? toAgentUsageItem(agentId, r.usage) : undefined }
    }
    case "graphic_designer": {
      const plan = prior.plan ?? fallbackPlan(intake)
      const copy = prior.copy ?? fallbackCopy()
      const opts = (options as { regenerateConceptIndex?: number; regenerateConceptKind?: string } | undefined)
      const designerOpts =
        opts?.regenerateConceptKind === "visual" && typeof opts?.regenerateConceptIndex === "number"
          ? { currentCreatives: prior.creatives, regenerateOnlyIndex: opts.regenerateConceptIndex }
          : undefined
      const r = await runGraphicDesignerAgent(intake, plan, copy, clients, designerOpts)
      if (!r.success) return { success: false, agentId, error: (r as { error: string }).error }
      return { success: true, agentId, data: r.data as Record<string, unknown>, usage: r.usage ? toAgentUsageItem(agentId, r.usage) : undefined }
    }
    case "motion_designer": {
      const plan = prior.plan ?? fallbackPlan(intake)
      const opts = (options as { regenerateConceptIndex?: number; regenerateConceptKind?: string } | undefined)
      const designerOpts =
        opts?.regenerateConceptKind === "motion" && typeof opts?.regenerateConceptIndex === "number"
          ? { currentCreatives: prior.creatives as { motion_concepts?: unknown[] }, regenerateOnlyIndex: opts.regenerateConceptIndex }
          : undefined
      const r = await runMotionDesignerAgent(intake, plan, clients, designerOpts)
      if (!r.success) return { success: false, agentId, error: (r as { error: string }).error }
      return { success: true, agentId, data: r.data as Record<string, unknown>, usage: r.usage ? toAgentUsageItem(agentId, r.usage) : undefined }
    }
    case "media_buyer": {
      const plan = prior.plan ?? fallbackPlan(intake)
      const r = await runMediaBuyerAgent(intake, plan, clients)
      if (!r.success) return { success: false, agentId, error: (r as { error: string }).error }
      return { success: true, agentId, data: r.data as Record<string, unknown>, usage: r.usage ? toAgentUsageItem(agentId, r.usage) : undefined }
    }
    case "seo_specialist": {
      const plan = prior.plan ?? fallbackPlan(intake)
      const copy = prior.copy ?? fallbackCopy()
      const r = await runSeoSpecialistAgent(intake, plan, copy, clients)
      if (!r.success) return { success: false, agentId, error: (r as { error: string }).error }
      return { success: true, agentId, data: r.data as Record<string, unknown>, usage: r.usage ? toAgentUsageItem(agentId, r.usage) : undefined }
    }
    case "performance_analyst": {
      const plan = prior.plan ?? fallbackPlan(intake)
      const mediaPlan = prior.mediaPlan ?? fallbackMediaPlan(intake)
      const r = await runPerformanceAnalystAgent(intake, plan, mediaPlan, clients)
      if (!r.success) return { success: false, agentId, error: (r as { error: string }).error }
      return { success: true, agentId, data: r.data as Record<string, unknown>, usage: r.usage ? toAgentUsageItem(agentId, r.usage) : undefined }
    }
    default: {
      const _: never = agentId
      return { success: false, agentId, error: `Unknown agent: ${agentId}` }
    }
  }
}
