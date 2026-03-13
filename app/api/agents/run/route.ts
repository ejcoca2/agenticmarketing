import { NextResponse } from "next/server"
import { z } from "zod"
import OpenAI from "openai"
import { parseJsonBody } from "@/lib/api/route-helpers"
import { intakeSchema } from "@/lib/schemas/campaign"
import { normalizeIntakeForApi } from "@/lib/campaign/normalize-intake"
import { runCampaignPipeline } from "@/lib/orchestrator/pipeline"
import {
  runSingleAgent,
  runAgentSequence,
  buildPriorFromDraft,
  type AgentId,
  type PriorOutputs,
} from "@/lib/orchestrator/run-single-agent"
import { getOrchestrator } from "@/lib/orchestrator/runner"
import { dbAvailable, prisma } from "@/lib/db"
import { AGENT_IDS } from "@/lib/agents/config"
import { JOB_TYPE_OPTIONS, type JobType } from "@/lib/campaign/intake-form-schema"
import { OUTPUT_SECTIONS_BY_JOB } from "@/lib/campaign/job-architecture"

export const runtime = "nodejs"

const VALID_JOB_TYPES = JOB_TYPE_OPTIONS.map((o) => o.value) as string[]

/** Run-route-only keys: not part of Intake; stripped before normalizing intake, then re-applied for validation. */
const RUN_OPTION_KEYS = [
  "jobType", "agentId", "agentIds", "priorOutputs", "campaignId", "orgId",
  "regenerateConceptIndex", "regenerateConceptKind",
  "generateAssets", "includeMotion", "includeReels",
  "numberOfConcepts", "numberOfPosts", "sequenceLength", "goal",
] as const

const regenerateSchema = intakeSchema.extend({
  jobType: z.string().optional(),
  agentId: z.enum(AGENT_IDS as unknown as [string, ...string[]]).optional(),
  agentIds: z.array(z.enum(AGENT_IDS as unknown as [string, ...string[]])).optional(),
  priorOutputs: z.record(z.string(), z.unknown()).optional(),
  campaignId: z.string().optional(),
  orgId: z.string().optional(),
  regenerateConceptIndex: z.number().int().min(0).optional(),
  regenerateConceptKind: z.enum(["visual", "motion"]).optional(),
  generateAssets: z.boolean().optional(),
  includeMotion: z.boolean().optional(),
  includeReels: z.boolean().optional(),
  numberOfConcepts: z.number().optional(),
  numberOfPosts: z.number().optional(),
  sequenceLength: z.number().optional(),
  goal: z.string().optional(),
})

const OUTPUT_KEYS_BY_JOB = OUTPUT_SECTIONS_BY_JOB

function toApiResponse(m: PriorOutputs, jobType?: JobType): Record<string, unknown> {
  const strategy = (m.strategy ?? m.plan ?? {}) as Record<string, unknown>
  const plan = (m.plan ?? m.strategy ?? {}) as Record<string, unknown>
  const full: Record<string, unknown> = {
    strategy,
    plan,
    copy: (m.copy ?? {}) as Record<string, unknown>,
    creatives: (m.creatives ?? {}) as Record<string, unknown>,
    review: m.review
      ? { approved: m.review.approved, issues: m.review.issues, suggestions: m.review.suggestions }
      : undefined,
    mediaPlan: (m.mediaPlan ?? {}) as Record<string, unknown>,
    seo: (m.seo ?? {}) as Record<string, unknown>,
    performance: (m.performance ?? {}) as Record<string, unknown>,
  }
  if (jobType && OUTPUT_KEYS_BY_JOB[jobType]) {
    const allowed = new Set(OUTPUT_KEYS_BY_JOB[jobType])
    return Object.fromEntries(Object.entries(full).filter(([k]) => allowed.has(k)))
  }
  return full
}

/** Ensure strategy object has strategic_direction and target_positioning so the Strategy tab is never empty.
 * We always need these two for the Strategy tab; they are filled from agent output, or from intake when missing. */
function ensureStrategyFields(res: Record<string, unknown>, intake: Record<string, unknown>): void {
  if (!res.strategy || typeof res.strategy !== "object") {
    res.strategy = {}
  }
  const strategy = res.strategy as Record<string, unknown>
  const brand = intake.brand as { name?: string; description?: string } | undefined
  const audience = intake.audience as { primarySegment?: string } | undefined
  const objective = (intake.objective as string) || "brand_awareness"
  const brandName = brand?.name ?? "Brand"
  const segment = audience?.primarySegment ?? "target audience"
  const desc = (brand?.description as string) ?? ""
  if (!strategy.strategic_direction || String(strategy.strategic_direction).trim() === "") {
    strategy.strategic_direction = `Campaign for ${brandName} targeting ${segment}. Objective: ${objective}. ${desc}`.trim()
  }
  if (!strategy.target_positioning || String(strategy.target_positioning).trim() === "") {
    strategy.target_positioning = desc || `Position ${brandName} as the preferred choice for ${segment}.`
  }
}

