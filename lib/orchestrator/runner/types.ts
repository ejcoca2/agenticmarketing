import type OpenAI from "openai"
import type { OrchestrationRun, StartRunInput } from "../types"

export interface ExecutionOptions {
  openai: OpenAI
  anthropic?: import("@anthropic-ai/sdk").default
}

export interface OrchestrationRunner {
  startRun(input: StartRunInput, options: ExecutionOptions): Promise<{ runId: string; status: OrchestrationRun["status"] }>
  executeRun(runId: string, options: ExecutionOptions): Promise<OrchestrationRun>
  retryStep(runId: string, stepId: string, options: ExecutionOptions): Promise<OrchestrationRun>
  cancelRun(runId: string): Promise<void>
}
