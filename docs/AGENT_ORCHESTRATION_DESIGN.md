# Agent Orchestration Architecture

## Current State

- **pipeline.ts** – Runs 9 agents sequentially in memory; stops on first failure; no persistence.
- **run-single-agent.ts** – Runs single or partial sequences with prior outputs; no persistence, no retry.
- **AgentRun** (Prisma) – Table exists but is **not used** by the API.

## Target Architecture

### Constraints

- Works inside Next.js initially (API routes, server actions)
- Later scalable to LangGraph or Temporal
- Structured step execution
- Retry per step
- Persist step state
- Store JSON outputs per agent

---

## 1. State Machine Design

### Run (Orchestration) States

```
                    ┌─────────────────┐
                    │     PENDING     │
                    └────────┬────────┘
                             │ start
                             ▼
                    ┌─────────────────┐
                    │     RUNNING     │◄──────────────┐
                    └────────┬────────┘              │ retry
                             │                        │
              ┌──────────────┼──────────────┐        │
              │              │              │        │
              ▼              ▼              ▼        │
     ┌────────────┐  ┌────────────┐  ┌────────────┐  │
     │  COMPLETED │  │   FAILED   │  │  CANCELED  │  │
     └────────────┘  └─────┬──────┘  └────────────┘  │
                           │                          │
                           │ retry (new run)          │
                           └──────────────────────────┘
```

### Step (Agent) States

```
     ┌────────────┐
     │   PENDING  │
     └─────┬──────┘
           │ execute
           ▼
     ┌────────────┐     success     ┌────────────┐
     │   RUNNING  │────────────────►│  SUCCEEDED │
     └─────┬──────┘                 └────────────┘
           │
           │ error
           ▼
     ┌────────────┐     retry       ┌────────────┐
     │   FAILED   │────────────────►│   PENDING  │
     └────────────┘                 └────────────┘
           │
           │ max retries
           ▼
     ┌────────────┐
     │  EXHAUSTED │
     └────────────┘
```

### Transitions

| From     | To        | Trigger                    |
|----------|-----------|----------------------------|
| PENDING  | RUNNING   | `start()`                  |
| RUNNING  | COMPLETED | All steps succeeded        |
| RUNNING  | FAILED    | Step failed, no retry left |
| RUNNING  | CANCELED  | `cancel()`                 |
| FAILED   | RUNNING   | `retry()` (resume from failed step) |

---

## 2. Execution Model

### Phases

1. **Create** – Create `Run` + `Step` records (all PENDING).
2. **Execute** – Process steps in order; each step:
   - Update step → RUNNING
   - Call agent
   - On success: persist output, update step → SUCCEEDED, merge into prior, continue
   - On failure: update step → FAILED, persist error; if retries left → retry; else → Run FAILED
3. **Complete** – When all steps succeed, update Run → COMPLETED, return merged output.

### Execution Modes

| Mode       | Where it runs        | Use case                    |
|------------|----------------------|-----------------------------|
| In-process | Next.js API route    | MVP, single-tenant, sync    |
| LangGraph  | Separate service     | Complex graphs, branching   |
| Temporal   | Temporal workers     | Long-running, durable, async|

### Abstraction Layer

```
┌─────────────────────────────────────────────────────────┐
│                    Orchestrator API                      │
│  startRun() | getRun() | retryStep() | cancelRun()       │
└─────────────────────────────┬───────────────────────────┘
                               │
         ┌─────────────────────┼─────────────────────┐
         ▼                     ▼                     ▼
┌─────────────────┐  ┌─────────────────┐  ┌─────────────────┐
│ InProcessRunner │  │ LangGraphRunner │  │ TemporalRunner │
│ (Next.js)       │  │ (future)        │  │ (future)       │
└─────────────────┘  └─────────────────┘  └─────────────────┘
```

---

## 3. Folder Structure

