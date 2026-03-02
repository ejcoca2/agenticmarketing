import { router, publicProcedure } from "../init"
import { getAssets } from "@/lib/db/queries"

export const assetsRouter = router({
  getAll: publicProcedure.query(() => getAssets()),
})
