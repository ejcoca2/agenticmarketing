import type { Intake } from "@/lib/schemas/campaign"
import type { CampaignPlan } from "@/lib/schemas/campaign"
import { adCreativeSchema, type AdCreative } from "@/lib/schemas/campaign"
import { formatBrandSectionForPrompt } from "@/lib/brand-knowledge"
import { runAgent, type ChatClients } from "./runner"

export async function runCopyWriterAgent(
  intake: Intake & { clientId?: string },
  plan: CampaignPlan,
  clients: ChatClients
) {
  const brandSection = await formatBrandSectionForPrompt(intake.clientId)
  const strategySummary = JSON.stringify({
    core_promise: plan.positioning?.core_promise,
    proof_points: plan.positioning?.proof_points,
    offers: plan.offers_and_ctas,
  })

  const reused = (intake as Record<string, unknown>).reusedAssets as { copy?: string[] } | undefined
  const reusedCopyBlock =
    reused?.copy?.length
      ? `\n\nReused copy (asset IDs selected for reuse). Adapt and extend this copy for the campaign; do not rewrite from scratch. Match tone and extend with new variants where needed:\n${JSON.stringify({ reusedCopyAssetIds: reused.copy })}\n`
      : ""

  const channels = Array.isArray(intake.channels) ? intake.channels : []
  const channelSummary = channels.length
    ? `\n\nSelected platforms/channels for this campaign (from intake.channels):\n- ${channels.join(
        "\n- "
      )}\n`
    : ""
  const channelMapping = `\nReturn a JSON object matching this schema shape:
- "meta_ads": Meta (Facebook/Instagram) paid social ads. Use only when Meta is selected.
- "x_ads": X (Twitter) native ads — concise, thread-friendly, hashtag-ready. Use only when X (Twitter) is selected.
- "google_search_ads": Google Search text ads.
- "linkedin_ads": LinkedIn ads.
- "email": Email marketing messages.\n
Map selected channels to keys as follows:
- "Meta" → "meta_ads"
- "X (Twitter)" → "x_ads"
- "Google Ads" → "google_search_ads"
- "LinkedIn" → "linkedin_ads"
- "Email Marketing" → "email"
- "TikTok" → "meta_ads"\n
Only include keys for the selected channels. Do not include meta_ads when only X (Twitter) is selected; use x_ads for X.\n`

  // Avoid sending heavy uploadedAssets (base64) to the model; copy is brief-only.
  const { clientId: _clientId, uploadedAssets: _uploadedAssets, ...intakeForPrompt } = intake as Record<string, unknown>
  const userPrompt = `Write channel-specific ad copy variants.
${brandSection}${reusedCopyBlock}${channelSummary}${channelMapping}Intake:
${JSON.stringify(intakeForPrompt, null, 2)}

Strategy Summary:
${strategySummary}`
  const feedbackBlock =
    (intake.additionalContext?.trim().length ?? 0) > 0
      ? `\n\nReviewer feedback / proposed changes (apply these and return updated copy JSON):\n${(intake.additionalContext ?? "").trim()}\n\n`
      : ""
  const fullPrompt = `${userPrompt}${feedbackBlock}`

  const result = await runAgent("copy_writer", fullPrompt, adCreativeSchema, clients)
  if (!result.success) return result

  const data = result.data as AdCreative

  // Post-filter: keep only keys that correspond to selected channels (and their mappings).
  if (channels.length > 0) {
    const allowedKeys = new Set<keyof AdCreative>()
    for (const ch of channels) {
      switch (ch) {
        case "Meta":
        case "TikTok":
        case "General":
          allowedKeys.add("meta_ads")
          break
        case "X (Twitter)":
          allowedKeys.add("x_ads")
          break
        case "Google Ads":
          allowedKeys.add("google_search_ads")
          break
        case "LinkedIn":
          allowedKeys.add("linkedin_ads")
          break
        case "Email Marketing":
          allowedKeys.add("email")
          break
        default:
          break
      }
    }

    const filtered: AdCreative = {}
    if (allowedKeys.has("meta_ads") && data.meta_ads?.length) {
      filtered.meta_ads = data.meta_ads
    }
    if (allowedKeys.has("x_ads") && data.x_ads?.length) {
      filtered.x_ads = data.x_ads
    }
    if (allowedKeys.has("google_search_ads") && data.google_search_ads?.length) {
      filtered.google_search_ads = data.google_search_ads
    }
    if (allowedKeys.has("linkedin_ads") && data.linkedin_ads?.length) {
      filtered.linkedin_ads = data.linkedin_ads
    }
    if (allowedKeys.has("email") && data.email?.length) {
      filtered.email = data.email
    }

    return { ...result, data: filtered }
  }

  return result
}

export type { AdCreative }
