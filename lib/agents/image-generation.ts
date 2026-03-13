import OpenAI from "openai"

export interface GenerateImageOptions {
  /** API key (e.g. from getAgentApiKey). Uses OPENAI_API_KEY if not set. */
  apiKey?: string
  /** Model: dall-e-3 (default) or dall-e-2. Fallback chain may use GPT image models. */
  model?: "dall-e-3" | "dall-e-2" | "gpt-image-1" | "gpt-image-1.5" | "gpt-image-1-mini" | string
  /** Size for dall-e-3: 1024x1024, 1792x1024, 1024x1792. For dall-e-2: 256x256, 512x512, 1024x1024. For GPT image: 1024x1024, 1536x1024, 1024x1536 */
  size?: "1024x1024" | "1792x1024" | "1024x1792" | "256x256" | "512x512" | "1536x1024" | "1024x1536"
  /** Response format: url (default) or b64_json. Omitted for GPT image models. */
  responseFormat?: "url" | "b64_json"
  quality?: "standard" | "hd"
}

/** GPT image models used as fallback when DALL·E 3 fails (quota/permission). chatgpt-image-latest omitted — many projects lack access. */
const GPT_IMAGE_FALLBACK_MODELS = [
  "gpt-image-1.5",
  "gpt-image-1",
  "gpt-image-1-mini",
] as const

function isDalleModel(model: string): boolean {
  return model === "dall-e-3" || model === "dall-e-2"
}

function isGptImageModel(model: string): boolean {
  return /^gpt-image-1(-mini|-5)?$/i.test(model) || /^chatgpt-image-/i.test(model)
}

/** True when the error suggests trying another model (quota, rate limit, 403). */
function shouldTryFallback(result: { error?: string; zeroQuota?: boolean }): boolean {
  if (!result.error) return false
  const msg = result.error.toLowerCase()
  if (result.zeroQuota) return true
  if (/rate\s*limit|429|limit:\s*0/i.test(msg)) return true
  if (/403|401|permission|not\s*allowed|does\s*not\s*have\s*access|insufficient\s*quota/i.test(msg)) return true
  return false
}

export type GenerateImageResult = {
  url?: string
  b64?: string
  error?: string
  zeroQuota?: boolean
  /** When true, no image was generated (quota/permissions); caller should show prompt only. */
  promptOnly?: boolean
}

/**
 * Perform a true image-guided edit/variation using the Images edit endpoint.
 * Uses GPT Image models or DALL·E 2, depending on the provided model.
 */
export async function editImage(
  image: string,
  prompt: string,
  options: GenerateImageOptions = {}
): Promise<GenerateImageResult> {
  const key = options.apiKey?.trim() || process.env.OPENAI_API_KEY?.trim()
  if (!key) return { error: "No API key for image editing" }
  const effectiveKey = isPlaceholderKey(options.apiKey?.trim())
    ? (process.env.OPENAI_API_KEY?.trim() || key)
    : key
  if (!effectiveKey || isPlaceholderKey(effectiveKey)) {
    return { error: "No API key for image editing" }
  }

  const client = new OpenAI({ apiKey: effectiveKey })
  // Default to a GPT Image model recommended for edits; callers can override with dall-e-2.
  const model = options.model ?? "gpt-image-1.5"

  try {
    const size = options.size ?? "1024x1024"
    // The edit endpoint expects an Uploadable (File/Response/stream). Fetch the source URL
    // so we can pass a Response object that the SDK will upload as the image.
    const uploadable = await fetch(image)
    if (!uploadable.ok) {
      const statusText = uploadable.statusText || "Failed to fetch source image"
      const message = `Image edit failed: source image fetch returned ${uploadable.status} ${statusText}.`
      // eslint-disable-next-line no-console
      console.error("[image-generation:editImage]", message)
      return { error: message }
    }
    const contentType = uploadable.headers.get("content-type") || ""
    if (!contentType.toLowerCase().startsWith("image/")) {
      const message = `Image edit failed: source URL did not return an image content-type (got "${contentType || "unknown"}").`
      // eslint-disable-next-line no-console
      console.error("[image-generation:editImage]", message)
      return { error: message }
    }
    const res = await client.images.edit({
      model,
      image: uploadable as any,
      prompt: prompt.slice(0, 4000),
      size,
    } as any)
    const data = (res as { data?: Array<{ url?: string; b64_json?: string }> }).data?.[0]
    if (!data) {
      const message = "Image edit failed: no image in edit response"
      // eslint-disable-next-line no-console
      console.error("[image-generation:editImage]", message)
      return { error: message }
    }
    if ("url" in data && data.url) return { url: data.url }
    if ("b64_json" in data && data.b64_json) return { b64: data.b64_json }
    {
      const message = "Image edit failed: unknown edit response format"
      // eslint-disable-next-line no-console
      console.error("[image-generation:editImage]", message, data)
      return { error: message }
    }
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err)
    // eslint-disable-next-line no-console
    console.error("[image-generation:editImage] OpenAI edit request failed", message)
    return { error: message }
  }
}

