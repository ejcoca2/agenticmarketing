import OpenAI from "openai"
import type { Intake } from "@/lib/schemas/campaign"
import { marketingStrategySchema, type MarketingStrategy } from "@/lib/schemas/campaign"
import { runAgent } from "./runner"

export async function runMarketingStrategistAgent(
  intake: Intake,
  openai: OpenAI
) {
  const userPrompt = `Using the intake below, produce a high-level marketing strategy as JSON.

Intake:
${JSON.stringify(intake, null, 2)}`

  return runAgent("marketing_strategist", userPrompt, marketingStrategySchema, openai)
}

export type { MarketingStrategy }
