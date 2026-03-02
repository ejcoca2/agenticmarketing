// ─── Campaign draft (from /api/agents/run) ─────────────────────────────────────

export interface CampaignReview {
  approved?: boolean
  issues?: unknown[]
  suggestions?: string[]
  [key: string]: unknown
}

export interface CampaignDraft {
  strategy: Record<string, unknown>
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
}

/** Parse a raw /api/agents/run JSON response into a CampaignDraft */
export function parseDraftFromApiResponse(
  data: Record<string, unknown>,
  fallback?: CampaignDraft | null,
): CampaignDraft {
  return {
    strategy: (data.strategy ?? fallback?.strategy ?? {}) as Record<string, unknown>,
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
    | "lead_generation"
    | "conversion"
    | "retention"
    | "product_launch"
    | "event_promotion"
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