/** Single attempt with one model. Used internally. GPT image models: no response_format, quality high/medium. */
async function generateImageOnce(
  client: OpenAI,
  prompt: string,
  options: GenerateImageOptions
): Promise<GenerateImageResult> {
  const model = options.model ?? "dall-e-3"
  const size = options.size ?? (model === "dall-e-3" ? "1024x1024" : "512x512")
  const quality = options.quality ?? "standard"

  try {
    const params: Parameters<typeof client.images.generate>[0] = {
      model,
      prompt: prompt.slice(0, 4000),
      n: 1,
      size: size as "1024x1024",
    }
    if (isDalleModel(model)) {
      (params as unknown as Record<string, unknown>).response_format = options.responseFormat ?? "url"
    }
    if (model === "dall-e-3") {
      (params as unknown as Record<string, unknown>).quality = quality
    }
    if (isGptImageModel(model)) {
      (params as unknown as Record<string, unknown>).quality = quality === "hd" ? "high" : "medium"
    }
    const res = await client.images.generate(params)
    const data = (res as { data?: Array<{ url?: string; b64_json?: string }> }).data?.[0]
    if (!data) return { error: "No image in response" }
    if ("url" in data && data.url) return { url: data.url }
    if ("b64_json" in data && data.b64_json) return { b64: data.b64_json }
    return { error: "Unknown response format" }
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err)
    const noQuota = /Limit:\s*0\s*\/\s*1\s*min|Limit:\s*0\/1min/i.test(message)
    if (noQuota) {
      return {
        error: "Your OpenAI account has no Images API quota (0 images/min). Add payment or request access: https://platform.openai.com/docs/guides/rate-limits",
        zeroQuota: true,
      }
    }
    if (message.includes("429") || /rate\s*limit/i.test(message)) {
      return {
        error: "Rate limit exceeded this minute. Waiting between images; try again or increase DALL_E_DELAY_MS in .env.local.",
      }
    }
    return { error: message }
  }
}

/**
 * Generate a single image from a text prompt using OpenAI Images API.
 * Tries primary model (dall-e-3 or configured engine) first; on quota/permission/403 failure,
 * tries GPT image fallbacks (gpt-image-1.5, gpt-image-1, gpt-image-1-mini) in order.
 * Returns the image URL (or base64), or promptOnly + error when no model succeeded.
 */
