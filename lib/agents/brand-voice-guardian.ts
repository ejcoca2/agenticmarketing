import OpenAI from "openai"
import type { Intake } from "@/lib/schemas/campaign"
import type { AdCreative } from "@/lib/schemas/campaign"
import { reviewResultSchema, type ReviewResult } from "@/lib/schemas/campaign"
import { formatBrandSectionForPrompt } from "@/lib/brand-knowledge"
import { runAgent } from "./runner"

export async function runBrandVoiceGuardianAgent(
  intake: Intake & { clientId?: string },
  copy: AdCreative,
  openai: OpenAI
) {
  const brandSection = await formatBrandSectionForPrompt(intake.clientId)
  const userPrompt = `Review the ad copy below against the brand intake. Flag compliance issues.
${brandSection}Brand Intake:
${JSON.stringify(intake.brand, null, 2)}
Tone: ${JSON.stringify(intake.tone)}

Ad Copy to Review:
${JSON.stringify(copy, null, 2)}`

  return runAgent("brand_voice_guardian", userPrompt, reviewResultSchema, openai)
}

export type { ReviewResult }
