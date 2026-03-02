import { createCallerFactory } from "@/server/trpc/init"
import { appRouter } from "@/server/trpc/routers/_app"

const createCaller = createCallerFactory(appRouter)

// Use in Server Components and server actions — no HTTP round-trip.
export const serverTrpc = createCaller({})
