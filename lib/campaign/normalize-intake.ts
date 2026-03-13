import type { Intake } from "@/lib/schemas/campaign"

const VALID_OBJECTIVES = [
  "brand_awareness",
  "audience_engagement",
  "traffic_website_visits",
  "lead_generation",
  "conversion_sales",
  "product_launch",
  "event_promotion",
  "customer_education",
  "customer_retention",
  "re_engagement",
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

function getReusedAssets(raw: Record<string, unknown>): Intake["reusedAssets"] {
  const v = raw.reusedAssets
  if (!v || typeof v !== "object" || Array.isArray(v)) return undefined
  const r = v as Record<string, unknown>
  const copy = getArray(r, "copy")
  const images = getArray(r, "images")
  const motion = getArray(r, "motion")
  const audio = getArray(r, "audio")
  const concepts = getArray(r, "concepts")
  if (!copy.length && !images.length && !motion.length && !audio.length && !concepts.length)
    return undefined
  return { copy, images, motion, audio, concepts }
}

function getUploadedAssets(raw: Record<string, unknown>): Intake["uploadedAssets"] {
  const campaign = raw.campaign && typeof raw.campaign === "object" ? (raw.campaign as Record<string, unknown>) : null
  const list = (campaign?.uploadedAssets ?? raw.uploadedAssets) as Array<{
    name?: string
    dataUrl?: string
    context?: string
    description?: string
    usage?: string
    category?: string
    scope?: string
  }> | undefined
  if (!Array.isArray(list) || list.length === 0) return undefined
  const mapped = list
    .filter((item) => item && (typeof item.name === "string" || typeof item.dataUrl === "string"))
    .map((item) => ({
      name: typeof item.name === "string" ? item.name : "asset",
      dataUrl: typeof item.dataUrl === "string" ? item.dataUrl : "",
      context: typeof item.context === "string" ? item.context : "",
      description: typeof item.description === "string" ? item.description : undefined,
      // Prefer explicit usage; fall back to legacy context when present.
      usage:
        typeof item.usage === "string"
          ? item.usage
          : (typeof item.context === "string" ? item.context : undefined),
      category: typeof item.category === "string" ? (item.category as any) : undefined,
      scope: typeof item.scope === "string" ? (item.scope as any) : undefined,
    }))
  return mapped as Intake["uploadedAssets"]
}

/**
 * Normalizes partial intake (e.g. from campaign.intake) to full Intake for the API.
 * Merges overrides (from brief form) with existing intake. Passes through reusedAssets when present.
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
  // New intake shape: { campaign: { objective, audience, offer, toneOrConstraints, ... }, jobs }
  const campaign = raw.campaign && typeof raw.campaign === "object" ? (raw.campaign as Record<string, unknown>) : null
  const source = campaign ?? raw

  const brand = getObject(raw, "brand") as { name?: string; industry?: string; description?: string } | undefined
  const audienceObj = getObject(raw, "audience") as { primarySegment?: string; painPoints?: string[]; motivations?: string[] } | undefined
  const channels = overrides?.channels?.length
    ? overrides.channels
    : getArray(campaign ?? raw, "channels")
  const toneArr = getArray(raw, "tone")

  const objectiveRaw = overrides?.objective ?? getString(source, "objective") ?? "brand_awareness"
  const legacyMap: Record<string, (typeof VALID_OBJECTIVES)[number]> = {
    conversion: "conversion_sales",
    retention: "customer_retention",
  }
  const mappedRaw = legacyMap[objectiveRaw] ?? objectiveRaw
  const objective = VALID_OBJECTIVES.includes(mappedRaw as (typeof VALID_OBJECTIVES)[number])
    ? (mappedRaw as Intake["objective"])
    : "brand_awareness"

  const audienceSegment = overrides?.audience ?? audienceObj?.primarySegment ?? getString(source, "audience") ?? "General audience"
  const toneVal =
    (overrides?.tone ?? toneArr[0] ?? getString(source, "tone") ?? getString(source, "toneOrConstraints")) || "professional"
  const offer = overrides?.offer ?? getString(source, "offer") ?? getString(raw, "additionalContext") ?? ""

  const brandDescription = [
    brand?.description ?? "",
    offer && `Offer: ${offer}.`,
  ]
    .filter(Boolean)
    .join(" ")

  const brandName = brand?.name ?? getString(source, "name") ?? "Brand"

  return {
    brand: {
      name: brandName,
      industry: brand?.industry ?? "General",
      description: brandDescription || `Campaign for ${brandName}. Audience: ${audienceSegment}.`,
    },
    audience: {
      primarySegment: audienceSegment,
      painPoints: audienceObj?.painPoints ?? [],
      motivations: audienceObj?.motivations ?? [],
    },
    objective,
    channels: channels.length > 0 ? channels : ["meta_ads"],
    tone: [toneVal],
    budget: (source.budget as string) ?? (raw.budget as string) ?? undefined,
    timeline: (source.timeline as string) ?? (raw.timeline as string) ?? undefined,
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
    assetGuidelines: getAssetGuidelinesFromJobs(raw),
    motionGuidelines: getMotionGuidelinesFromJobs(raw),
    reusedAssets: getReusedAssets(raw),
    uploadedAssets: getUploadedAssets(raw),
  }
}

/** Collect assetGuidelines from first ad_creative_batch or social_content_batch job that has generateAssets. */
function getAssetGuidelinesFromJobs(raw: Record<string, unknown>): string | undefined {
  const jobs = raw.jobs
  if (!Array.isArray(jobs)) return undefined
  for (const j of jobs) {
    if (!j || typeof j !== "object" || !("jobType" in j) || !("config" in j)) continue
    const job = j as { jobType: string; config: Record<string, unknown> }
    if (job.jobType !== "ad_creative_batch" && job.jobType !== "social_content_batch") continue
    if (job.config.generateAssets !== true) continue
    const g = job.config.assetGuidelines
    if (typeof g === "string" && g.trim()) return g.trim()
  }
  return undefined
}

/** Collect motionGuidelines from first ad_creative_batch (includeMotion) or social_content_batch (includeReels) job. */
function getMotionGuidelinesFromJobs(raw: Record<string, unknown>): string | undefined {
  const jobs = raw.jobs
  if (!Array.isArray(jobs)) return undefined
  for (const j of jobs) {
    if (!j || typeof j !== "object" || !("jobType" in j) || !("config" in j)) continue
    const job = j as { jobType: string; config: Record<string, unknown> }
    if (job.jobType === "ad_creative_batch" && job.config.includeMotion === true) {
      const g = job.config.motionGuidelines
      if (typeof g === "string" && g.trim()) return g.trim()
    }
    if (job.jobType === "social_content_batch" && job.config.includeReels === true) {
      const g = job.config.motionGuidelines
      if (typeof g === "string" && g.trim()) return g.trim()
    }
  }
  return undefined
}
