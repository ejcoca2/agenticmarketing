import { z } from "zod"
import { router, publicProcedure } from "../init"
import { getCampaigns, getCampaign } from "@/lib/db/queries"
import { requireDb } from "@/lib/db"

const createCampaignSchema = z.object({
  clientId: z.string(),
  name: z.string().min(1),
  intake: z.record(z.string(), z.unknown()),
  platforms: z.array(z.string()),
  budget: z.string().optional(),
  strategy: z.record(z.string(), z.unknown()),
  copy: z.record(z.string(), z.unknown()),
  creatives: z.record(z.string(), z.unknown()).optional(),
  review: z.record(z.string(), z.unknown()).nullish(),
})

const updateCampaignSchema = z.object({
  id: z.string(),
  name: z.string().min(1).optional(),
  status: z.enum(["draft", "scheduled", "active", "completed", "paused"]).optional(),
  intake: z.record(z.string(), z.unknown()).optional(),
  strategy: z.record(z.string(), z.unknown()).optional(),
  copy: z.record(z.string(), z.unknown()).optional(),
  creatives: z.record(z.string(), z.unknown()).optional(),
  review: z.record(z.string(), z.unknown()).nullish(),
  schedule: z.object({ startDate: z.string(), endDate: z.string() }).optional(),
})

export const campaignsRouter = router({
  getAll: publicProcedure.query(() => getCampaigns()),

  getById: publicProcedure
    .input(z.object({ id: z.string() }))
    .query(({ input }) => getCampaign(input.id)),

  create: publicProcedure
    .input(createCampaignSchema)
    .mutation(async ({ input }) => {
      const prisma = requireDb("persist campaigns")

      const campaign = await prisma.campaign.create({
        data: {
          clientId: input.clientId,
          name: input.name,
          status: "draft",
          platforms: input.platforms,
          budget: input.budget ?? "$0",
          aiAgents: ["Strategist", "Copywriter", "Brand Guardian"],
          aiGenerated: true,
          intake: input.intake as object,
          strategy: input.strategy as object,
          copy: input.copy as object,
          creatives: (input.creatives ?? {}) as object,
          review: (input.review ?? undefined) as object | undefined,
        },
      })

      return campaign
    }),

  update: publicProcedure
    .input(updateCampaignSchema)
    .mutation(async ({ input }) => {
      const prisma = requireDb("persist campaigns")

      const { id, ...data } = input
      const campaign = await prisma.campaign.update({
        where: { id },
        data: {
          ...(data.name && { name: data.name }),
          ...(data.status && { status: data.status }),
          ...(data.intake && { intake: data.intake as object }),
          ...(data.strategy && { strategy: data.strategy as object }),
          ...(data.copy && { copy: data.copy as object }),
          ...(data.creatives && { creatives: data.creatives as object }),
          ...(data.review && { review: data.review as object }),
          ...(data.schedule && { schedule: data.schedule as object }),
        },
      })

      return campaign
    }),
})
