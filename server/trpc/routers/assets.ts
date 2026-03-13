import { z } from "zod"
import { router, publicProcedure } from "../init"
import {
  getAssets,
  getAssetsByClientId,
  searchAssets,
  getAssetsForReuse,
  type SearchAssetsFilters,
  type GetAssetsForReuseFilters,
} from "@/lib/db/queries"
import { requireDb } from "@/lib/db"

const scopeSchema = z.enum(["public", "client", "common"])

const createFromConceptSchema = z.object({
  campaignId: z.string(),
  clientId: z.string(),
  name: z.string().min(1),
  type: z.enum(["image", "video"]),
  thumbnailUrl: z.string().min(1),
  imageUrl: z.string().optional(),
  size: z.string().optional(),
  conceptId: z.string().optional(),
  promptHash: z.string().optional(),
  platform: z.array(z.string()).optional(),
  tags: z.array(z.string()).optional(),
  brandProfileId: z.string().optional(),
})

const searchAssetsSchema = z.object({
  orgId: z.string(),
  clientId: z.string().optional(),
  brandProfileId: z.string().optional(),
  tags: z.array(z.string()).optional(),
  scope: scopeSchema.optional(),
  platform: z.string().optional(),
})

const getForReuseSchema = z.object({
  orgId: z.string(),
  clientId: z.string().optional(),
  campaignId: z.string().optional(),
  brandProfileId: z.string().optional(),
  tags: z.array(z.string()).optional(),
  platform: z.string().optional(),
})

/** Only system/Modern Tech can create public assets. Set ALLOW_PUBLIC_ASSET_CREATE=true for that context. */
function mayCreatePublicAsset(): boolean {
  return (process.env.ALLOW_PUBLIC_ASSET_CREATE ?? "").toLowerCase() === "true"
}

export const assetsRouter = router({
  /** All assets (no filter), or assets for a specific client when clientId is provided. */
  getAll: publicProcedure
    .input(z.object({ clientId: z.string().optional() }).optional())
    .query(async ({ input }) => {
      if (input?.clientId) return getAssetsByClientId(input.clientId)
      return getAssets()
    }),

  /** Search assets by org, client, brand, tags, scope, platform. */
  search: publicProcedure
    .input(searchAssetsSchema)
    .query(async ({ input }) => searchAssets(input as SearchAssetsFilters)),

  /** List assets available for reuse: public + client's private, with optional filters. */
  getForReuse: publicProcedure
    .input(getForReuseSchema)
    .query(async ({ input }) => getAssetsForReuse(input as GetAssetsForReuseFilters)),

  /** Create an asset from an AI-generated concept and optionally link to campaign. Always private (client) unless ALLOW_PUBLIC_ASSET_CREATE. */
  createFromConcept: publicProcedure
    .input(createFromConceptSchema)
    .mutation(async ({ input }) => {
      const prisma = requireDb("create asset from concept")
      const campaign = await prisma.campaign.findUnique({
        where: { id: input.campaignId },
        include: { client: true },
      })
      if (!campaign) throw new Error("Campaign not found")
      const orgId = campaign.client.orgId
      const scope: "client" | "public" = "client"
      const asset = await prisma.asset.create({
        data: {
          name: input.name,
          type: input.type,
          scope,
          orgId,
          clientId: input.clientId,
          campaignId: input.campaignId,
          conceptId: input.conceptId ?? undefined,
          promptHash: input.promptHash ?? undefined,
          thumbnailUrl: input.thumbnailUrl,
          imageUrl: input.imageUrl ?? input.thumbnailUrl,
          createdBy: "AI",
          size: input.size ?? "Generated",
          platform: input.platform ?? [],
          tags: input.tags ?? [],
          brandProfileId: input.brandProfileId ?? undefined,
          campaigns: { connect: { id: input.campaignId } },
        },
      })
      return asset
    }),

  /** Link an existing asset to a campaign (reuse). */
  linkToCampaign: publicProcedure
    .input(z.object({ assetId: z.string(), campaignId: z.string() }))
    .mutation(async ({ input }) => {
      const prisma = requireDb("link asset to campaign")
      await prisma.asset.update({
        where: { id: input.assetId },
        data: { campaigns: { connect: { id: input.campaignId } } },
      })
      return { ok: true }
    }),
})
