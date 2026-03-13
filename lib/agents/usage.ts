/**
 * Token usage and cost estimation for agent runs.
 * Prices per 1M tokens (USD), approximate — update as provider pricing changes.
 */

export interface TokenUsage {
  inputTokens: number
  outputTokens: number
  totalTokens: number
  /** Estimated cost in USD when available. */
  estimatedCostUsd?: number
}

/** Per-agent usage plus optional cost. */
export interface AgentUsageItem {
  agentId: string
  inputTokens: number
  outputTokens: number
  totalTokens: number
  estimatedCostUsd?: number
}

/** Aggregate usage for a run (full pipeline or sequence). */
export interface RunUsageSummary {
  byAgent: AgentUsageItem[]
  totalInputTokens: number
  totalOutputTokens: number
  totalTokens: number
  totalEstimatedCostUsd: number
}

/** Approximate USD per 1M tokens. Source: provider pricing pages (input, output). */
const PRICING: Record<string, [number, number]> = {
  "gpt-4o": [2.5, 10],
  "gpt-4o-mini": [0.15, 0.6],
  "gpt-4o-nano": [0.1, 0.4],
  "gpt-4-turbo": [10, 30],
  "gpt-4": [30, 60],
  "gpt-3.5-turbo": [0.5, 1.5],
  "o1": [15, 60],
  "o1-mini": [3, 12],
  "claude-3-5-sonnet": [3, 15],
  "claude-3-5-haiku": [0.8, 4],
  "claude-3-opus": [15, 75],
  "claude-3-sonnet": [3, 15],
  "claude-3-haiku": [0.25, 1.25],
}

function getPricing(model: string): [number, number] {
  const lower = model?.toLowerCase() ?? ""
  for (const [prefix, price] of Object.entries(PRICING)) {
    if (lower.includes(prefix)) return price
  }
  if (lower.includes("gpt-4")) return PRICING["gpt-4"] ?? [10, 30]
  if (lower.includes("claude")) return PRICING["claude-3-5-sonnet"] ?? [3, 15]
  return [1, 2]
}

/**
 * Estimate cost in USD from model name and token counts.
 */
export function estimateCostUsd(
  model: string,
  inputTokens: number,
  outputTokens: number
): number {
  const [inputPerM, outputPerM] = getPricing(model)
  const inputCost = (inputTokens / 1_000_000) * inputPerM
  const outputCost = (outputTokens / 1_000_000) * outputPerM
  return Math.round((inputCost + outputCost) * 1_000_000) / 1_000_000
}

export function toTokenUsage(
  inputTokens: number,
  outputTokens: number,
  model?: string
): TokenUsage {
  const total = inputTokens + outputTokens
  const estimatedCostUsd =
    model != null ? estimateCostUsd(model, inputTokens, outputTokens) : undefined
  return {
    inputTokens,
    outputTokens,
    totalTokens: total,
    estimatedCostUsd,
  }
}

export function aggregateUsage(
  byAgent: AgentUsageItem[]
): RunUsageSummary {
  let totalInput = 0
  let totalOutput = 0
  let totalCost = 0
  for (const a of byAgent) {
    totalInput += a.inputTokens
    totalOutput += a.outputTokens
    totalCost += a.estimatedCostUsd ?? 0
  }
  return {
    byAgent,
    totalInputTokens: totalInput,
    totalOutputTokens: totalOutput,
    totalTokens: totalInput + totalOutput,
    totalEstimatedCostUsd: Math.round(totalCost * 1_000_000) / 1_000_000,
  }
}
