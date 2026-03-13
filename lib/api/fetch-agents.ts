/**
 * Shared client-side helper for calling POST /api/agents/run.
 * Used by both the intake form (initial generation) and the AI workspace (regeneration).
 * On non-OK response, throws an Error with message and optional failedAgentId (for retry UI).
 */
export async function fetchAgentsPipeline(
  body: Record<string, unknown>,
): Promise<Record<string, unknown>> {
  const res = await fetch("/api/agents/run", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  })
  const data = (await res.json()) as { error?: string; failedAgentId?: string; [k: string]: unknown }
  if (!res.ok) {
    const err = new Error(data.error ?? "Agent pipeline failed") as Error & { failedAgentId?: string }
    err.failedAgentId = data.failedAgentId
    throw err
  }
  if (data.error && typeof data.error === "string") {
    const err = new Error(data.error) as Error & { failedAgentId?: string }
    err.failedAgentId = data.failedAgentId
    throw err
  }
  return data
}
