import OpenAI from "openai"
import type { Intake } from "@/lib/schemas/campaign"
import type { CampaignPlan } from "@/lib/schemas/campaign"
import { z } from "zod"
import { runAgent } from "./runner"

const motionOutputSchema = z.object({
  motion_concepts: z.array(z.object({
    name: z.string(),
    description: z.string(),
    video_prompt: z.string().optional(),
    duration_suggestion: z.string().optional(),
    format: z.string().optional(),
  })).optional(),
  animation_ideas: z.array(z.string()).optional(),
})

export async function runMotionDesignerAgent(
  intake: Intake,
  plan: CampaignPlan,
  openai: OpenAI
) {
  const userPrompt = `Create motion and video concepts for this campaign.

Intake:
${JSON.stringify(intake, null, 2)}

Campaign Plan:
${JSON.stringify({ campaign_name: plan.campaign_name, channel_plan: plan.channel_plan }, null, 2)}`

  return runAgent("motion_designer", userPrompt, motionOutputSchema, openai)
}
