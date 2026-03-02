import type { OrchestrationRunner } from "./types"
import { InProcessRunner } from "./in-process"
import { prismaPersistence } from "../persistence"

export type { ExecutionOptions, OrchestrationRunner } from "./types"
export { InProcessRunner }

const defaultRunner: OrchestrationRunner = new InProcessRunner(prismaPersistence)

export function getOrchestrator(): OrchestrationRunner {
  return defaultRunner
}
