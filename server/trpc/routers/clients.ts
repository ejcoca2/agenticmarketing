import { z } from "zod"
import { router, publicProcedure } from "../init"
import {
  getClients,
  getClient,
  getClientCampaigns,
  getClientStaff,
  getClientActivity,
} from "@/lib/db/queries"
import { requireDb } from "@/lib/db"

const createClientSchema = z.object({
  name: z.string().min(1),
  industry: z.string().min(1),
  contactEmail: z.string().optional(),
  website: z.string().optional(),
})

export const clientsRouter = router({
  getAll: publicProcedure.query(() => getClients()),

  create: publicProcedure
    .input(createClientSchema)
    .mutation(async ({ input }) => {
      const prisma = requireDb("add clients")

      const org = await prisma.organization.findFirst()
      if (!org) {
        throw new Error("No organization found. Run the seed: pnpm db:seed")
      }

      const client = await prisma.client.create({
        data: {
          orgId: org.id,
          name: input.name,
          industry: input.industry,
          contactEmail: input.contactEmail ?? null,
          website: input.website ?? null,
          status: "active",
        },
      })

      return client
    }),

  getById: publicProcedure
    .input(z.object({ id: z.string() }))
    .query(({ input }) => getClient(input.id)),

  getCampaigns: publicProcedure
    .input(z.object({ clientId: z.string() }))
    .query(({ input }) => getClientCampaigns(input.clientId)),

  getStaff: publicProcedure
    .input(z.object({ clientId: z.string() }))
    .query(({ input }) => getClientStaff(input.clientId)),

  getActivity: publicProcedure
    .input(z.object({ clientId: z.string() }))
    .query(({ input }) => getClientActivity(input.clientId)),
})
