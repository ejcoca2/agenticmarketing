import type { Intake } from "@/lib/schemas/campaign"
import type { CampaignPlan } from "@/lib/schemas/campaign"
import { z } from "zod"
import { runAgent, type ChatClients } from "./runner"

const motionOutputSchema = z.object({
  motion_concepts: z.array(z.object({
    name: z.string(),
    description: z.string(),
    video_prompt: z.string().optional(),
    duration_suggestion: z.string().optional(),
    format: z.string().optional(),
    image_url: z.string().optional(),
    image_error: z.string().optional(),
    video_url: z.string().optional(),
    status: z.enum(["draft", "approved", "rejected", "rendered"]).optional(),
    renderEligible: z.boolean().optional(),
    renderedAssets: z.array(z.unknown()).optional(),
  })).optional(),
  animation_ideas: z.array(z.string()).optional(),
})

export async function runMotionDesignerAgent(
  intake: Intake,
  plan: CampaignPlan,
  clients: ChatClients,
  options?: { currentCreatives?: { motion_concepts?: unknown[] }; regenerateOnlyIndex?: number }
) {
  const reused = (intake as Record<string, unknown>).reusedAssets as { motion?: string[] } | undefined
  if (reused?.motion?.length) {
    return {
      success: true as const,
      data: { motion_concepts: [], animation_ideas: [] },
    }
  }

  const motionGuidelines = (intake as Record<string, unknown>).motionGuidelines as string | undefined
  const guidelinesBlock =
    motionGuidelines?.trim() ?
      `\n\nClient guidelines for motion/video (follow these):\n${motionGuidelines.trim()}\n`
      : ""

  const reusedBlock = (intake as Record<string, unknown>).reusedAssets
    ? `\n\nReused motion/audio/assets (use as source context; align style and concepts with these; do not duplicate):\n${JSON.stringify((intake as Record<string, unknown>).reusedAssets)}\n`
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
      ? `\n\nUploaded files (use these as reference for style, mood, and motion direction; the user provided these for the campaign):\n${uploaded
          .map(
            (f) =>
              `- "${f.name}"${f.category ? ` [${f.category}]` : ""}:\n    Image: ${
                f.description?.trim() || "No description provided."
              }\n    Usage: ${f.usage?.trim() || f.context?.trim() || "Use as reference for motion/visual style."}`
          )
          .join("\n")}\n`
      : ""

  const reviewerFeedback = (intake as Record<string, unknown>).additionalContext as string | undefined
  const feedbackBlock =
    reviewerFeedback?.trim()
      ? `\n\nReviewer feedback — you MUST apply these requested changes (update only the concepts mentioned):\n${reviewerFeedback.trim()}\n`
      : ""

  const currentConcepts = options?.currentCreatives?.motion_concepts
  const onlyIndex = options?.regenerateOnlyIndex
  const isScoped =
    reviewerFeedback?.trim() && currentConcepts && Array.isArray(currentConcepts) && typeof onlyIndex === "number" && onlyIndex >= 0
  const scopedBlock = isScoped
    ? `\n\nIMPORTANT: Current motion concepts (JSON below). You MUST update ONLY the concept at index ${onlyIndex} (0-based) according to the reviewer feedback above. Return the FULL list of motion concepts: keep every other concept exactly as in this JSON, and replace only the concept at index ${onlyIndex} with your revised version.\nCurrent concepts:\n${JSON.stringify(currentConcepts, null, 2)}\n`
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
    ? `Scoped update: Revise ONLY the motion concept at index ${onlyIndex} (0-based) per the reviewer feedback below. Return the full list of motion_concepts unchanged except for that one.
--- REVIEWER REQUESTED CHANGES (apply these) ---
${reviewerFeedback?.trim() ?? ""}
--- END REVIEWER CHANGES ---
${scopedBlock}`
    : `Create motion and video concepts for this campaign.${scopedBlock ? `\n\n--- REVIEWER REQUESTED CHANGES (apply these) ---\n${reviewerFeedback?.trim() ?? ""}\n--- END REVIEWER CHANGES ---` : ""}
${guidelinesBlock}${reusedBlock}${uploadedBlock}${feedbackBlock}${scopedBlock}

Intake:
${JSON.stringify(intakeForPrompt, null, 2)}

Campaign Plan:
${JSON.stringify({ campaign_name: plan.campaign_name, channel_plan: plan.channel_plan }, null, 2)}`

  const result = await runAgent("motion_designer", userPrompt, motionOutputSchema, clients)
  if (!result.success || !result.data.motion_concepts?.length) return result

  // Concept-only: pipeline stops here. No preview image or video generation in this path.
  // Agents return only concepts, prompts, and metadata; rendering is on demand via POST /api/agents/render.
  const concepts = result.data.motion_concepts
  for (const concept of concepts) {
    const c = concept as Record<string, unknown>
    c.status = "draft"
    c.renderEligible = Boolean((c.video_prompt as string)?.trim() || (c.description as string)?.trim())
  }

  return result
}
