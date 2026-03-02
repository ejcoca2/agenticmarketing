import OpenAI from "openai"
import { z } from "zod"
import { getAgentConfig, type AgentId } from "./config"
import type { AgentResult } from "./types"

export async function runAgent<T>(
  agentId: AgentId,
  userPrompt: string,
  schema: z.ZodType<T>,
  openai: OpenAI
): Promise<AgentResult<T>> {
  const config = getAgentConfig(agentId)
  try {
    const res = await openai.chat.completions.create({
      model: config.model,
      messages: [
        { role: "system", content: config.systemPrompt },
        { role: "user", content: userPrompt },
      ],
      response_format: { type: "json_object" },
      temperature: config.temperature ?? 0.6,
    })

    const content = res.choices[0]?.message?.content
    if (!content) return { success: false, error: "Empty model response" }

    const parsed = JSON.parse(content)
    const data = schema.parse(parsed)
    return { success: true, data }
  } catch (err) {
    const message = err instanceof Error ? err.message : `${config.name} agent failed`
    return { success: false, error: message }
  }
}
