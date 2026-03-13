import type OpenAI from "openai"
import type { Intake } from "@/lib/schemas/campaign"
import { runSingleAgent, buildPriorFromDraft, mergeAgentOutput } from "../run-single-agent"
import type { OrchestrationPersistence } from "../persistence"
import type { OrchestrationRun, StartRunInput } from "../types"
import type { ExecutionOptions } from "./types"

export class InProcessRunner {
  constructor(private persistence: OrchestrationPersistence) {}

  async startRun(input: StartRunInput, options: ExecutionOptions): Promise<{ runId: string; status: OrchestrationRun["status"] }> {
    const run = await this.persistence.createRun(input)
    return { runId: run.id, status: run.status }
  }

  async executeRun(runId: string, options: ExecutionOptions): Promise<OrchestrationRun> {
    const run = await this.persistence.getRun(runId)
    if (!run) throw new Error(`Run ${runId} not found`)
    if (run.status !== "pending" && run.status !== "running") {
      throw new Error(`Run ${runId} is not executable (status: ${run.status})`)
    }

    const priorInput = run.priorInput as { intake?: Record<string, unknown>; priorOutputs?: Record<string, unknown> } | undefined
    let intake = (priorInput?.intake ?? run.priorInput) as Intake
    if (run.clientId) {
      intake = { ...intake, clientId: run.clientId } as Intake
    }
    let prior = buildPriorFromDraft((priorInput?.priorOutputs ?? priorInput ?? {}) as Record<string, unknown>)

    await this.persistence.updateRunStatus(runId, "running", undefined, run.currentStep)

    const steps = await this.persistence.getStepsForRun(runId)
    const stepsByOrder = new Map(steps.map((s) => [s.order, s]))

    for (let i = run.currentStep; i < run.agentIds.length; i++) {
      const agentId = run.agentIds[i] as import("@/lib/agents/config").AgentId
      const step = stepsByOrder.get(i)
      if (!step) throw new Error(`Step for order ${i} not found`)

      await this.persistence.updateStepRunning(step.id)
      let lastError: string | null = null
      let succeeded = false

      for (let attempt = 0; attempt <= run.maxRetries; attempt++) {
        try {
          const out = await runSingleAgent(agentId, intake, prior, options.openai, options.anthropic)
          if (!out.success) throw new Error(out.error)
          await this.persistence.updateStepSucceeded(step.id, out.data)
          prior = mergeAgentOutput(prior, agentId, out.data)
          succeeded = true
          break
        } catch (e) {
          lastError = e instanceof Error ? e.message : String(e)
          await this.persistence.updateStepFailed(step.id, lastError)
          if (attempt < run.maxRetries) {
            await this.persistence.updateStepRetry(step.id)
          } else {
            await this.persistence.updateStepExhausted(step.id)
          }
        }
      }

      if (!succeeded) {
        await this.persistence.updateRunStatus(runId, "failed", undefined, i, new Date())
        throw new Error(lastError ?? "Step failed")
      }

      await this.persistence.updateRunStatus(runId, "running", undefined, i + 1)
    }

    const mergedAsRecord = prior as unknown as Record<string, unknown>
    await this.persistence.updateRunStatus(runId, "completed", mergedAsRecord, run.agentIds.length, new Date())

    const updated = await this.persistence.getRun(runId)
    if (!updated) throw new Error(`Run ${runId} not found after completion`)
    return updated
  }

  async retryStep(runId: string, stepId: string, options: ExecutionOptions): Promise<OrchestrationRun> {
    const run = await this.persistence.getRun(runId)
    if (!run) throw new Error(`Run ${runId} not found`)
    if (run.status !== "failed") throw new Error(`Run ${runId} is not failed (status: ${run.status})`)

    const steps = await this.persistence.getStepsForRun(runId)
    const step = steps.find((s) => s.id === stepId)
    if (!step) throw new Error(`Step ${stepId} not found`)
    if (step.status !== "failed" && step.status !== "exhausted") {
      throw new Error(`Step ${stepId} cannot be retried (status: ${step.status})`)
    }

    await this.persistence.updateStepRetry(stepId)
    await this.persistence.updateRunStatus(runId, "running", undefined, step.order)

    return this.executeRun(runId, options)
  }

  async cancelRun(runId: string): Promise<void> {
    await this.persistence.updateRunStatus(runId, "canceled", undefined, undefined, new Date())
  }
}
