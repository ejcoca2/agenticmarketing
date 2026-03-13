import { describe, it, expect } from "vitest"
import { buildIntake } from "./build-intake"
import type { IntakeFormSchema } from "./intake-form-schema"

function minimalValues(): IntakeFormSchema {
  return {
    jobType: "campaign",
    clientId: "c1",
    brandName: "Test Brand",
    industry: "SaaS",
    objective: "lead_generation",
    audience: "B2B marketers",
    offer: "Free trial",
    tone: "professional",
    channels: ["Meta", "Google Ads"],
  }
}

describe("buildIntake", () => {
  it("maps minimal form values to valid Intake", () => {
    const values = minimalValues()
    const intake = buildIntake(values)

    expect(intake.brand.name).toBe("Test Brand")
    expect(intake.brand.industry).toBe("SaaS")
    expect(intake.brand.description).toContain("Test Brand")
    expect(intake.brand.description).toContain("B2B marketers")
    expect(intake.brand.description).toContain("Free trial")

    expect(intake.audience.primarySegment).toBe("B2B marketers")
    expect(intake.objective).toBe("lead_generation")
    expect(intake.channels).toEqual(["Meta", "Google Ads"])
    expect(intake.tone).toEqual(["professional"])
  })

  it("parses comma-separated competitors into array", () => {
    const values = minimalValues()
    values.competitors = "Acme, Beta Inc, Gamma"
    const intake = buildIntake(values)

    expect(intake.competitors).toEqual(["Acme", "Beta Inc", "Gamma"])
    expect(intake.competitiveContext).toHaveLength(3)
    expect(intake.competitiveContext?.[0]).toEqual({ name: "Acme" })
  })

  it("parses business goals and target KPIs", () => {
    const values = minimalValues()
    values.businessGoals = "Increase MQLs by 30%"
    values.targetKpiPrimary = "CPA"
    values.targetKpiTarget = "< $50"
    const intake = buildIntake(values)

    expect(intake.businessGoals).toBe("Increase MQLs by 30%")
    expect(intake.targetKpis?.primary).toBe("CPA")
    expect(intake.targetKpis?.target).toBe("< $50")
  })

  it("parses brand kit (colors, fonts, logo)", () => {
    const values = minimalValues()
    values.brandColors = "#FF5733, Navy"
    values.brandFonts = "Inter, Georgia"
    values.logoDescription = "Minimal wordmark"
    const intake = buildIntake(values)

    expect(intake.brandKit?.primaryColors).toEqual(["#FF5733", "Navy"])
    expect(intake.brandKit?.fonts).toEqual(["Inter", "Georgia"])
    expect(intake.brandKit?.logoDescription).toBe("Minimal wordmark")
  })

  it("parses SEO keywords and existing URLs", () => {
    const values = minimalValues()
    values.seoKeywords = "saas, b2b, marketing"
    values.existingUrls = "https://example.com, https://example.com/blog"
    const intake = buildIntake(values)

    expect(intake.seoKeywords).toEqual(["saas", "b2b", "marketing"])
    expect(intake.existingUrls).toHaveLength(2)
  })

  it("omits optional fields when empty", () => {
    const values = minimalValues()
    const intake = buildIntake(values)

    expect(intake.competitors).toBeUndefined()
    expect(intake.businessGoals).toBeUndefined()
    expect(intake.targetKpis).toBeUndefined()
    expect(intake.brandKit).toBeUndefined()
    expect(intake.complianceRules).toBeUndefined()
    expect(intake.geoTargeting).toBeUndefined()
    expect(intake.seoKeywords).toBeUndefined()
    expect(intake.existingUrls).toBeUndefined()
  })
})
