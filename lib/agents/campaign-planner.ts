import type { Intake } from "@/lib/schemas/campaign"
import type { MarketingStrategy } from "@/lib/schemas/campaign"
import { campaignPlanSchema, type CampaignPlan } from "@/lib/schemas/campaign"
import { runAgent, type ChatClients } from "./runner"

export async function runCampaignPlannerAgent(
  intake: Intake,
  strategy: MarketingStrategy,
  clients: ChatClients
) {
  // Avoid sending heavy uploadedAssets (base64) to the model.
  const { uploadedAssets: _uploads, ...intakeForPrompt } = intake as any
  const userPrompt = `Using the intake and marketing strategy below, produce a detailed campaign plan as JSON.

Intake:
${JSON.stringify(intakeForPrompt, null, 2)}

Marketing Strategy:
${JSON.stringify(strategy, null, 2)}`
  const feedbackBlock =
    (intake.additionalContext?.trim().length ?? 0) > 0
      ? `\n\nReviewer feedback / proposed changes (apply these and return updated plan JSON):\n${(intake.additionalContext ?? "").trim()}\n\n`
      : ""
  const fullPrompt = `${userPrompt}${feedbackBlock}`

  return runAgent("campaign_planner", fullPrompt, campaignPlanSchema, clients)
}

export type { CampaignPlan }
