import type { Intake } from "@/lib/schemas/campaign"
import type { CampaignPlan, AdCreative } from "@/lib/schemas/campaign"
import { creativeOutputSchema, type CreativeOutput } from "@/lib/schemas/campaign"
import { runAgent, type ChatClients } from "./runner"

export async function runGraphicDesignerAgent(
  intake: Intake,
  plan: CampaignPlan,
  copy: AdCreative,
  clients: ChatClients,
  options?: { currentCreatives?: CreativeOutput; regenerateOnlyIndex?: number }
) {
  const reused = (intake as Record<string, unknown>).reusedAssets as { images?: string[] } | undefined
  if (reused?.images?.length) {
    return {
      success: true as const,
      data: { visual_concepts: [] },
    }
  }

  const assetGuidelines = (intake as Record<string, unknown>).assetGuidelines as string | undefined
  const guidelinesBlock =
    assetGuidelines?.trim() ?
      `\n\nClient guidelines for visual assets (follow these):\n${assetGuidelines.trim()}\n`
      : ""

  const reusedBlock = (intake as Record<string, unknown>).reusedAssets
    ? `\n\nReused assets (use as visual direction; align style and concepts with these; do not duplicate):\n${JSON.stringify((intake as Record<string, unknown>).reusedAssets)}\n`
    : ""

  const uploaded = (intake as Record<string, unknown>).uploadedAssets as Array<{
    name: string
    dataUrl: string
    context: string
    description?: string
    usage?: string
    category?: "uploaded" | "reference" | "generated" | "branding" | "logo"
    scope?: "campaign" | "account"
  }> | undefined
  const uploadedBlock =
    Array.isArray(uploaded) && uploaded.length > 0
      ? `\n\n--- UPLOADED REFERENCE ASSETS (you MUST use these) ---
The user uploaded the following file(s) in the campaign brief. You MUST acknowledge and apply them: use the description and usage instructions when creating visual_concepts. Do not ignore these assets.

${uploaded
  .map(
    (f) =>
      `- "${f.name}"${f.category ? ` [${f.category}]` : ""}:
  What it shows: ${f.description?.trim() || "No description provided."}
  How to use it: ${f.usage?.trim() || f.context?.trim() || "Use as visual reference."}`
  )
  .join("\n")}
--- END UPLOADED ASSETS ---\n`
      : ""

  const reviewerFeedback = (intake as Record<string, unknown>).additionalContext as string | undefined
  const feedbackBlock =
    reviewerFeedback?.trim()
      ? `\n\nReviewer feedback — you MUST apply these requested changes (update only the concepts mentioned):\n${reviewerFeedback.trim()}\n`
      : ""

  const currentConcepts = options?.currentCreatives?.visual_concepts
  const onlyIndex = options?.regenerateOnlyIndex
  const isScoped =
    reviewerFeedback?.trim() && currentConcepts && Array.isArray(currentConcepts) && typeof onlyIndex === "number" && onlyIndex >= 0
  const scopedBlock = isScoped
    ? `\n\nIMPORTANT: Current visual concepts (JSON below). You MUST update ONLY the concept at index ${onlyIndex} (0-based) according to the reviewer feedback above. Return the FULL list of visual concepts: keep every other concept exactly as in this JSON (same name, description, image_prompt, etc.), and replace only the concept at index ${onlyIndex} with your revised version.\nCurrent concepts:\n${JSON.stringify(currentConcepts, null, 2)}\n`
    : ""

  // Omit base64 from intake in prompt to stay under context limit (uploadedBlock already lists file names + metadata)
  const intakeForPrompt =
    Array.isArray(uploaded) && uploaded.length > 0
      ? {
          ...(intake as Record<string, unknown>),
          uploadedAssets: uploaded.map((f) => ({
            name: f.name,
            description: f.description,
            usage: f.usage,
            context: f.context,
            category: f.category,
            scope: f.scope,
          })),
        }
      : (intake as Record<string, unknown>)

  const userPrompt = isScoped
    ? `Scoped update: Revise ONLY the visual concept at index ${onlyIndex} (0-based) per the reviewer feedback below. Return the full list of visual_concepts unchanged except for that one.
--- REVIEWER REQUESTED CHANGES (apply these) ---
${reviewerFeedback?.trim() ?? ""}
--- END REVIEWER CHANGES ---
${scopedBlock}`
    : `Create visual concepts for this campaign. Focus on visual_concepts with detailed image_prompt for each.${scopedBlock ? `\n\n--- REVIEWER REQUESTED CHANGES (apply these) ---\n${reviewerFeedback?.trim() ?? ""}\n--- END REVIEWER CHANGES ---` : ""}
${guidelinesBlock}${reusedBlock}${uploadedBlock}${feedbackBlock}${scopedBlock}

Intake:
${JSON.stringify(intakeForPrompt, null, 2)}

Campaign Plan:
${JSON.stringify({ positioning: plan.positioning, channel_plan: plan.channel_plan }, null, 2)}

Ad Copy (for reference):
${JSON.stringify(copy, null, 2)}`

  const result = await runAgent("graphic_designer", userPrompt, creativeOutputSchema, clients)
  if (!result.success || !result.data.visual_concepts?.length) return result

  // Concept-only: pipeline stops here. No image generation or render in this path.
  // Agents return only concepts, prompts, and metadata; rendering is done on demand via POST /api/agents/render.
  const concepts = result.data.visual_concepts
  for (const concept of concepts) {
    const c = concept as Record<string, unknown>
    c.status = "draft"
    c.renderEligible = Boolean(
      (c.image_prompt as string)?.trim() || (c.description as string)?.trim()
    )
  }

  return result
}

export type { CreativeOutput }
