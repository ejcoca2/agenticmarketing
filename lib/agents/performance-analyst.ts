import OpenAI from "openai"
import type { Intake } from "@/lib/schemas/campaign"
import type { CampaignPlan, MediaPlan } from "@/lib/schemas/campaign"
import { performanceForecastSchema, type PerformanceForecast } from "@/lib/schemas/campaign"
import { runAgent } from "./runner"

export async function runPerformanceAnalystAgent(
  intake: Intake,
  plan: CampaignPlan,
  mediaPlan: MediaPlan,
  openai: OpenAI
) {
  const userPrompt = `Create performance forecasts and benchmarks for this campaign.

Intake:
${JSON.stringify(intake, null, 2)}

Campaign Plan:
${JSON.stringify({ kpis: plan.kpis, channel_plan: plan.channel_plan }, null, 2)}

Media Plan:
${JSON.stringify(mediaPlan, null, 2)}`

  return runAgent("performance_analyst", userPrompt, performanceForecastSchema, openai)
}

export type { PerformanceForecast }