export async function generateImage(
  prompt: string,
  options: GenerateImageOptions = {}
): Promise<GenerateImageResult> {
  const key = options.apiKey?.trim() || process.env.OPENAI_API_KEY?.trim()
  if (!key) return { error: "No API key for image generation" }
  const effectiveKey = isPlaceholderKey(options.apiKey?.trim()) ? (process.env.OPENAI_API_KEY?.trim() || key) : key
  if (!effectiveKey || isPlaceholderKey(effectiveKey)) return { error: "No API key for image generation" }

  const client = new OpenAI({ apiKey: effectiveKey })
  const primaryModel = options.model ?? "dall-e-3"

  let result = await generateImageOnce(client, prompt, { ...options, model: primaryModel })
  if (result.url || result.b64) return result

  if (shouldTryFallback(result) && isDalleModel(primaryModel)) {
    for (const fallbackModel of GPT_IMAGE_FALLBACK_MODELS) {
      result = await generateImageOnce(client, prompt, {
        ...options,
        model: fallbackModel,
        size: "1024x1024",
      })
      if (result.url || result.b64) return result
      if (!shouldTryFallback(result)) break
    }
  }

  const finalError =
    result.error &&
    /403|does\s*not\s*have\s*access|permission/i.test(result.error)
      ? "Image generation failed. Your OpenAI project may not have access to image models (DALL·E or GPT image). Enable Images API and check billing in the OpenAI dashboard."
      : result.error
  return { promptOnly: true, error: finalError }
}

/** Check if image generation is enabled for the graphic designer (env flag or default when OpenAI key is set). */
export function isGraphicDesignerImageGenerationEnabled(): boolean {
  const v = (process.env.AGENT_GRAPHIC_DESIGNER_GENERATE_IMAGES ?? "").trim().toLowerCase()
  const global = (process.env.ENABLE_IMAGE_GENERATION ?? "").trim().toLowerCase()
  if (v === "true" || v === "1" || v === "yes" || global === "true" || global === "1" || global === "yes") return true
  if (v === "false" || v === "0" || global === "false" || global === "0") return false
  const key = process.env.OPENAI_API_KEY?.trim()
  return Boolean(key && !isPlaceholderKey(key))
}

/** Check if image generation is enabled for the motion designer (preview thumbnails). */
export function isMotionDesignerImageGenerationEnabled(): boolean {
  const v = (process.env.AGENT_MOTION_DESIGNER_GENERATE_IMAGES ?? "").trim().toLowerCase()
  const global = (process.env.ENABLE_IMAGE_GENERATION ?? "").trim().toLowerCase()
  if (v === "true" || v === "1" || v === "yes" || global === "true" || global === "1" || global === "yes") return true
  if (v === "false" || v === "0" || global === "false" || global === "0") return false
  const key = process.env.OPENAI_API_KEY?.trim()
  return Boolean(key && !isPlaceholderKey(key))
}

/** Keys that look like placeholders; treat as "not set" so we fall back to OPENAI_API_KEY. */
function isPlaceholderKey(key: string | undefined): boolean {
  if (!key?.trim()) return true
  const k = key.trim()
  return k === "sk-..." || (k.startsWith("sk-") && k.length < 30)
}

/** Image engine for graphic designer: dall-e-3 (default) or dall-e-2. Env: AGENT_GRAPHIC_DESIGNER_IMAGE_ENGINE */
export function getGraphicDesignerImageEngine(): "dall-e-3" | "dall-e-2" {
  const v = (process.env.AGENT_GRAPHIC_DESIGNER_IMAGE_ENGINE ?? "dall-e-3").trim().toLowerCase()
  return v === "dall-e-2" ? "dall-e-2" : "dall-e-3"
}

/** Image engine for motion designer preview images. Env: AGENT_MOTION_DESIGNER_IMAGE_ENGINE */
export function getMotionDesignerImageEngine(): "dall-e-3" | "dall-e-2" {
  const v = (process.env.AGENT_MOTION_DESIGNER_IMAGE_ENGINE ?? "dall-e-3").trim().toLowerCase()
  return v === "dall-e-2" ? "dall-e-2" : "dall-e-3"
}

/** Delay in ms between DALL·E image requests to avoid rate limits. Env: DALL_E_DELAY_MS (default 2000). Use 65000 for 1 image/min. */
export function getImageGenerationDelayMs(): number {
  const v = parseInt(process.env.DALL_E_DELAY_MS ?? "2000", 10)
  return Number.isFinite(v) && v >= 0 ? v : 2000
}
