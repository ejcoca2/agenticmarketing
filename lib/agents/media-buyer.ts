import OpenAI from "openai"
import type { Intake } from "@/lib/schemas/campaign"
import type { CampaignPlan } from "@/lib/schemas/campaign"
import { mediaPlanSchema, type MediaPlan } from "@/lib/schemas/campaign"
import { runAgent } from "./runner"

export async function runMediaBuyerAgent(
  intake: Intake,
  plan: CampaignPlan,
  openai: OpenAI
) {
  const userPrompt = `Create a media plan for this campaign.

Intake:
${JSON.stringify(intake, null, 2)}

Campaign Plan:
${JSON.stringify({ channel_plan: plan.channel_plan, kpis: plan.kpis }, null, 2)}`

  return runAgent("media_buyer", userPrompt, mediaPlanSchema, openai)
}

export type { MediaPlan }
