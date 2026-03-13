import type { Intake } from "@/lib/schemas/campaign"
import type { CampaignPlan, MediaPlan } from "@/lib/schemas/campaign"
import { performanceForecastSchema, type PerformanceForecast } from "@/lib/schemas/campaign"
import { runAgent, type ChatClients } from "./runner"

export async function runPerformanceAnalystAgent(
  intake: Intake,
  plan: CampaignPlan,
  mediaPlan: MediaPlan,
  clients: ChatClients
) {
  const { uploadedAssets: _uploads, ...intakeForPrompt } = intake as any
  const userPrompt = `Create performance forecasts and benchmarks for this campaign.

Intake:
${JSON.stringify(intakeForPrompt, null, 2)}

Campaign Plan:
${JSON.stringify({ kpis: plan.kpis, channel_plan: plan.channel_plan }, null, 2)}

Media Plan:
${JSON.stringify(mediaPlan, null, 2)}`
  const feedbackBlock =
    (intake.additionalContext?.trim().length ?? 0) > 0
      ? `\n\nReviewer feedback / proposed changes (apply these and return updated performance forecast JSON):\n${(intake.additionalContext ?? "").trim()}\n\n`
      : ""
  return runAgent("performance_analyst", `${userPrompt}${feedbackBlock}`, performanceForecastSchema, clients)
}

export type { PerformanceForecast }
