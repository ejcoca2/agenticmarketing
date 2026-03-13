import type { Intake } from "@/lib/schemas/campaign"
import type { JobIntake } from "./types"

/**
 * Converts a JobIntake (new discriminated union format) into the existing
 * Intake shape expected by the agent pipeline. This is the bridge between
 * the new form model and the existing agent prompts.
 */
export function jobIntakeToAgentIntake(job: JobIntake): Intake {
  const channels = getChannels(job)

  return {
    brand: {
      name: job.name,
      industry: "General",
      description: buildDescription(job),
    },
    audience: {
      primarySegment: job.targetAudience ?? "General audience",
      painPoints: [],
      motivations: [],
    },
    objective: mapObjective(job.objective),
    channels,
    tone: job.toneOverride ? [job.toneOverride] : ["professional"],
    budget: job.jobType === "campaign" ? job.budget : undefined,
    timeline: job.timeline,
    additionalContext: buildAdditionalContext(job),
  }
}

function getChannels(job: JobIntake): string[] {
  switch (job.jobType) {
    case "campaign":
      return job.channels
    case "ad_creative_batch":
    case "social_content_batch":
      return job.platforms
    case "email_sequence":
      return ["email"]
    case "landing_page":
      return ["web"]
    case "seo_article":
      return ["organic_search"]
  }
}

function buildDescription(job: JobIntake): string {
  const parts = [`Job type: ${job.jobType}. Project: ${job.name}.`]
  if (job.targetAudience) parts.push(`Audience: ${job.targetAudience}.`)
  if (job.notes) parts.push(job.notes)

  switch (job.jobType) {
    case "campaign":
      parts.push(`Budget: ${job.budget}.`)
      break
    case "ad_creative_batch":
      parts.push(`Generate ${job.numberOfConcepts} ad concepts.`)
      if (job.includeMotion) parts.push("Include motion/video concepts.")
      break
    case "social_content_batch":
      parts.push(`Generate ${job.numberOfPosts} social posts.`)
      if (job.includeReels) parts.push("Include Reels/short video.")
      break
    case "email_sequence":
      parts.push(`${job.sequenceLength}-email sequence. Goal: ${job.goal}.`)
      break
    case "landing_page":
      parts.push(`Goal: ${job.goal}. Offer: ${job.offer}.`)
      break
    case "seo_article":
      parts.push(`Target keyword: ${job.keyword}. Word count: ~${job.wordCount}.`)
      break
  }

  return parts.join(" ")
}

function buildAdditionalContext(job: JobIntake): string | undefined {
  const parts: string[] = []
  if (job.references) parts.push(`References: ${job.references}`)
  if (job.notes) parts.push(job.notes)
  return parts.length > 0 ? parts.join("\n") : undefined
}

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

type ValidObjective = (typeof VALID_OBJECTIVES)[number]

const LEGACY_OBJECTIVE_MAP: Record<string, ValidObjective> = {
  conversion: "conversion_sales",
  retention: "customer_retention",
}

function mapObjective(raw?: string): ValidObjective {
  const mapped = raw && LEGACY_OBJECTIVE_MAP[raw] ? LEGACY_OBJECTIVE_MAP[raw] : raw
  if (mapped && (VALID_OBJECTIVES as readonly string[]).includes(mapped)) {
    return mapped as ValidObjective
  }
  return "brand_awareness"
}
