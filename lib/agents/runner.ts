import OpenAI from "openai"
import Anthropic from "@anthropic-ai/sdk"
import { z } from "zod"
import { getAgentConfig, getClientForAgent, isAnthropicModel, type AgentId } from "./config"
import { toTokenUsage } from "./usage"
import type { AgentResult } from "./types"

export interface ChatClients {
  openai: OpenAI
  anthropic?: Anthropic
}

/**
 * Run an agent with the configured model. Uses Anthropic when AGENT_<ID>_MODEL
 * is a claude-* model (e.g. claude-3-5-sonnet-20241022); otherwise uses OpenAI.
 * Set ANTHROPIC_API_KEY for Anthropic; same key applies to all Claude models.
 */
export async function runAgent<T>(
  agentId: AgentId,
  userPrompt: string,
  schema: z.ZodType<T>,
  clients: ChatClients
): Promise<AgentResult<T>> {
  const config = getAgentConfig(agentId)
  const useAnthropic = isAnthropicModel(config.model) && clients.anthropic

  try {
    if (useAnthropic) {
      const res = await clients.anthropic!.messages.create({
        model: config.model,
        max_tokens: 8192,
        system: config.systemPrompt,
        messages: [{ role: "user", content: userPrompt }],
        temperature: config.temperature ?? 0.6,
      })
      const block = res.content?.find((b) => b.type === "text")
      const content = block && "text" in block ? block.text : ""
      if (!content?.trim()) return { success: false, error: "Empty model response" }
      const parsed = JSON.parse(content)
      const data = schema.parse(parsed)
      const usage = res.usage
        ? toTokenUsage(
            (res.usage as { input_tokens: number }).input_tokens ?? 0,
            (res.usage as { output_tokens: number }).output_tokens ?? 0,
            config.model
          )
        : undefined
      return { success: true, data, usage }
    }

    const openai = getClientForAgent(agentId, clients.openai)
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
    const usage = res.usage
      ? toTokenUsage(
          res.usage.prompt_tokens ?? 0,
          res.usage.completion_tokens ?? 0,
          config.model
        )
      : undefined
    return { success: true, data, usage }
  } catch (err) {
    const message = err instanceof Error ? err.message : `${config.name} agent failed`
    return { success: false, error: message }
  }
}
