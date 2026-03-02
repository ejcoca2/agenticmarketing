import type { Intake } from "@/lib/schemas/campaign"

const VALID_OBJECTIVES = [
  "brand_awareness",
  "lead_generation",
  "conversion",
  "retention",
  "product_launch",
  "event_promotion",
] as const

function getString(obj: unknown, key: string): string {
  if (!obj || typeof obj !== "object") return ""
  const v = (obj as Record<string, unknown>)[key]
  if (typeof v === "string") return v
  return ""
}

function getArray(obj: unknown, key: string): string[] {
  if (!obj || typeof obj !== "object") return []
  const v = (obj as Record<string, unknown>)[key]
  if (Array.isArray(v) && v.every((x) => typeof x === "string")) return v
  return []
}

function getObject(obj: unknown, key: string): Record<string, unknown> | undefined {
  if (!obj || typeof obj !== "object") return undefined
  const v = (obj as Record<string, unknown>)[key]
  if (v && typeof v === "object" && !Array.isArray(v)) return v as Record<string, unknown>
  return undefined
}

/**
 * Normalizes partial intake (e.g. from campaign.intake) to full Intake for the API.
 * Merges overrides (from brief form) with existing intake.
 */
export function normalizeIntakeForApi(
  existing: Record<string, unknown> | undefined,
  overrides?: {
    objective?: string
    audience?: string
    tone?: string
    offer?: string
    channels?: string[]
  }
): Intake {
  const raw = existing ?? {}
  const brand = getObject(raw, "brand") as { name?: string; industry?: string; description?: string } | undefined
  const audienceObj = getObject(raw, "audience") as { primarySegment?: string; painPoints?: string[]; motivations?: string[] } | undefined
  const channels = overrides?.channels?.length
    ? overrides.channels
    : getArray(raw, "channels")
  const toneArr = getArray(raw, "tone")

  const objectiveRaw = overrides?.objective ?? getString(raw, "objective") ?? "brand_awareness"
  const objective = VALID_OBJECTIVES.includes(objectiveRaw as (typeof VALID_OBJECTIVES)[number])
    ? (objectiveRaw as Intake["objective"])
    : "brand_awareness"

  const audienceSegment = overrides?.audience ?? audienceObj?.primarySegment ?? getString(raw, "audience") ?? "General audience"
  const toneVal =
    (overrides?.tone ?? toneArr[0] ?? getString(raw, "tone")) || "professional"
  const offer = overrides?.offer ?? getString(raw, "offer") ?? getString(raw, "additionalContext") ?? ""

  const brandDescription = [
    brand?.description ?? "",
    offer && `Offer: ${offer}.`,
  ]
    .filter(Boolean)
    .join(" ")

  return {
    brand: {
      name: brand?.name ?? "Brand",
      industry: brand?.industry ?? "General",
      description: brandDescription || `Campaign for ${brand?.name ?? "Brand"}. Audience: ${audienceSegment}.`,
    },
    audience: {
      primarySegment: audienceSegment,
      painPoints: audienceObj?.painPoints ?? [],
      motivations: audienceObj?.motivations ?? [],
    },
    objective,
    channels: channels.length > 0 ? channels : ["meta_ads"],
    tone: [toneVal],
    budget: (raw.budget as string) ?? undefined,
    timeline: (raw.timeline as string) ?? undefined,
    competitors: getArray(raw, "competitors").length ? getArray(raw, "competitors") : undefined,
    additionalContext: (raw.additionalContext as string) ?? (offer ? `Offer: ${offer}` : undefined),
    businessGoals: (raw.businessGoals as string) ?? undefined,
    targetKpis: raw.targetKpis as Intake["targetKpis"],
    competitiveContext: raw.competitiveContext as Intake["competitiveContext"],
    launchDate: (raw.launchDate as string) ?? undefined,
    brandKit: raw.brandKit as Intake["brandKit"],
    complianceRules: (raw.complianceRules as string) ?? undefined,
    geoTargeting: getArray(raw, "geoTargeting").length ? getArray(raw, "geoTargeting") : undefined,
    seoKeywords: getArray(raw, "seoKeywords").length ? getArray(raw, "seoKeywords") : undefined,
    existingUrls: getArray(raw, "existingUrls").length ? getArray(raw, "existingUrls") : undefined,
  }
}
