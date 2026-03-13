import type { Intake } from "@/lib/schemas/campaign"
import { marketingStrategySchema, type MarketingStrategy } from "@/lib/schemas/campaign"
import { runAgent, type ChatClients } from "./runner"

export async function runMarketingStrategistAgent(
  intake: Intake,
  clients: ChatClients
) {
  const userPrompt = `Using the campaign brief below, produce a high-level marketing strategy as JSON.

You MUST populate these two fields (they are required):
- strategic_direction: 2–3 sentences describing the overall campaign vision and how it supports the objective (use brand, audience, and objective from the intake).
- target_positioning: How the brand should be perceived by the target audience; tie to the brand description and audience motivations.

Then add key_differentiators, competitive_angles, and strategic_recommendations as appropriate.

BRAND
- name: ${intake.brand.name}
- industry: ${intake.brand.industry}
- description: ${intake.brand.description}

AUDIENCE
- primarySegment: ${intake.audience.primarySegment}
- painPoints: ${(intake.audience.painPoints ?? []).slice(0, 5).join("; ")}
- motivations: ${(intake.audience.motivations ?? []).slice(0, 5).join("; ")}

OBJECTIVE & CHANNELS
- objective: ${intake.objective}
- channels: ${intake.channels.join(", ")}
- tone: ${intake.tone.join(", ")}
- budget: ${intake.budget ?? "N/A"}
- timeline: ${intake.timeline ?? "N/A"}

GOALS & CONTEXT
- businessGoals: ${intake.businessGoals ?? "N/A"}
- targetKpis: ${JSON.stringify(intake.targetKpis ?? {}, null, 2)}
- competitiveContext (first 3): ${JSON.stringify((intake.competitiveContext ?? []).slice(0, 3), null, 2)}
- geoTargeting: ${(intake.geoTargeting ?? []).join(", ") || "N/A"}
- seoKeywords (first 10): ${(intake.seoKeywords ?? []).slice(0, 10).join(", ")}
- existingUrls (first 3): ${(intake.existingUrls ?? []).slice(0, 3).join(", ")}

ASSET GUIDELINES
- visual assets: ${intake.assetGuidelines ?? "N/A"}
- motion/video: ${intake.motionGuidelines ?? "N/A"}`
  const feedbackBlock =
    (intake.additionalContext?.trim().length ?? 0) > 0
      ? `\n\nReviewer feedback / proposed changes (apply these and return updated strategy JSON):\n${(intake.additionalContext ?? "").trim()}\n\n`
      : ""
  const fullPrompt = `${userPrompt}${feedbackBlock}`

  const result = await runAgent("marketing_strategist", fullPrompt, marketingStrategySchema, clients)
  if (!result.success) return result
  const data = result.data as Record<string, unknown>
  if (!data.strategic_direction || !(data.strategic_direction as string).trim()) {
    data.strategic_direction = `Campaign for ${intake.brand.name} targeting ${intake.audience.primarySegment}. Objective: ${intake.objective}. ${intake.brand.description || ""}`.trim()
  }
  if (!data.target_positioning || !(data.target_positioning as string).trim()) {
    data.target_positioning = intake.brand.description || `Position ${intake.brand.name} as the preferred choice for ${intake.audience.primarySegment} based on their motivations and needs.`
  }
  return { success: true, data: result.data, usage: result.usage }
}

export type { MarketingStrategy }
