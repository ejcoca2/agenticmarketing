import { Prisma } from "@/lib/generated/prisma"
import { prisma, dbAvailable, requireDb } from "@/lib/db"
import type { AgentId } from "@/lib/agents/config"
import type { OrchestrationPersistence } from "./types"
import type { OrchestrationRun, OrchestrationStep, RunStatus, StartRunInput } from "../types"

function toJsonValue(obj: Record<string, unknown>): Prisma.InputJsonValue {
  return JSON.parse(JSON.stringify(obj)) as Prisma.InputJsonValue
}

function mapStep(r: { id: string; runId: string; agentId: string; order: number; status: string; input: unknown; output: unknown; error: string | null; retryCount: number; createdAt: Date; completedAt: Date | null }): OrchestrationStep {
  return {
    id: r.id,
    runId: r.runId,
    agentId: r.agentId as AgentId,
    order: r.order,
    status: r.status as OrchestrationStep["status"],
    input: r.input as Record<string, unknown> | undefined,
    output: r.output as Record<string, unknown> | undefined,
    error: r.error ?? undefined,
    retryCount: r.retryCount,
    createdAt: r.createdAt,
    completedAt: r.completedAt ?? undefined,
  }
}

function mapRun(r: {
  id: string
  campaignId: string | null
  clientId: string | null
  orgId: string | null
  status: string
  agentIds: string[]
  priorInput: unknown
  mergedOutput: unknown
  currentStep: number
  maxRetries: number
  createdAt: Date
  updatedAt: Date
  completedAt: Date | null
  steps: Array<{ id: string; runId: string; agentId: string; order: number; status: string; input: unknown; output: unknown; error: string | null; retryCount: number; createdAt: Date; completedAt: Date | null }>
}): OrchestrationRun {
  return {
    id: r.id,
    campaignId: r.campaignId ?? undefined,
    clientId: r.clientId ?? undefined,
    orgId: r.orgId ?? undefined,
    status: r.status as RunStatus,
    agentIds: r.agentIds as AgentId[],
    priorInput: r.priorInput as Record<string, unknown> | undefined,
    mergedOutput: r.mergedOutput as Record<string, unknown> | undefined,
    currentStep: r.currentStep,
    maxRetries: r.maxRetries,
    createdAt: r.createdAt,
    updatedAt: r.updatedAt,
    completedAt: r.completedAt ?? undefined,
    steps: r.steps.map(mapStep),
  }
}

export const prismaPersistence: OrchestrationPersistence = {
  async createRun(input: StartRunInput): Promise<OrchestrationRun> {
    const db = requireDb("persist orchestration runs")
    const priorInput = toJsonValue({
      intake: input.intake,
      priorOutputs: input.priorOutputs ?? {},
    })
    const run = await db.run.create({
      data: {
        campaignId: input.campaignId ?? null,
        clientId: input.clientId ?? null,
        orgId: input.orgId ?? null,
        status: "pending",
        agentIds: input.agentIds,
        priorInput,
        currentStep: 0,
        maxRetries: input.maxRetries ?? 2,
        steps: {
          create: input.agentIds.map((agentId, order) => ({
            agentId,
            order,
            status: "pending",
          })),
        },
      },
      include: { steps: { orderBy: { order: "asc" } } },
    })
    return mapRun(run)
  },

  async getRun(runId: string): Promise<OrchestrationRun | null> {
    if (!dbAvailable || !prisma) return null
    const run = await prisma.run.findUnique({
      where: { id: runId },
      include: { steps: { orderBy: { order: "asc" } } },
    })
    return run ? mapRun(run) : null
  },

  async updateRunStatus(
    runId: string,
    status: RunStatus,
    mergedOutput?: Record<string, unknown>,
    currentStep?: number,
    completedAt?: Date
  ): Promise<void> {
    if (!dbAvailable || !prisma) return
    const data: Prisma.RunUpdateInput = { status }
    if (mergedOutput !== undefined) data.mergedOutput = toJsonValue(mergedOutput)
    if (currentStep !== undefined) data.currentStep = currentStep
    if (completedAt !== undefined) data.completedAt = completedAt
    await prisma.run.update({ where: { id: runId }, data })
  },

  async createStep(runId: string, agentId: AgentId, order: number): Promise<OrchestrationStep> {
    const db = requireDb()
    const step = await db.step.create({
      data: { runId, agentId, order, status: "pending" },
    })
    return mapStep(step)
  },

  async updateStepRunning(stepId: string): Promise<void> {
    if (!dbAvailable || !prisma) return
    await prisma.step.update({
      where: { id: stepId },
      data: { status: "running" },
    })
  },

  async updateStepSucceeded(stepId: string, output: Record<string, unknown>): Promise<void> {
    if (!dbAvailable || !prisma) return
    await prisma.step.update({
      where: { id: stepId },
      data: {
        status: "succeeded",
        output: toJsonValue(output),
        completedAt: new Date(),
      },
    })
  },

  async updateStepFailed(stepId: string, error: string): Promise<void> {
    if (!dbAvailable || !prisma) return
    await prisma.step.update({
      where: { id: stepId },
      data: { status: "failed", error, retryCount: { increment: 1 } },
    })
  },

  async updateStepExhausted(stepId: string): Promise<void> {
    if (!dbAvailable || !prisma) return
    await prisma.step.update({
      where: { id: stepId },
      data: { status: "exhausted" },
    })
  },

  async updateStepRetry(stepId: string): Promise<void> {
    if (!dbAvailable || !prisma) return
    await prisma.step.update({
      where: { id: stepId },
      data: { status: "pending", error: null },
    })
  },

  async getStepsForRun(runId: string): Promise<OrchestrationStep[]> {
    if (!dbAvailable || !prisma) return []
    const steps = await prisma.step.findMany({
      where: { runId },
      orderBy: { order: "asc" },
    })
    return steps.map(mapStep)
  },
}
