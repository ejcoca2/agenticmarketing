import OpenAI from "openai"
import type { Intake } from "@/lib/schemas/campaign"
import type { CampaignPlan } from "@/lib/schemas/campaign"
import { adCreativeSchema, type AdCreative } from "@/lib/schemas/campaign"
import { formatBrandSectionForPrompt } from "@/lib/brand-knowledge"
import { runAgent } from "./runner"

export async function runCopyWriterAgent(
  intake: Intake & { clientId?: string },
  plan: CampaignPlan,
  openai: OpenAI
) {
  const brandSection = await formatBrandSectionForPrompt(intake.clientId)
  const strategySummary = JSON.stringify({
    core_promise: plan.positioning?.core_promise,
    proof_points: plan.positioning?.proof_points,
    offers: plan.offers_and_ctas,
  })

  const { clientId: _clientId, ...intakeForPrompt } = intake
  const userPrompt = `Write channel-specific ad copy variants.
${brandSection}Intake:
${JSON.stringify(intakeForPrompt, null, 2)}

Strategy Summary:
${strategySummary}`

  return runAgent("copy_writer", userPrompt, adCreativeSchema, openai)
}

export type { AdCreative }
