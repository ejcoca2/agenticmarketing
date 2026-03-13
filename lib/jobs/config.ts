/**
 * Config-driven options for intake forms.
 * Single source of truth for select options and field metadata.
 */

export const PLATFORMS = [
  { id: "meta", channel: "Meta" },
  { id: "google", channel: "Google Ads" },
  { id: "linkedin", channel: "LinkedIn" },
  { id: "tiktok", channel: "TikTok" },
  { id: "twitter", channel: "X (Twitter)" },
  { id: "email", channel: "Email Marketing" },
] as const

export const OBJECTIVES = [
  { value: "brand_awareness", label: "Brand Awareness" },
  { value: "audience_engagement", label: "Audience Engagement" },
  { value: "traffic_website_visits", label: "Traffic / Website Visits" },
  { value: "lead_generation", label: "Lead Generation" },
  { value: "conversion_sales", label: "Conversion & Sales" },
  { value: "product_launch", label: "Product Launch" },
  { value: "event_promotion", label: "Event Promotion" },
  { value: "customer_education", label: "Customer Education" },
  { value: "customer_retention", label: "Customer Retention" },
  { value: "re_engagement", label: "Re-Engagement" },
] as const

export type CampaignObjectiveValue = (typeof OBJECTIVES)[number]["value"]

/** Recommended output guidelines per objective for briefs and generation. */
export const OBJECTIVE_OUTPUT_GUIDELINES: Record<
  CampaignObjectiveValue,
  { description: string; typicalOutputs: string[]; usefulFor?: string[] }
> = {
  brand_awareness: {
    description: "Top-of-funnel visibility.",
    typicalOutputs: [
      "educational content",
      "storytelling ads",
      "social content",
      "video concepts",
    ],
  },
  lead_generation: {
    description: "Collect leads for nurturing.",
    typicalOutputs: [
      "lead magnet ads",
      "landing pages",
      "email nurture sequences",
    ],
  },
  conversion_sales: {
    description: "Direct revenue focus.",
    typicalOutputs: [
      "offer-driven ads",
      "sales landing pages",
      "urgency emails",
    ],
  },
  product_launch: {
    description: "Introduce a new product.",
    typicalOutputs: [
      "launch messaging",
      "teaser campaigns",
      "launch emails",
      "social announcements",
      "ads",
    ],
  },
  event_promotion: {
    description: "Drive registrations or attendance.",
    typicalOutputs: [
      "registration pages",
      "event ads",
      "reminder emails",
      "social promotion",
    ],
  },
  customer_retention: {
    description: "Keep existing customers engaged.",
    typicalOutputs: [
      "loyalty emails",
      "feature education",
      "community content",
    ],
  },
  audience_engagement: {
    description: "Grow engagement with content.",
    typicalOutputs: [
      "social content",
      "community posts",
      "discussion prompts",
      "polls",
    ],
    usefulFor: ["organic social strategies", "influencer campaigns"],
  },
  traffic_website_visits: {
    description: "Drive people to a site without a hard conversion.",
    typicalOutputs: [
      "blog promotion",
      "content ads",
      "landing pages",
    ],
    usefulFor: ["ad platforms"],
  },
  customer_education: {
    description: "Teach users how to use a product.",
    typicalOutputs: [
      "tutorials",
      "onboarding emails",
      "product walkthrough content",
    ],
    usefulFor: ["SaaS", "B2B"],
  },
  re_engagement: {
    description: "Win back inactive leads or users.",
    typicalOutputs: [
      "win-back emails",
      "retargeting creatives",
      "limited offers",
    ],
  },
}

export const INDUSTRIES = [
  "SaaS",
  "E-commerce",
  "Healthcare",
  "Fintech",
  "Retail",
  "Marketing",
  "Other",
] as const

export const TONES = [
  { value: "professional", label: "Professional" },
  { value: "casual", label: "Casual & Friendly" },
  { value: "bold", label: "Bold & Disruptive" },
  { value: "luxury", label: "Luxury & Premium" },
  { value: "playful", label: "Playful & Fun" },
  { value: "empathetic", label: "Empathetic & Warm" },
] as const

export const GEO_REGIONS = [
  "United States",
  "Canada",
  "United Kingdom",
  "Europe",
  "Latin America",
  "Asia Pacific",
  "Global",
] as const
