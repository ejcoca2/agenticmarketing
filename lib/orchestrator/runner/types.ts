import type OpenAI from "openai"
import type { OrchestrationRun, StartRunInput } from "../types"

export interface ExecutionOptions {
  openai: OpenAI
}

export interface OrchestrationRunner {
  startRun(input: StartRunInput, options: ExecutionOptions): Promise<{ runId: string; status: OrchestrationRun["status"] }>
  executeRun(runId: string, options: ExecutionOptions): Promise<OrchestrationRun>
  retryStep(runId: string, stepId: string, options: ExecutionOptions): Promise<OrchestrationRun>
  cancelRun(runId: string): Promise<void>
}