```
lib/
├── orchestrator/
│   ├── index.ts                 # Public API
│   ├── types.ts                 # Shared interfaces
│   ├── state-machine.ts         # Run/Step state transitions
│   │
│   ├── pipeline.ts              # (existing) Full pipeline logic
│   ├── run-single-agent.ts      # (existing) Single/sequence agent execution
│   │
│   ├── runner/
│   │   ├── index.ts             # Runner factory / dispatcher
│   │   ├── in-process.ts        # Next.js in-process runner
│   │   └── types.ts             # Runner-specific types
│   │
│   ├── persistence/
│   │   ├── index.ts             # Persistence interface
│   │   └── prisma.ts            # Prisma implementation
│   │
│   └── graph/                   # (future) LangGraph
│       └── campaign-graph.ts
│
├── agents/                      # (existing) Agent implementations
│   └── ...
│
prisma/
├── schema.prisma                # Run, Step (or extend AgentRun)
```

### Schema Additions (conceptual)

```prisma
model Run {
  id          String   @id @default(cuid())
  campaignId  String?
  campaign    Campaign? @relation(...)
  orgId       String?
  status      String   @default("pending")  // pending | running | completed | failed | canceled
  agentIds    String[] // ordered list
  priorInput  Json?    // snapshot at start
  mergedOutput Json?   // final merged result when completed
  currentStep Int      @default(0)  // index into agentIds
  maxRetries  Int      @default(2)
  createdAt   DateTime @default(now())
  updatedAt   DateTime @updatedAt
  completedAt DateTime?
  steps       Step[]
}

model Step {
  id        String   @id @default(cuid())
  runId     String
  run       Run      @relation(...)
  agentId   String
  order     Int      // 0, 1, 2, ...
  status    String   @default("pending")  // pending | running | succeeded | failed | exhausted
  input     Json?    // prior at step start
  output    Json?    // agent output on success
  error     String?  // on failure
  retryCount Int     @default(0)
  createdAt DateTime @default(now())
  completedAt DateTime?
}
```

---

## 4. TypeScript Interfaces

### Core Types

```typescript
// lib/orchestrator/types.ts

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

/** Options for execution */
export interface ExecutionOptions {
  openai: OpenAI
  persist?: boolean  // whether to persist steps (default true when campaignId set)
}
```

### Persistence Interface

```typescript
// lib/orchestrator/persistence/types.ts

export interface OrchestrationPersistence {
  createRun(input: StartRunInput): Promise<OrchestrationRun>
  getRun(runId: string): Promise<OrchestrationRun | null>
  updateRunStatus(runId: string, status: RunStatus, mergedOutput?: Record<string, unknown>): Promise<void>
  createStep(runId: string, agentId: AgentId, order: number): Promise<OrchestrationStep>
  updateStepRunning(stepId: string): Promise<void>
  updateStepSucceeded(stepId: string, output: Record<string, unknown>): Promise<void>
  updateStepFailed(stepId: string, error: string): Promise<void>
  getStepsForRun(runId: string): Promise<OrchestrationStep[]>
}
```

### Runner Interface

```typescript
// lib/orchestrator/runner/types.ts

export interface OrchestrationRunner {
  /** Start a run; returns immediately with runId. Execution may be async. */
  startRun(input: StartRunInput, options: ExecutionOptions): Promise<StartRunResult>

  /** Execute run to completion (blocking). For in-process / sync flows. */
  executeRun(runId: string, options: ExecutionOptions): Promise<OrchestrationRun>

  /** Retry from a failed step */
  retryStep(runId: string, stepId: string, options: ExecutionOptions): Promise<OrchestrationRun>

  /** Cancel a running run */
  cancelRun(runId: string): Promise<void>
}
```

### State Machine

```typescript
// lib/orchestrator/state-machine.ts

export const RUN_TRANSITIONS: Record<RunStatus, RunStatus[]> = {
  pending: ["running"],
  running: ["completed", "failed", "canceled"],
  completed: [],
  failed: ["running"],  // via retry
  canceled: [],
}

export const STEP_TRANSITIONS: Record<StepStatus, StepStatus[]> = {
  pending: ["running"],
  running: ["succeeded", "failed"],
  succeeded: [],
  failed: ["pending", "exhausted"],  // retry -> pending; max retries -> exhausted
  exhausted: [],
}

export function canTransitionRun(from: RunStatus, to: RunStatus): boolean {
  return RUN_TRANSITIONS[from]?.includes(to) ?? false
}

export function canTransitionStep(from: StepStatus, to: StepStatus): boolean {
  return STEP_TRANSITIONS[from]?.includes(to) ?? false
}
```