function formatSingleAgentResponse(
  agentId: AgentId,
  data: Record<string, unknown>,
  prior: PriorOutputs
): Record<string, unknown> {
  const base = toApiResponse(prior)
  switch (agentId) {
    case "marketing_strategist":
      return { ...base, strategy: data }
    case "campaign_planner":
      return { ...base, plan: data }
    case "copy_writer":
      return { ...base, copy: data }
    case "brand_voice_guardian":
      return { ...base, review: data }
    case "graphic_designer":
      return { ...base, creatives: { ...prior.creatives, ...data } }
    case "motion_designer":
      return {
        ...base,
        creatives: {
          ...prior.creatives,
          motion_concepts: (data as { motion_concepts?: unknown }).motion_concepts,
          animation_ideas: (data as { animation_ideas?: unknown }).animation_ideas,
        },
      }
    case "media_buyer":
      return { ...base, mediaPlan: data }
    case "seo_specialist":
      return { ...base, seo: data }
    case "performance_analyst":
      return { ...base, performance: data }
    default:
      return base
  }
}

export async function POST(req: Request) {
  const openaiKey = process.env.OPENAI_API_KEY?.trim()
  const anthropicKey = process.env.ANTHROPIC_API_KEY?.trim()
  const hasOpenAI = openaiKey?.startsWith("sk-")
  const hasAnthropic = !!anthropicKey?.length
  if (!hasOpenAI && !hasAnthropic) {
    return NextResponse.json(
      {
        error:
          "At least one API key is required. Set OPENAI_API_KEY and/or ANTHROPIC_API_KEY in .env.local. Use ANTHROPIC_API_KEY for agents whose AGENT_<ID>_MODEL is a claude-* model.",
      },
      { status: 503 }
    )
  }

  const openai = hasOpenAI ? new OpenAI({ apiKey: openaiKey! }) : new OpenAI({ apiKey: "sk-placeholder" })
  let anthropic: import("@anthropic-ai/sdk").default | undefined
  if (hasAnthropic) {
    const Anthropic = (await import("@anthropic-ai/sdk")).default
    anthropic = new Anthropic({ apiKey: anthropicKey! })
  }
  const parsedBody = await parseJsonBody(req)
  if (!parsedBody.ok) return parsedBody.response

  const body = parsedBody.body as Record<string, unknown>

  try {
    // Accept nested (campaign/jobs/reusedAssets) or flat Intake; normalize server-side before validation.
    const runOptions: Record<string, unknown> = {}
    for (const key of RUN_OPTION_KEYS) {
      if (key in body) runOptions[key] = body[key]
    }
    const intakePayload = { ...body }
    for (const key of RUN_OPTION_KEYS) delete intakePayload[key]
    const normalizedIntake = normalizeIntakeForApi(intakePayload as Record<string, unknown>)
    const toValidate = { ...normalizedIntake, ...runOptions }

    const parsed = regenerateSchema.safeParse(toValidate)
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Validation failed", issues: parsed.error.flatten().fieldErrors },
        { status: 400 }
      )
    }

    const {
      agentId, agentIds, priorOutputs, campaignId, orgId,
      regenerateConceptIndex, regenerateConceptKind,
      jobType: rawJobType, generateAssets, includeMotion, includeReels,
      numberOfConcepts, numberOfPosts, sequenceLength, goal,
      ...intakeData
    } = parsed.data
    const intake = intakeData
    const jobType = (rawJobType && VALID_JOB_TYPES.includes(rawJobType)) ? rawJobType as JobType : undefined
    const intakeForAgents =
      typeof regenerateConceptIndex === "number" && regenerateConceptKind && typeof parsed.data.additionalContext === "string"
        ? { ...intake, additionalContext: parsed.data.additionalContext }
        : intake

    if (agentId || agentIds) {
      const prior = priorOutputs
        ? buildPriorFromDraft(priorOutputs as Parameters<typeof buildPriorFromDraft>[0])
        : buildPriorFromDraft({})

      const useOrchestrator = dbAvailable && agentIds?.length && (campaignId || orgId) &&
        !(typeof regenerateConceptIndex === "number" && regenerateConceptKind)

      if (useOrchestrator) {
        let clientId: string | undefined
        if (campaignId) {
          const campaign = await prisma?.campaign.findUnique({
            where: { id: campaignId },
            select: { clientId: true },
          })
          clientId = campaign?.clientId ?? undefined
        }
        const orchestrator = getOrchestrator()
        const { runId } = await orchestrator.startRun(
          {
            campaignId,
            clientId,
            orgId,
            agentIds: agentIds as AgentId[],
            intake,
            priorOutputs: priorOutputs as Record<string, unknown>,
          },
          { openai, anthropic }
        )
        const run = await orchestrator.executeRun(runId, { openai, anthropic })
        const merged = run.mergedOutput ?? {}
        const response = toApiResponse(merged as PriorOutputs, jobType)
        ensureStrategyFields(response, intake as Record<string, unknown>)
        return NextResponse.json(response)
      }

      if (agentIds?.length) {
        // When scoped to one concept, run single agent with options to minimize tokens; otherwise run sequence.
        const regenerateOptions =
          agentIds.length === 1 && typeof regenerateConceptIndex === "number" && regenerateConceptKind
            ? { regenerateConceptIndex, regenerateConceptKind }
            : undefined
        if (regenerateOptions) {
          const singleId = agentIds[0] as AgentId
          const result = await runSingleAgent(singleId, intakeForAgents, prior, openai, anthropic, regenerateOptions)
          if (!result.success) {
            return NextResponse.json(
              { error: `Agent '${result.agentId}' failed: ${result.error}`, failedAgentId: result.agentId },
              { status: 502 }
            )
          }
          const response = formatSingleAgentResponse(singleId, result.data, prior)
          ensureStrategyFields(response, intake as Record<string, unknown>)
          if (result.usage) {
            (response as Record<string, unknown>).usage = {
              byAgent: [result.usage],
              totalInputTokens: result.usage.inputTokens,
              totalOutputTokens: result.usage.outputTokens,
              totalTokens: result.usage.totalTokens,
              totalEstimatedCostUsd: result.usage.estimatedCostUsd ?? 0,
            }
          }
          return NextResponse.json(response)
        }
        // Agent sequence: concept-only; no image/video render in this path.
        const result = await runAgentSequence(
          agentIds as AgentId[],
          intake,
          prior,
          openai,
          anthropic
        )
        if (!result.success) {
          return NextResponse.json(
            { error: `Agent '${result.agentId}' failed: ${result.error}`, failedAgentId: result.agentId },
            { status: 502 }
          )
        }
        const response = toApiResponse(result.merged, jobType)
        ensureStrategyFields(response, intake as Record<string, unknown>)
        ;(response as Record<string, unknown>).usage = result.usage
        return NextResponse.json(response)
      }

      const singleId = (agentId ?? agentIds?.[0]) as AgentId
      // Single agent run: concept-only for graphic_designer/motion_designer; no render in this path.
      const regenerateOptionsFallback =
        typeof regenerateConceptIndex === "number" && regenerateConceptKind
          ? { regenerateConceptIndex, regenerateConceptKind }
          : undefined
      const result = await runSingleAgent(singleId, intakeForAgents, prior, openai, anthropic, regenerateOptionsFallback)
      if (!result.success) {
        return NextResponse.json(
          { error: `Agent '${result.agentId}' failed: ${result.error}`, failedAgentId: result.agentId },
          { status: 502 }
        )
      }
      const response = formatSingleAgentResponse(singleId, result.data, prior)
      ensureStrategyFields(response, intake as Record<string, unknown>)
      if (result.usage) {
        (response as Record<string, unknown>).usage = {
          byAgent: [result.usage],
          totalInputTokens: result.usage.inputTokens,
          totalOutputTokens: result.usage.outputTokens,
          totalTokens: result.usage.totalTokens,
          totalEstimatedCostUsd: result.usage.estimatedCostUsd ?? 0,
        }
      }
      return NextResponse.json(response)
    }

    // No agentId/agentIds — full pipeline run. Concept-only: this path never triggers image/video render.
    const result = await runCampaignPipeline(intake, openai, anthropic)

    if (!result.success) {
      return NextResponse.json(
        {
          error: `Agent failed at step '${result.step}': ${result.error}`,
          failedAgentId: result.step,
        },
        { status: 502 }
      )
    }

    const { plan, copy, review, creatives, mediaPlan, seo, performance } = result

    const fullResponse: Record<string, unknown> = {
      strategy: result.strategy as Record<string, unknown>,
      plan: plan as Record<string, unknown>,
      copy: copy as Record<string, unknown>,
      creatives: creatives as Record<string, unknown>,
      review: {
        approved: review.approved,
        issues: review.issues,
        suggestions: review.suggestions,
      },
      mediaPlan: mediaPlan as Record<string, unknown>,
      seo: seo as Record<string, unknown>,
      performance: performance as Record<string, unknown>,
      usage: result.usage,
    }
    ensureStrategyFields(fullResponse, intake as Record<string, unknown>)

    if (jobType && OUTPUT_KEYS_BY_JOB[jobType]) {
      const allowed = new Set(OUTPUT_KEYS_BY_JOB[jobType])
      return NextResponse.json(
        Object.fromEntries(Object.entries(fullResponse).filter(([k]) => allowed.has(k)))
      )
    }
    return NextResponse.json(fullResponse)
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unknown error"
    const is401 = message.includes("401") || message.toLowerCase().includes("incorrect api key")
    console.error("[/api/agents/run]", message)
    return NextResponse.json(
      {
        error: is401
          ? "OpenAI API key is invalid or expired. Update OPENAI_API_KEY in .env.local, then restart the dev server (Ctrl+C, then pnpm dev)."
          : message,
      },
      { status: 502 }
    )
  }
}
