import type { BrandProfile, BrandProfileSection } from "./schema"
import { getBrandProfile } from "./storage"

const DEFAULT_SECTIONS: BrandProfileSection[] = [
  "tone",
  "voiceAttributes",
  "doNotUse",
  "mustUse",
  "complianceRules",
]

function pick<T extends object, K extends keyof T>(obj: T, keys: K[]): Pick<T, K> {
  const result = {} as Pick<T, K>
  for (const k of keys) {
    if (k in obj && obj[k] !== undefined) result[k] = obj[k]
  }
  return result
}

function formatBrandForPrompt(profile: Partial<BrandProfile>, maxChars: number): string {
  const parts: string[] = []

  if (profile.name) parts.push(`Brand: ${profile.name}`)
  if (profile.tagline) parts.push(`Tagline: ${profile.tagline}`)
  if (profile.tone?.length) parts.push(`Tone: ${profile.tone.join(", ")}`)
  if (profile.voiceAttributes?.length) parts.push(`Voice: ${profile.voiceAttributes.join(", ")}`)
  if (profile.doNotUse?.length) parts.push(`Never use: ${profile.doNotUse.join(", ")}`)
  if (profile.mustUse?.length) parts.push(`Must use: ${profile.mustUse.join(", ")}`)
  if (profile.positioning?.corePromise) parts.push(`Core promise: ${profile.positioning.corePromise}`)
  if (profile.positioning?.proofPoints?.length) {
    parts.push(`Proof points: ${profile.positioning.proofPoints!.join(", ")}`)
  }
  if (profile.complianceRules?.length) {
    parts.push(
      "Compliance rules:\n" +
        profile.complianceRules.map((r) => `- ${r.rule} (${r.severity})`).join("\n")
    )
  }
  if (profile.personas?.length) {
    parts.push(
      "Personas:\n" +
        profile.personas.map((p) => `- ${p.name}: ${p.description}`).join("\n")
    )
  }
  if (profile.colors?.length) parts.push(`Colors: ${profile.colors.join(", ")}`)
  if (profile.fonts?.length) parts.push(`Fonts: ${profile.fonts.join(", ")}`)
  if (profile.logoDescription) parts.push(`Logo: ${profile.logoDescription}`)

  let out = parts.filter(Boolean).join("\n\n")
  if (out.length > maxChars) out = out.slice(0, maxChars - 20) + "\n\n[truncated]"
  return out
}

export interface GetBrandContextOptions {
  sections?: BrandProfileSection[]
  maxChars?: number
}

/**
 * Fetches brand profile for a client and returns formatted context for agent prompts.
 * Returns empty string if no profile or DB unavailable.
 */
export async function getBrandContext(
  clientId: string,
  options?: GetBrandContextOptions
): Promise<string> {
  const profile = await getBrandProfile(clientId)
  if (!profile) return ""

  const sections = options?.sections ?? DEFAULT_SECTIONS
  const filtered = pick(profile, sections)
  return formatBrandForPrompt(filtered, options?.maxChars ?? 2000)
}

/**
 * Returns the "Brand Knowledge Base" section for agent prompts when clientId has a profile.
 * Returns empty string if no clientId or no profile. Use in copy_writer, brand_voice_guardian, etc.
 */
export async function formatBrandSectionForPrompt(
  clientId: string | undefined
): Promise<string> {
  if (!clientId) return ""
  const brandContext = await getBrandContext(clientId)
  return brandContext ? `\nBrand Knowledge Base:\n${brandContext}\n\n` : ""
}
