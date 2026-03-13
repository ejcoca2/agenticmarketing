import { z } from "zod"

// ─── Intake (validated input) ───────────────────────────────────────────────────

export const intakeBrandSchema = z.object({
  name: z.string().min(1),
  industry: z.string().min(1),
  description: z.string(),
  uniqueValueProps: z.array(z.string()).optional(),
  existingTagline: z.string().optional(),
})

export const intakeAudienceSchema = z.object({
  primarySegment: z.string().min(1),
  ageRange: z.string().optional(),
  psychographics: z.array(z.string()).optional(),
  painPoints: z.array(z.string()),
  motivations: z.array(z.string()),
})

export const intakeObjectiveSchema = z.enum([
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
])

export const intakeBrandKitSchema = z.object({
  primaryColors: z.array(z.string()).optional(),
  fonts: z.array(z.string()).optional(),
  logoDescription: z.string().optional(),
})

export const intakeCompetitorSchema = z.object({
  name: z.string(),
  positioning: z.string().optional(),
})

export const intakeSchema = z.object({
  brand: intakeBrandSchema,
  audience: intakeAudienceSchema,
  objective: intakeObjectiveSchema,
  channels: z.array(z.string()),
  tone: z.array(z.string()),
  budget: z.string().optional(),
  timeline: z.string().optional(),
  competitors: z.array(z.string()).optional(),
  additionalContext: z.string().optional(),
  // Extended fields for agent pipeline
  businessGoals: z.string().optional(),
  targetKpis: z
    .object({
      primary: z.string().optional(),
      target: z.string().optional(),
    })
    .optional(),
  competitiveContext: z.array(intakeCompetitorSchema).optional(),
  launchDate: z.string().optional(),
  brandKit: intakeBrandKitSchema.optional(),
  complianceRules: z.string().optional(),
  geoTargeting: z.array(z.string()).optional(),
  seoKeywords: z.array(z.string()).optional(),
  existingUrls: z.array(z.string()).optional(),
  /** Client-provided guidelines for AI-generated visual assets (from campaign job config). */
  assetGuidelines: z.string().optional(),
  /** Client-provided guidelines for AI-generated motion/video (from campaign job config). */
  motionGuidelines: z.string().optional(),
  /** Asset IDs selected for reuse in intake; designers use as context and skip generating those types when set. */
  reusedAssets: z.object({
    copy: z.array(z.string()).optional(),
    images: z.array(z.string()).optional(),
    motion: z.array(z.string()).optional(),
    audio: z.array(z.string()).optional(),
    concepts: z.array(z.string()).optional(),
  }).optional(),
  /** Files uploaded in the Assets step. Stored with raw dataUrl but prompts only see text fields. */
  uploadedAssets: z.array(z.object({
    /** Original filename. */
    name: z.string(),
    /** Raw file data (data URL) – used only for storage / downstream tools, not injected directly into prompts. */
    dataUrl: z.string(),
    /**
     * Legacy freeform field describing how to use the asset.
     * New flows should prefer `description` (what it shows) and `usage` (how to use it);
     * this remains for backward compatibility.
     */
    context: z.string(),
    /** What this asset visually/textually contains (subject, style, scene, etc.). */
    description: z.string().optional(),
    /** How this asset should be used in the campaign or specific creatives. */
    usage: z.string().optional(),
    /**
     * Category for library and prompt context:
     * - uploaded: general uploaded asset
     * - reference: reference / inspiration image
     * - generated: AI-generated image or video
     * - branding: brand photography / brand imagery
     * - logo: logo or logo lockup
     */
    category: z.enum(["uploaded", "reference", "generated", "branding", "logo"]).optional(),
    /**
     * Scope of asset reuse:
     * - campaign: specific to this campaign
     * - account: reusable across campaigns for this account
     */
    scope: z.enum(["campaign", "account"]).optional(),
  })).optional(),
})

export type Intake = z.infer<typeof intakeSchema>
export type IntakeBrandKit = z.infer<typeof intakeBrandKitSchema>
export type IntakeCompetitor = z.infer<typeof intakeCompetitorSchema>

// ─── Marketing Strategy (Marketing Strategist output) ────────────────────────

function normalizeStrategyKeys(obj: unknown): Record<string, unknown> {
  if (!obj || typeof obj !== "object" || Array.isArray(obj)) return {}
  const r = obj as Record<string, unknown>
  const getStr = (... keys: string[]) => {
    for (const k of keys) {
      const v = r[k]
      if (typeof v === "string" && v.trim()) return v.trim()
    }
    return ""
  }
  return {
    strategic_direction: getStr("strategic_direction", "strategicDirection", "Strategic Direction", "strategic direction"),
    target_positioning: getStr("target_positioning", "targetPositioning", "Target Positioning", "target positioning"),
    key_differentiators: r.key_differentiators ?? r.keyDifferentiators,
    competitive_angles: r.competitive_angles ?? r.competitiveAngles,
    strategic_recommendations: r.strategic_recommendations ?? r.strategicRecommendations,
  }
}

export const marketingStrategySchema = z.preprocess(
  normalizeStrategyKeys,
  z.object({
    strategic_direction: z.string().optional(),
    target_positioning: z.string().optional(),
    key_differentiators: z.array(z.string()).optional(),
    competitive_angles: z.array(z.string()).optional(),
    strategic_recommendations: z.array(z.string()).optional(),
  })
)

export type MarketingStrategy = z.infer<typeof marketingStrategySchema>

