import { z } from "zod"

export const brandProfileSchema = z.object({
  name: z.string(),
  tagline: z.string().optional(),
  description: z.string().optional(),
  industry: z.string().optional(),

  tone: z.array(z.string()).default(["professional"]),
  voiceAttributes: z.array(z.string()).optional(),
  doNotUse: z.array(z.string()).optional(),
  mustUse: z.array(z.string()).optional(),

  personas: z
    .array(
      z.object({
        name: z.string(),
        description: z.string(),
        painPoints: z.array(z.string()).optional(),
        motivations: z.array(z.string()).optional(),
      })
    )
    .optional(),

  positioning: z
    .object({
      corePromise: z.string().optional(),
      proofPoints: z.array(z.string()).optional(),
      differentiators: z.array(z.string()).optional(),
    })
    .optional(),

  colors: z.array(z.string()).optional(),
  fonts: z.array(z.string()).optional(),
  logoDescription: z.string().optional(),

  complianceRules: z
    .array(
      z.object({
        rule: z.string(),
        severity: z.enum(["error", "warning"]).default("error"),
      })
    )
    .optional(),

  version: z.number().default(1),
  updatedAt: z.string().optional(),
})

export type BrandProfile = z.infer<typeof brandProfileSchema>

export type BrandProfileSection =
  | "tone"
  | "voiceAttributes"
  | "doNotUse"
  | "mustUse"
  | "personas"
  | "positioning"
  | "colors"
  | "fonts"
  | "logoDescription"
  | "complianceRules"
