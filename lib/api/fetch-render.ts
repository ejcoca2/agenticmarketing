/**
 * Client helper: call POST /api/agents/render to generate an image or motion preview/video for a concept.
 * Used only for explicit user-triggered render (e.g. "Generate image" / "Generate preview" in the UI).
 * Not used by the pipeline — rendering is strictly on-demand.
 */

export type RenderType = "image" | "motion_preview" | "motion_video"

export interface ConceptPayload {
  name?: string
  description?: string
  image_prompt?: string
  video_prompt?: string
  image_url?: string
  /** Set to "approved" when requesting render (required by API). */
  status?: string
  /** Optional. When re-rendering, append these instructions to the prompt (e.g. user's proposed changes). */
  revisionInstructions?: string
}

/** Optional context for prompt-level cache lookup (same prompt returns cached URL when provided). */
export interface RenderCacheContext {
  orgId?: string
  clientId?: string
  brandProfileId?: string
}

export interface RenderResponse {
  url?: string
  error?: string
  /** When true, no image was generated (quota/permissions); concept should show prompt only. */
  promptOnly?: boolean
}

export async function fetchRenderConcept(
  type: RenderType,
  concept: ConceptPayload,
  cacheContext?: RenderCacheContext
): Promise<RenderResponse> {
  const body: Record<string, unknown> = { type, concept }
  if (cacheContext?.orgId) body.orgId = cacheContext.orgId
  if (cacheContext?.clientId) body.clientId = cacheContext.clientId
  if (cacheContext?.brandProfileId) body.brandProfileId = cacheContext.brandProfileId
  const res = await fetch("/api/agents/render", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  })
  const data = (await res.json()) as { url?: string; error?: string; promptOnly?: boolean }
  if (!res.ok) {
    throw new Error(data.error ?? "Render failed")
  }
  return data
}
