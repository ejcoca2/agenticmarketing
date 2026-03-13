import { NextResponse } from "next/server"
import OpenAI from "openai"
import type { GenerateIntake, GenerateResponse } from "@/lib/types"
import { parseJsonBody } from "@/lib/api/route-helpers"

export const runtime = "nodejs"

const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY! })

export async function POST(req: Request): Promise<NextResponse<GenerateResponse>> {
  const parsedBody = await parseJsonBody(req)
  if (!parsedBody.ok) return parsedBody.response as NextResponse<GenerateResponse>

  const intake = parsedBody.body as GenerateIntake

  try {
    const strategy = await runJsonPrompt(STRATEGY_SYSTEM, buildStrategyUser(intake))
    const strategySummary = summarizeStrategy(strategy)

    const [copy, creatives] = await Promise.all([
      runJsonPrompt(COPY_SYSTEM, buildCopyUser(intake, strategySummary)),
      runJsonPrompt(CREATIVE_SYSTEM, buildCreativeUser(intake, strategySummary)),
    ])

    return NextResponse.json({ strategy, copy, creatives })
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unknown error"
    console.error("[/api/generate]", message)
    return NextResponse.json({ error: message }, { status: 502 })
  }
}

// ─── OpenAI helper ────────────────────────────────────────────────────────────

async function runJsonPrompt(system: string, user: string): Promise<Record<string, unknown>> {
  const res = await openai.chat.completions.create({
    model: "gpt-4.1-mini",
    messages: [
      { role: "system", content: system },
      { role: "user", content: user },
    ],
    response_format: { type: "json_object" },
    temperature: 0.6,
  })

  const content = res.choices[0]?.message?.content
  if (!content) throw new Error("Empty model response")
  return JSON.parse(content) as Record<string, unknown>
}

// ─── System prompts ───────────────────────────────────────────────────────────

const STRATEGY_SYSTEM =
  "You are a senior marketing strategist at a performance agency. Return ONLY valid JSON."

const COPY_SYSTEM =
  "You are a direct-response copywriter creating compliant, on-brand ads. Return ONLY valid JSON."

const CREATIVE_SYSTEM =
  "You are a creative director for paid social. Return ONLY valid JSON."

// ─── User prompt builders ─────────────────────────────────────────────────────

function buildStrategyUser(intake: GenerateIntake): string {
  return `Using the intake JSON below, produce campaign strategy as JSON with keys:
campaign_name, positioning, audience_segments, channel_plan, offers_and_ctas, kpis, ab_test_plan, compliance_notes.

Intake:
${JSON.stringify(intake, null, 2)}`
}

function summarizeStrategy(strategy: Record<string, unknown>): string {
  const s = strategy as {
    positioning?: { core_promise?: string; proof_points?: string[] }
    channel_plan?: { Meta?: { creative_angles?: string[] } }
    offers_and_ctas?: unknown
  }
  return JSON.stringify({
    core_promise: s.positioning?.core_promise,
    proof_points: s.positioning?.proof_points,
    creative_angles: s.channel_plan?.Meta?.creative_angles,
    offers: s.offers_and_ctas,
  })
}

function buildCopyUser(intake: GenerateIntake, strategySummary: string): string {
  return `Write channel-specific ad copy variants.
Return JSON with keys: meta_ads, x_ads, google_search_ads, linkedin_ads, email.

Rules:
- Be compliant with intake constraints.
- Provide multiple variants in arrays.

Intake:
${JSON.stringify(intake, null, 2)}

Strategy Summary:
${strategySummary}`
}

function buildCreativeUser(intake: GenerateIntake, strategySummary: string): string {
  return `Create visual concepts and image prompts.
Return JSON with keys: visual_concepts, creative_variations, animation_ideas.

Intake:
${JSON.stringify(intake, null, 2)}

Strategy Summary:
${strategySummary}`
}
