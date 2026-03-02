import type { RunStatus, StepStatus } from "./types"

export const RUN_TRANSITIONS: Record<RunStatus, RunStatus[]> = {
  pending: ["running"],
  running: ["completed", "failed", "canceled"],
  completed: [],
  failed: ["running"],
  canceled: [],
}

export const STEP_TRANSITIONS: Record<StepStatus, StepStatus[]> = {
  pending: ["running"],
  running: ["succeeded", "failed"],
  succeeded: [],
  failed: ["pending", "exhausted"],
  exhausted: [],
}

export function canTransitionRun(from: RunStatus, to: RunStatus): boolean {
  return RUN_TRANSITIONS[from]?.includes(to) ?? false
}

export function canTransitionStep(from: StepStatus, to: StepStatus): boolean {
  return STEP_TRANSITIONS[from]?.includes(to) ?? false
}
