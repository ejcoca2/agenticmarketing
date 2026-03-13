import { createHash } from "crypto"

export interface PromptHashInput {
  model: string
  prompt: string
  size?: string
  quality?: string
  brandProfileId?: string
}

/**
 * Stable hash for image generation cache key.
 * Same model + prompt + size + quality + brandProfileId => same hash => cache hit.
 */
export function promptHash(params: PromptHashInput): string {
  const normalized = {
    model: String(params.model ?? "").trim(),
    prompt: String(params.prompt ?? "").trim(),
    size: String(params.size ?? "").trim() || "1024x1024",
    quality: String(params.quality ?? "").trim() || "standard",
    brandProfileId: String(params.brandProfileId ?? "").trim(),
  }
  const payload = JSON.stringify(normalized)
  return createHash("sha256").update(payload).digest("hex")
}
