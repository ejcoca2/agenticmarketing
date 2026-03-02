import OpenAI from "openai"
import type { Intake } from "@/lib/schemas/campaign"
import type { CampaignPlan, AdCreative } from "@/lib/schemas/campaign"
import { seoCopySchema, type SeoCopy } from "@/lib/schemas/campaign"
import { runAgent } from "./runner"

export async function runSeoSpecialistAgent(
  intake: Intake,
  plan: CampaignPlan,
  copy: AdCreative,
  openai: OpenAI
) {
  const userPrompt = `Create SEO-optimized copy for this campaign.

Intake:
${JSON.stringify(intake, null, 2)}

Campaign Plan:
${JSON.stringify({ campaign_name: plan.campaign_name, positioning: plan.positioning }, null, 2)}

Ad Copy (for reference):
${JSON.stringify(copy, null, 2)}`

  return runAgent("seo_specialist", userPrompt, seoCopySchema, openai)
}

export type { SeoCopy }
