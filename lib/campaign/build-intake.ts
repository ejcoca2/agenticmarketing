import type { Intake } from "@/lib/schemas/campaign"
import type { IntakeFormSchema } from "./intake-form-schema"

export type { IntakeFormSchema as IntakeFormValues } from "./intake-form-schema"

/**
 * Maps form values to validated Intake for the agent pipeline.
 * Pure function – safe for unit testing.
 */
export function buildIntake(values: IntakeFormSchema): Intake {
  const brandDescription = [
    `Campaign for ${values.brandName}.`,
    `Audience: ${values.audience}.`,
    values.offer && `Offer: ${values.offer}.`,
    values.businessGoals && `Goals: ${values.businessGoals}.`,
  ]
    .filter(Boolean)
    .join(" ")

  const competitors = values.competitors
    ? values.competitors
        .split(/[,;\n]/)
        .map((s) => s.trim())
        .filter(Boolean)
    : undefined

  const seoKeywords = values.seoKeywords
    ? values.seoKeywords
        .split(/[,;\n]/)
        .map((s) => s.trim())
        .filter(Boolean)
    : undefined

  const existingUrls = values.existingUrls
    ? values.existingUrls
        .split(/[,;\n]/)
        .map((s) => s.trim())
        .filter(Boolean)
    : undefined

  const brandColors = values.brandColors
    ? values.brandColors
        .split(/[,;\n]/)
        .map((s) => s.trim())
        .filter(Boolean)
    : undefined

  const brandFonts = values.brandFonts
    ? values.brandFonts
        .split(/[,;\n]/)
        .map((s) => s.trim())
        .filter(Boolean)
    : undefined

  return {
    brand: {
      name: values.brandName,
      industry: values.industry,
      description: brandDescription,
    },
    audience: {
      primarySegment: values.audience,
      painPoints: [],
      motivations: [],
    },
    objective: values.objective as Intake["objective"],
    channels: values.channels ?? [],
    tone: [values.tone],
    budget: values.budget,
    // Pass-through fields for job-type-aware pipeline
    ...(values.jobType && { jobType: values.jobType }),
    ...(values.numberOfConcepts != null && { numberOfConcepts: values.numberOfConcepts }),
    ...(values.includeMotion != null && { includeMotion: values.includeMotion }),
    ...(values.generateAssets != null && { generateAssets: values.generateAssets }),
    ...(values.numberOfPosts != null && { numberOfPosts: values.numberOfPosts }),
    ...(values.includeReels != null && { includeReels: values.includeReels }),
    ...(values.sequenceLength != null && { sequenceLength: values.sequenceLength }),
    ...(values.goal && { goal: values.goal }),
    competitors,
    additionalContext: values.additionalContext,
    businessGoals: values.businessGoals || undefined,
    targetKpis:
      values.targetKpiPrimary || values.targetKpiTarget
        ? {
            primary: values.targetKpiPrimary || undefined,
            target: values.targetKpiTarget || undefined,
          }
        : undefined,
    competitiveContext: competitors?.length
      ? competitors.map((name) => ({ name }))
      : undefined,
    launchDate: values.launchDate || undefined,
    brandKit:
      brandColors?.length || brandFonts?.length || values.logoDescription
        ? {
            primaryColors: brandColors,
            fonts: brandFonts,
            logoDescription: values.logoDescription || undefined,
          }
        : undefined,
    complianceRules: values.complianceRules || undefined,
    geoTargeting: values.geoTargeting?.length ? values.geoTargeting : undefined,
    seoKeywords: seoKeywords?.length ? seoKeywords : undefined,
    existingUrls: existingUrls?.length ? existingUrls : undefined,
  }
}
