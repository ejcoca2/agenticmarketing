import OpenAI from "openai"
import type { Intake } from "@/lib/schemas/campaign"
import type { CampaignPlan, AdCreative } from "@/lib/schemas/campaign"
import { creativeOutputSchema, type CreativeOutput } from "@/lib/schemas/campaign"
import { runAgent } from "./runner"

export async function runGraphicDesignerAgent(
  intake: Intake,
  plan: CampaignPlan,
  copy: AdCreative,
  openai: OpenAI
) {
  const userPrompt = `Create visual concepts for this campaign. Focus on visual_concepts with detailed image_prompt for each.

Intake:
${JSON.stringify(intake, null, 2)}

Campaign Plan:
${JSON.stringify({ positioning: plan.positioning, channel_plan: plan.channel_plan }, null, 2)}

Ad Copy (for reference):
${JSON.stringify(copy, null, 2)}`

  return runAgent("graphic_designer", userPrompt, creativeOutputSchema, openai)
}

export type { CreativeOutput }
