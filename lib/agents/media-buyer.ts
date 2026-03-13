import type { Intake } from "@/lib/schemas/campaign"
import type { CampaignPlan } from "@/lib/schemas/campaign"
import { mediaPlanSchema, type MediaPlan } from "@/lib/schemas/campaign"
import { runAgent, type ChatClients } from "./runner"

export async function runMediaBuyerAgent(
  intake: Intake,
  plan: CampaignPlan,
  clients: ChatClients
) {
  const { uploadedAssets: _uploads, ...intakeForPrompt } = intake as any
  const userPrompt = `Create a media plan for this campaign.

Intake:
${JSON.stringify(intakeForPrompt, null, 2)}

Campaign Plan:
${JSON.stringify({ channel_plan: plan.channel_plan, kpis: plan.kpis }, null, 2)}`
  const feedbackBlock =
    (intake.additionalContext?.trim().length ?? 0) > 0
      ? `\n\nReviewer feedback / proposed changes (apply these and return updated media plan JSON):\n${(intake.additionalContext ?? "").trim()}\n\n`
      : ""
  return runAgent("media_buyer", `${userPrompt}${feedbackBlock}`, mediaPlanSchema, clients)
}

export type { MediaPlan }
