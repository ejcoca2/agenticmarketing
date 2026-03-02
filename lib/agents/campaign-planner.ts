import OpenAI from "openai"
import type { Intake } from "@/lib/schemas/campaign"
import type { MarketingStrategy } from "@/lib/schemas/campaign"
import { campaignPlanSchema, type CampaignPlan } from "@/lib/schemas/campaign"
import { runAgent } from "./runner"

export async function runCampaignPlannerAgent(
  intake: Intake,
  strategy: MarketingStrategy,
  openai: OpenAI
) {
  const userPrompt = `Using the intake and marketing strategy below, produce a detailed campaign plan as JSON.

Intake:
${JSON.stringify(intake, null, 2)}

Marketing Strategy:
${JSON.stringify(strategy, null, 2)}`

  return runAgent("campaign_planner", userPrompt, campaignPlanSchema, openai)
}

export type { CampaignPlan }