// ─── CampaignPlan (Campaign Planner output) ───────────────────────────────────

export const campaignPlanSchema = z.object({
  campaign_name: z.string(),
  positioning: z.object({
    core_promise: z.string(),
    proof_points: z.array(z.string()).optional(),
  }),
  audience_segments: z.array(z.string()).optional(),
  channel_plan: z.record(z.string(), z.unknown()).optional(),
  offers_and_ctas: z.unknown().optional(),
  kpis: z.object({
    primary: z.string().optional(),
    secondary: z.array(z.string()).optional(),
  }).optional(),
  ab_test_plan: z.unknown().optional(),
  compliance_notes: z.string().optional(),
})

export type CampaignPlan = z.infer<typeof campaignPlanSchema>

// ─── AdCreative (Copywriter output) ────────────────────────────────────────────

export const adCreativeVariantSchema = z.object({
  headline: z.string().optional(),
  body: z.string().optional(),
  cta: z.string().optional(),
})

export const adCreativeSchema = z.object({
  meta_ads: z.array(adCreativeVariantSchema).optional(),
  x_ads: z.array(adCreativeVariantSchema).optional(),
  google_search_ads: z.array(adCreativeVariantSchema).optional(),
  linkedin_ads: z.array(adCreativeVariantSchema).optional(),
  email: z.array(adCreativeVariantSchema).optional(),
})

export type AdCreative = z.infer<typeof adCreativeSchema>

// ─── VisualConcepts (Designer output, for pipeline) ───────────────────────────

export const visualConceptSchema = z.object({
  name: z.string(),
  description: z.string(),
  image_prompt: z.string().optional(),
  /** URL or data URL of generated image (set by explicit render step). */
  image_url: z.string().optional(),
  image_error: z.string().optional(),
  format: z.string().optional(),
  /** Concept lifecycle for render workflow. */
  status: z.enum(["draft", "approved", "rejected", "rendered"]).optional(),
  renderEligible: z.boolean().optional(),
  renderedAssets: z.array(z.unknown()).optional(),
})

export const motionConceptSchema = z.object({
  name: z.string(),
  description: z.string(),
  video_prompt: z.string().optional(),
  /** URL or data URL of generated preview image (set by explicit render step). */
  image_url: z.string().optional(),
  image_error: z.string().optional(),
  /** URL of generated video (set by explicit render step, e.g. Runway). */
  video_url: z.string().optional(),
  video_error: z.string().optional(),
  duration_suggestion: z.string().optional(),
  format: z.string().optional(),
  status: z.enum(["draft", "approved", "rejected", "rendered"]).optional(),
  renderEligible: z.boolean().optional(),
  renderedAssets: z.array(z.unknown()).optional(),
})

export const creativeOutputSchema = z.object({
  visual_concepts: z.array(visualConceptSchema).optional(),
  motion_concepts: z.array(motionConceptSchema).optional(),
  creative_variations: z.array(z.unknown()).optional(),
  animation_ideas: z.array(z.unknown()).optional(),
})

// ─── Media Plan (Media Buyer output) ───────────────────────────────────────────

export const mediaPlanSchema = z.object({
  budget_allocation: z.array(z.object({
    channel: z.string(),
    amount_pct: z.number(),
    rationale: z.string().optional(),
  })).optional(),
  targeting_recommendations: z.array(z.string()).optional(),
  pacing_strategy: z.string().optional(),
  optimization_tactics: z.array(z.string()).optional(),
  placement_recommendations: z.array(z.string()).optional(),
})

export type MediaPlan = z.infer<typeof mediaPlanSchema>

// ─── SEO Copy (SEO Specialist output) ──────────────────────────────────────────

export const seoCopySchema = z.object({
  meta_title: z.string().optional(),
  meta_description: z.string().optional(),
  og_title: z.string().optional(),
  og_description: z.string().optional(),
  landing_page_headline: z.string().optional(),
  landing_page_subhead: z.string().optional(),
  keywords: z.array(z.string()).optional(),
  internal_linking_suggestions: z.array(z.string()).optional(),
})

export type SeoCopy = z.infer<typeof seoCopySchema>

// ─── Performance Forecast (Performance Analyst output) ─────────────────────────

export const performanceForecastSchema = z.object({
  forecast: z.object({
    impressions: z.string().optional(),
    clicks: z.string().optional(),
    conversions: z.string().optional(),
    cpa: z.string().optional(),
    roas: z.string().optional(),
  }).optional(),
  benchmarks: z.array(z.string()).optional(),
  success_metrics: z.array(z.string()).optional(),
  early_warning_signals: z.array(z.string()).optional(),
  optimization_priorities: z.array(z.string()).optional(),
})

export type PerformanceForecast = z.infer<typeof performanceForecastSchema>

export type CreativeOutput = z.infer<typeof creativeOutputSchema>

// ─── BrandGuardian review ────────────────────────────────────────────────────

export const reviewResultSchema = z.object({
  approved: z.boolean(),
  issues: z.array(z.object({
    field: z.string(),
    message: z.string(),
    severity: z.enum(["error", "warning"]),
  })).optional(),
  suggestions: z.array(z.string()).optional(),
})

export type ReviewResult = z.infer<typeof reviewResultSchema>

// ─── Agent result (schema for validation) ─────────────────────────────────────

export const agentResultSchema = z.object({
  success: z.boolean(),
  data: z.unknown().optional(),
  error: z.string().optional(),
})
