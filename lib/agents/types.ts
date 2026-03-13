import type { TokenUsage } from "./usage"

export type AgentResult<T> =
  | { success: true; data: T; usage?: TokenUsage }
  | { success: false; error: string }
