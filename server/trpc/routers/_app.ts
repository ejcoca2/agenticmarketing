import { router } from "../init"
import { clientsRouter } from "./clients"
import { campaignsRouter } from "./campaigns"
import { dashboardRouter } from "./dashboard"
import { assetsRouter } from "./assets"

export const appRouter = router({
  clients:   clientsRouter,
  campaigns: campaignsRouter,
  dashboard: dashboardRouter,
  assets:    assetsRouter,
})

export type AppRouter = typeof appRouter
