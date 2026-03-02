/**
 * Shared client-side helper for calling POST /api/agents/run.
 * Used by both the intake form (initial generation) and the AI workspace (regeneration).
 */
export async function fetchAgentsPipeline(
  body: Record<string, unknown>,
): Promise<Record<string, unknown>> {
  const res = await fetch("/api/agents/run", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  })
  const data = await res.json()
  if (!res.ok) throw new Error(data.error ?? "Agent pipeline failed")
  return data
}
