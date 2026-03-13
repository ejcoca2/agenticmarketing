import type { Intake } from "@/lib/schemas/campaign"
import type { CampaignPlan, AdCreative } from "@/lib/schemas/campaign"
import { seoCopySchema, type SeoCopy } from "@/lib/schemas/campaign"
import { runAgent, type ChatClients } from "./runner"

export async function runSeoSpecialistAgent(
  intake: Intake,
  plan: CampaignPlan,
  copy: AdCreative,
  clients: ChatClients
) {
  const { uploadedAssets: _uploads, ...intakeForPrompt } = intake as any
  const userPrompt = `Create SEO-optimized copy for this campaign.

Intake:
${JSON.stringify(intakeForPrompt, null, 2)}

Campaign Plan:
${JSON.stringify({ campaign_name: plan.campaign_name, positioning: plan.positioning }, null, 2)}

Ad Copy (for reference):
${JSON.stringify(copy, null, 2)}`
  const feedbackBlock =
    (intake.additionalContext?.trim().length ?? 0) > 0
      ? `\n\nReviewer feedback / proposed changes (apply these and return updated SEO copy JSON):\n${(intake.additionalContext ?? "").trim()}\n\n`
      : ""
  return runAgent("seo_specialist", `${userPrompt}${feedbackBlock}`, seoCopySchema, clients)
}

export type { SeoCopy }
