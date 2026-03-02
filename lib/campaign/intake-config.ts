/**
 * Config-driven options for campaign intake form.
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
  { value: "lead_generation", label: "Lead Generation" },
  { value: "conversion", label: "Conversions & Sales" },
  { value: "retention", label: "Retention" },
  { value: "product_launch", label: "Product Launch" },
  { value: "event_promotion", label: "Event Promotion" },
] as const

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
