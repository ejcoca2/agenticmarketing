import type { AgentId } from "@/lib/agents/config"

/** Run (orchestration) status */
export type RunStatus = "pending" | "running" | "completed" | "failed" | "canceled"

/** Step (agent) status */
export type StepStatus = "pending" | "running" | "succeeded" | "failed" | "exhausted"

/** A single step in a run */
export interface OrchestrationStep {
  id: string
  runId: string
  agentId: AgentId
  order: number
  status: StepStatus
  input?: Record<string, unknown>
  output?: Record<string, unknown>
  error?: string
  retryCount: number
  createdAt: Date
  completedAt?: Date
}

/** A run (orchestration) */
export interface OrchestrationRun {
  id: string
  campaignId?: string
  clientId?: string
  orgId?: string
  status: RunStatus
  agentIds: AgentId[]
  priorInput?: Record<string, unknown>
  mergedOutput?: Record<string, unknown>
  currentStep: number
  maxRetries: number
  createdAt: Date
  updatedAt: Date
  completedAt?: Date
  steps: OrchestrationStep[]
}

/** Input to start a run */
export interface StartRunInput {
  campaignId?: string
  clientId?: string
  orgId?: string
  agentIds: AgentId[]
  intake: Record<string, unknown>
  priorOutputs?: Record<string, unknown>
  maxRetries?: number
}

/** Result of starting a run */
export interface StartRunResult {
  runId: string
  status: RunStatus
}
