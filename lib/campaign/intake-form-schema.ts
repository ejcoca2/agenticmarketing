import { z } from "zod"

export const intakeFormSchema = z.object({
  clientId: z.string().min(1, "Select a client"),
  brandName: z.string().min(1, "Brand name is required"),
  industry: z.string().min(1, "Industry is required"),
  objective: z.enum([
    "brand_awareness",
    "lead_generation",
    "conversion",
    "retention",
    "product_launch",
    "event_promotion",
  ]),
  audience: z.string().min(1, "Target audience is required"),
  budget: z.string().optional(),
  tone: z.string().min(1, "Tone is required"),
  offer: z.string().min(1, "Offer / key message is required"),
  channels: z.array(z.string()).min(1, "Select at least one platform"),
  businessGoals: z.string().optional(),
  targetKpiPrimary: z.string().optional(),
  targetKpiTarget: z.string().optional(),
  competitors: z.string().optional(),
  launchDate: z.string().optional(),
  brandColors: z.string().optional(),
  brandFonts: z.string().optional(),
  logoDescription: z.string().optional(),
  complianceRules: z.string().optional(),
  geoTargeting: z.array(z.string()).optional(),
  seoKeywords: z.string().optional(),
  existingUrls: z.string().optional(),
  additionalContext: z.string().optional(),
})

export type IntakeFormSchema = z.infer<typeof intakeFormSchema>
