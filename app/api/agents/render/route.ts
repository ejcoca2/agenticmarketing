import { NextResponse } from "next/server"
import { parseJsonBody } from "@/lib/api/route-helpers"
import {
  renderVisualConcept,
  renderMotionConceptPreview,
  renderMotionConceptVideo,
  type RenderType,
  type ConceptPayload,
} from "@/lib/agents/render-concept"
import { promptHash } from "@/lib/utils/prompt-hash"
import { getAssetByPromptHash, createImageCacheAsset } from "@/lib/db/queries"
import { getGraphicDesignerImageEngine, getMotionDesignerImageEngine } from "@/lib/agents/image-generation"
import { dbAvailable, prisma } from "@/lib/db"

export const runtime = "nodejs"

/** On-demand render endpoint: only called when the user explicitly triggers image or motion preview/video render for an approved concept. Pipeline (POST /api/agents/run) never calls this. */

/** Resolve orgId from clientId when not provided (for cache lookup/store). */
async function resolveOrgId(orgId: string | undefined, clientId: string | undefined): Promise<string | undefined> {
  if (orgId) return orgId
  if (!clientId || !dbAvailable || !prisma) return undefined
  const client = await prisma.client.findUnique({
    where: { id: clientId },
    select: { orgId: true },
  })
  return client?.orgId ?? undefined
}

export async function POST(req: Request) {
  const parsed = await parseJsonBody(req)
  if (!parsed.ok) return parsed.response

  const body = parsed.body as Record<string, unknown>
  const type = body.type as RenderType | undefined
  const concept = body.concept as (ConceptPayload & { status?: string }) | undefined
  const orgId = body.orgId as string | undefined
  const clientId = body.clientId as string | undefined
  const brandProfileId = body.brandProfileId as string | undefined
  const campaignId = body.campaignId as string | undefined
  const conceptId = body.conceptId as string | undefined
  const platform = body.platform as string | undefined
  const platforms = body.platforms as string[] | undefined

  if (!type || !concept || typeof concept !== "object") {
    return NextResponse.json(
      { error: "Body must include type (image | motion_preview | motion_video) and concept object." },
      { status: 400 }
    )
  }

  if (concept.status !== undefined && concept.status !== "approved") {
    return NextResponse.json(
      { error: "Concept must be approved before rendering." },
      { status: 400 }
    )
  }

  if (type !== "image" && type !== "motion_preview" && type !== "motion_video") {
    return NextResponse.json(
      { error: "type must be image, motion_preview, or motion_video." },
      { status: 400 }
    )
  }

  try {
    let resolvedOrgId: string | undefined
    try {
      resolvedOrgId = await resolveOrgId(orgId, clientId)
    } catch {
      resolvedOrgId = undefined
    }
    const isImageRender = type === "image" || type === "motion_preview"

    if (isImageRender && resolvedOrgId) {
      try {
        const prompt =
          type === "image"
            ? (concept.image_prompt?.trim() || (concept.description as string)?.trim() || (concept.name as string) || "Marketing visual")
            : ((concept.video_prompt as string)?.trim() || (concept.description as string)?.trim() || (concept.name as string) || "Motion concept")
        const model = type === "image" ? getGraphicDesignerImageEngine() : getMotionDesignerImageEngine()
        const size = model === "dall-e-3" ? "1024x1024" : "512x512"
        const quality = "standard"
        const hash = promptHash({ model, prompt, size, quality, brandProfileId })

        const cached = await getAssetByPromptHash(resolvedOrgId, hash)
        if (cached?.thumbnailUrl) {
          return NextResponse.json({ url: cached.thumbnailUrl })
        }
      } catch {
        // Cache lookup failed (e.g. Asset table missing columns / migration not run). Proceed to generate.
      }
    }

    let result: { url?: string; error?: string; promptOnly?: boolean }
    if (type === "image") {
      result = await renderVisualConcept(concept)
    } else if (type === "motion_preview") {
      result = await renderMotionConceptPreview(concept)
    } else {
      result = await renderMotionConceptVideo(concept)
    }

    if (result.error && !result.promptOnly) {
      return NextResponse.json({ error: result.error }, { status: 502 })
    }

    if (result.promptOnly) {
      return NextResponse.json({ promptOnly: true, error: result.error })
    }

    if (result.url && isImageRender && resolvedOrgId) {
      try {
        const prompt =
          type === "image"
            ? (concept.image_prompt?.trim() || (concept.description as string)?.trim() || (concept.name as string) || "Marketing visual")
            : ((concept.video_prompt as string)?.trim() || (concept.description as string)?.trim() || (concept.name as string) || "Motion concept")
        const model = type === "image" ? getGraphicDesignerImageEngine() : getMotionDesignerImageEngine()
        const size = model === "dall-e-3" ? "1024x1024" : "512x512"
        const quality = "standard"
        const hash = promptHash({ model, prompt, size, quality, brandProfileId })
        const name = (concept.name as string)?.trim() || (type === "image" ? "Visual concept" : "Motion preview")
        const platformList = platforms ?? (platform ? [platform] : [])
        await createImageCacheAsset({
          orgId: resolvedOrgId,
          clientId: clientId ?? null,
          promptHash: hash,
          thumbnailUrl: result.url,
          name,
          size: "1024x1024",
          campaignId: campaignId ?? null,
          conceptId: conceptId ?? null,
          imageUrl: result.url,
          platform: platformList.length > 0 ? platformList : undefined,
          brandProfileId: brandProfileId ?? null,
        })
      } catch {
        // Cache store failed (e.g. Asset table schema mismatch). Still return the generated image URL.
      }
    }

    return NextResponse.json({ url: result.url })
  } catch (err) {
    const message = err instanceof Error ? err.message : "Render failed"
    return NextResponse.json({ error: message }, { status: 502 })
  }
}
