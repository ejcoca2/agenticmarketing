import type { AgentId } from "@/lib/agents/config"
import type { OrchestrationRun, OrchestrationStep, RunStatus, StartRunInput } from "../types"

export interface OrchestrationPersistence {
  createRun(input: StartRunInput): Promise<OrchestrationRun>
  getRun(runId: string): Promise<OrchestrationRun | null>
  updateRunStatus(
    runId: string,
    status: RunStatus,
    mergedOutput?: Record<string, unknown>,
    currentStep?: number,
    completedAt?: Date
  ): Promise<void>
  createStep(runId: string, agentId: AgentId, order: number): Promise<OrchestrationStep>
  updateStepRunning(stepId: string): Promise<void>
  updateStepSucceeded(stepId: string, output: Record<string, unknown>): Promise<void>
  updateStepFailed(stepId: string, error: string): Promise<void>
  updateStepExhausted(stepId: string): Promise<void>
  updateStepRetry(stepId: string): Promise<void>
  getStepsForRun(runId: string): Promise<OrchestrationStep[]>
}