### In-Process Runner (Example)

```typescript
// lib/orchestrator/runner/in-process.ts

export class InProcessRunner implements OrchestrationRunner {
  constructor(private persistence: OrchestrationPersistence) {}

  async startRun(input: StartRunInput, options: ExecutionOptions): Promise<StartRunResult> {
    const run = await this.persistence.createRun(input)
    // Fire-and-forget or await based on sync vs async
    this.executeRun(run.id, options).catch(console.error)
    return { runId: run.id, status: run.status }
  }

  async executeRun(runId: string, options: ExecutionOptions): Promise<OrchestrationRun> {
    const run = await this.persistence.getRun(runId)
    if (!run || run.status !== "pending" && run.status !== "running") {
      throw new Error(`Run ${runId} not executable`)
    }

    await this.persistence.updateRunStatus(runId, "running")
    const { intake, priorOutputs } = run.priorInput as { intake: Intake; priorOutputs?: Record<string, unknown> }
    let prior = buildPriorFromDraft(priorOutputs ?? {})

    for (let i = run.currentStep; i < run.agentIds.length; i++) {
      const agentId = run.agentIds[i]
      const step = await this.persistence.createStep(runId, agentId, i)
      await this.persistence.updateStepRunning(step.id)

      let lastError: string | null = null
      for (let attempt = 0; attempt <= run.maxRetries; attempt++) {
        try {
          const out = await runSingleAgent(agentId, intake, prior, options.openai)
          if (!out.success) throw new Error(out.error)
          await this.persistence.updateStepSucceeded(step.id, out.data)
          prior = mergeAgentOutput(prior, agentId, out.data)
          break
        } catch (e) {
          lastError = e instanceof Error ? e.message : String(e)
          await this.persistence.updateStepFailed(step.id, lastError)
          if (attempt === run.maxRetries) {
            await this.persistence.updateRunStatus(runId, "failed")
            throw new Error(lastError)
          }
        }
      }
    }

    await this.persistence.updateRunStatus(runId, "completed", prior)
    return this.persistence.getRun(runId)!
  }

  async retryStep(runId: string, stepId: string, options: ExecutionOptions): Promise<OrchestrationRun> {
    // Reset step to pending, then executeRun from that step
    // ...
  }

  async cancelRun(runId: string): Promise<void> {
    await this.persistence.updateRunStatus(runId, "canceled")
  }
}
```

---

## 5. Migration Path

### Phase 1 (Next.js only)

1. Add `Run` and `Step` tables (or extend `AgentRun` with `runId`, `order`, `retryCount`).
2. Implement `OrchestrationPersistence` with Prisma.
3. Implement `InProcessRunner` that persists each step.
4. Wire API route to use `InProcessRunner` when `campaignId` is present.
5. Add retry logic per step (configurable `maxRetries`).

### Phase 2 (Optional async)

1. Add background job (e.g. Inngest, Trigger.dev) to run `executeRun` async.
2. `startRun` returns immediately; client polls or uses SSE for status.

### Phase 3 (LangGraph / Temporal)

1. Implement `LangGraphRunner` or `TemporalRunner` with same `OrchestrationRunner` interface.
2. Swap runner via env or config.
3. Reuse persistence layer; LangGraph/Temporal handle retries and durability.

---

## 6. Summary

| Requirement        | Approach                                           |
|--------------------|----------------------------------------------------|
| Next.js initially  | In-process runner in API route                     |
| LangGraph/Temporal | Same interfaces; swap runner implementation        |
| Structured steps   | `Run` + `Step` with `order`                        |
| Retry per step     | `retryCount`, `maxRetries`; loop in runner         |
| Persist state      | `OrchestrationPersistence` + Prisma               |
| JSON outputs       | `Step.output` (Json), `Run.mergedOutput` (Json)   |
