import { NextResponse } from "next/server"
import { z } from "zod"
import OpenAI from "openai"
import { parseJsonBody } from "@/lib/api/route-helpers"
import { intakeSchema } from "@/lib/schemas/campaign"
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

export const runtime = "nodejs"

const regenerateSchema = intakeSchema.extend({
  agentId: z.enum(AGENT_IDS as unknown as [string, ...string[]]).optional(),
  agentIds: z.array(z.enum(AGENT_IDS as unknown as [string, ...string[]])).optional(),
  priorOutputs: z.record(z.string(), z.unknown()).optional(),
  campaignId: z.string().optional(),
  orgId: z.string().optional(),
})

function toApiResponse(m: PriorOutputs): Record<string, unknown> {
  const plan = m.plan as Record<string, unknown> | undefined
  return {
    strategy: plan ?? {},
    copy: (m.copy ?? {}) as Record<string, unknown>,
    creatives: (m.creatives ?? {}) as Record<string, unknown>,
    review: m.review
      ? { approved: m.review.approved, issues: m.review.issues, suggestions: m.review.suggestions }
      : undefined,
    mediaPlan: (m.mediaPlan ?? {}) as Record<string, unknown>,
    seo: (m.seo ?? {}) as Record<string, unknown>,
    performance: (m.performance ?? {}) as Record<string, unknown>,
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
      return { ...base, strategy: data }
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
  const apiKey = process.env.OPENAI_API_KEY?.trim()
  if (!apiKey?.startsWith("sk-")) {
    return NextResponse.json(
      { error: "OPENAI_API_KEY is missing or invalid. Add a valid key to .env.local and restart the dev server." },
      { status: 503 }
    )
  }

  const openai = new OpenAI({ apiKey })
  const parsedBody = await parseJsonBody(req)
  if (!parsedBody.ok) return parsedBody.response

  const parsed = regenerateSchema.safeParse(parsedBody.body)
  if (!parsed.success) {
    const issues = parsed.error.flatten().fieldErrors
    return NextResponse.json(
      { error: "Validation failed", issues },
      { status: 400 }
    )
  }

  const { agentId, agentIds, priorOutputs, campaignId, orgId, ...intakeData } = parsed.data
  const intake = intakeData

  try {
    if (agentId || agentIds) {
      const prior = priorOutputs
        ? buildPriorFromDraft(priorOutputs as Parameters<typeof buildPriorFromDraft>[0])
        : buildPriorFromDraft({})

      const useOrchestrator = dbAvailable && agentIds?.length && (campaignId || orgId)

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
          { openai }
        )
        const run = await orchestrator.executeRun(runId, { openai })
        const merged = run.mergedOutput ?? {}
        return NextResponse.json(toApiResponse(merged as PriorOutputs))
      }

      if (agentIds?.length) {
        const result = await runAgentSequence(
          agentIds as AgentId[],
          intake,
          prior,
          openai
        )
        if (!result.success) {
          return NextResponse.json(
            { error: `Agent '${result.agentId}' failed: ${result.error}` },
            { status: 502 }
          )
        }
        return NextResponse.json(toApiResponse(result.merged))
      }

      const singleId = (agentId ?? agentIds?.[0]) as AgentId
      const result = await runSingleAgent(singleId, intake, prior, openai)
      if (!result.success) {
        return NextResponse.json(
          { error: `Agent '${result.agentId}' failed: ${result.error}` },
          { status: 502 }
        )
      }
      return NextResponse.json(formatSingleAgentResponse(singleId, result.data, prior))
    }

    const result = await runCampaignPipeline(intake, openai)

    if (!result.success) {
      return NextResponse.json(
        { error: `Agent failed at step '${result.step}': ${result.error}` },
        { status: 502 }
      )
    }

    const { plan, copy, review, creatives, mediaPlan, seo, performance } = result

    return NextResponse.json({
      strategy: plan as Record<string, unknown>,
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
    })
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
