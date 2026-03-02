export type AgentResult<T> =
  | { success: true; data: T }
  | { success: false; error: string }
