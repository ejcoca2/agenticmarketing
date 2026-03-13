// ─── Campaign draft (from /api/agents/run) ─────────────────────────────────────

export interface CampaignReview {
  approved?: boolean
  issues?: unknown[]
  suggestions?: string[]
  [key: string]: unknown
}

export interface CampaignDraft {
  strategy: Record<string, unknown>
  plan?: Record<string, unknown>
  copy: Record<string, unknown>
  creatives: Record<string, unknown>
  review?: CampaignReview
  mediaPlan?: Record<string, unknown>
  seo?: Record<string, unknown>
  performance?: Record<string, unknown>
}

export interface CampaignSavePayload {
  clientId: string
  intake: Record<string, unknown>
  brandName: string
  channels: string[]
  budget?: string
  /** Asset IDs per bucket from intake wizard; passed to run so designers skip generating those types. */
  reusedAssets?: { copy?: string[]; images?: string[]; motion?: string[]; audio?: string[]; concepts?: string[] }
}

/** Parse a raw /api/agents/run JSON response into a CampaignDraft */
export function parseDraftFromApiResponse(
  data: Record<string, unknown>,
  fallback?: CampaignDraft | null,
): CampaignDraft {
  const strategy = (data.strategy ?? fallback?.strategy ?? {}) as Record<string, unknown>
  const plan = (data.plan ?? fallback?.plan ?? data.strategy ?? fallback?.strategy ?? {}) as Record<string, unknown>
  return {
    strategy,
    plan: Object.keys(plan).length > 0 ? plan : undefined,
    copy: (data.copy ?? fallback?.copy ?? {}) as Record<string, unknown>,
    creatives: (data.creatives ?? fallback?.creatives ?? {}) as Record<string, unknown>,
    review: (data.review ?? fallback?.review) as CampaignReview | undefined,
    mediaPlan: (data.mediaPlan ?? fallback?.mediaPlan) as Record<string, unknown> | undefined,
    seo: (data.seo ?? fallback?.seo) as Record<string, unknown> | undefined,
    performance: (data.performance ?? fallback?.performance) as Record<string, unknown> | undefined,
  }
}

// ─── API: /api/generate ───────────────────────────────────────────────────────

export interface GenerateIntake {
  brand: {
    name: string
    industry: string
    description: string
    uniqueValueProps?: string[]
    existingTagline?: string
  }
  audience: {
    primarySegment: string
    ageRange?: string
    psychographics?: string[]
    painPoints: string[]
    motivations: string[]
  }
  objective:
    | "brand_awareness"
    | "audience_engagement"
    | "traffic_website_visits"
    | "lead_generation"
    | "conversion_sales"
    | "product_launch"
    | "event_promotion"
    | "customer_education"
    | "customer_retention"
    | "re_engagement"
  channels: string[]
  tone: string[]
  budget?: string
  timeline?: string
  competitors?: string[]
  additionalContext?: string
}

export interface GenerateSuccessResponse {
  strategy: Record<string, unknown>
  copy: Record<string, unknown>
  creatives: Record<string, unknown>
}

export interface GenerateErrorResponse {
  error: string
}

export type GenerateResponse = GenerateSuccessResponse | GenerateErrorResponse
