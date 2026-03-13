import type { Intake } from "@/lib/schemas/campaign"
import type { AdCreative, ReviewResult } from "@/lib/schemas/campaign"
import { reviewResultSchema } from "@/lib/schemas/campaign"
import { formatBrandSectionForPrompt } from "@/lib/brand-knowledge"
import { runAgent, type ChatClients } from "./runner"

export async function runBrandVoiceGuardianAgent(
  intake: Intake & { clientId?: string },
  copy: AdCreative,
  clients: ChatClients,
  options?: { priorReview?: ReviewResult }
) {
  const brandSection = await formatBrandSectionForPrompt(intake.clientId)
  const priorBlock =
    options?.priorReview != null
      ? `\n\nPrevious review output (revise using the feedback below):\n${JSON.stringify(options.priorReview, null, 2)}\n\n`
      : ""
  const feedbackBlock =
    intake.additionalContext?.trim()
      ? `\n\nReviewer feedback / proposed changes (apply these and return updated review JSON):\n${intake.additionalContext.trim()}\n\n`
      : ""

  const userPrompt = `Review the ad copy below against the brand intake. Flag compliance issues.
${brandSection}Brand Intake:
${JSON.stringify(intake.brand, null, 2)}
Tone: ${JSON.stringify(intake.tone)}
${priorBlock}${feedbackBlock}Ad Copy to Review:
${JSON.stringify(copy, null, 2)}`

  return runAgent("brand_voice_guardian", userPrompt, reviewResultSchema, clients)
}

export type { ReviewResult }
