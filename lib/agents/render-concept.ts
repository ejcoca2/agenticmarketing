/**
 * Explicit render step for concepts. Called only from the render API route when the user
 * triggers "Generate image" (or motion preview/video) in the UI. Not used during pipeline.
 * The main pipeline (POST /api/agents/run) never calls this module — concept-only there.
 */

import { generateImage, editImage } from "./image-generation"
import { generateVideo } from "./runway"
import { getAgentApiKey } from "./config"
import { getGraphicDesignerImageEngine } from "./image-generation"
import { getMotionDesignerImageEngine } from "./image-generation"

export type RenderType = "image" | "motion_preview" | "motion_video"

export interface ConceptPayload {
  name?: string
  description?: string
  image_prompt?: string
  video_prompt?: string
  image_url?: string
  /** Optional. When re-rendering with changes, append to the image prompt. */
  revisionInstructions?: string
  /** Optional still-image render mode. Defaults to generate when omitted. */
  renderMode?: "generate" | "edit"
  /** Optional asset ids used as source images for editing. */
  sourceAssetIds?: string[]
  /** Optional resolved source image URLs used for image-guided editing. */
  referenceImageUrls?: string[]
}

export interface RenderResult {
  url?: string
  error?: string
  /** When true, no image was generated; concept should still display with prompt only. */
  promptOnly?: boolean
}

/** Render a visual concept to an image (DALL·E). Uses concept's stored image_prompt / description / name. */
export async function renderVisualConcept(concept: ConceptPayload): Promise<RenderResult> {
  let prompt =
    concept.image_prompt?.trim() ||
    (concept.description as string)?.trim() ||
    (concept.name as string) ||
    "Marketing visual"
  if (concept.revisionInstructions?.trim()) {
    prompt = `${prompt}\n\nRevision instructions: ${concept.revisionInstructions.trim()}`
  }
  const mode: "generate" | "edit" = concept.renderMode === "edit" ? "edit" : "generate"

  // In edit mode, prefer explicit referenceImageUrls; fall back to the concept's own image_url.
  const referenceUrl =
    concept.referenceImageUrls && concept.referenceImageUrls.length > 0
      ? concept.referenceImageUrls[0]
      : concept.image_url

  const apiKey = getAgentApiKey("graphic_designer")
  const engine = getGraphicDesignerImageEngine()

  // Edit mode requires a usable source image; do not silently fall back to generate.
  if (mode === "edit") {
    if (!referenceUrl) {
      return {
        error:
          "Image edit requested but no usable source image URL was provided (referenceImageUrls/image_url missing).",
      }
    }
    const res = await editImage(referenceUrl, prompt, { apiKey })
    if (res.url) return { url: res.url }
    if (res.b64) return { url: `data:image/png;base64,${res.b64}` }
    if (res.promptOnly) return { promptOnly: true, error: res.error }
    return { error: res.error ?? "Image edit failed" }
  }

  const res = await generateImage(prompt, { apiKey, model: engine })
  if (res.url) return { url: res.url }
  if (res.b64) return { url: `data:image/png;base64,${res.b64}` }
  if (res.promptOnly) return { promptOnly: true, error: res.error }
  return { error: res.error ?? "Image generation failed" }
}

/** Render a motion concept to a preview image (DALL·E / GPT image). Used as thumbnail and as input to Runway for video. */
export async function renderMotionConceptPreview(concept: ConceptPayload): Promise<RenderResult> {
  let prompt =
    (concept.video_prompt as string)?.trim() ||
    (concept.description as string)?.trim() ||
    (concept.name as string) ||
    "Motion concept"
  if (concept.revisionInstructions?.trim()) {
    prompt = `${prompt}\n\nRevision instructions: ${concept.revisionInstructions.trim()}`
  }
  const apiKey = getAgentApiKey("motion_designer")
  const engine = getMotionDesignerImageEngine()
  const res = await generateImage(prompt, { apiKey, model: engine })
  if (res.url) return { url: res.url }
  if (res.b64) return { url: `data:image/png;base64,${res.b64}` }
  if (res.promptOnly) return { promptOnly: true, error: res.error }
  return { error: res.error ?? "Preview image generation failed" }
}

/** Render a motion concept to video via Runway only (image-to-video). Requires concept to have image_url (preview) and video_prompt. Does not use DALL·E. */
export async function renderMotionConceptVideo(concept: ConceptPayload): Promise<RenderResult> {
  const promptText = ((concept.video_prompt ?? concept.description) as string)?.slice(0, 1000) ?? ""
  const promptImage = concept.image_url
  if (!promptImage) {
    return { error: "Generate preview image first before generating video." }
  }
  const apiKey =
    process.env.RUNWAY_API_KEY?.trim() || process.env.RUNWAYML_API_SECRET?.trim()
  if (!apiKey) {
    return { error: "Runway API key required for motion video. Set RUNWAY_API_KEY or RUNWAYML_API_SECRET." }
  }
  const res = await generateVideo(promptText, promptImage, { apiKey })
  if (res.url) return { url: res.url }
  return { error: res.error ?? "Video generation failed" }
}
