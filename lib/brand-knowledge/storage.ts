import { prisma, dbAvailable, requireDb } from "@/lib/db"
import { brandProfileSchema, type BrandProfile } from "./schema"

const PROFILE_TYPE = "profile"

export async function getBrandProfile(clientId: string): Promise<BrandProfile | null> {
  if (!dbAvailable || !prisma) return null

  const row = await prisma.brandKnowledge.findUnique({
    where: { clientId_type: { clientId, type: PROFILE_TYPE } },
  })

  if (!row?.content) return null

  const parsed = brandProfileSchema.safeParse(row.content)
  return parsed.success ? parsed.data : null
}

export async function upsertBrandProfile(
  clientId: string,
  profile: Partial<BrandProfile> & { name: string }
): Promise<BrandProfile> {
  const db = requireDb("persist brand profiles")

  const existing = await getBrandProfile(clientId)
  const base = existing ?? { name: profile.name, tone: ["professional"], version: 1 }
  const merged: BrandProfile = {
    ...base,
    ...profile,
    version: (base.version ?? 1) + (existing ? 1 : 0),
    updatedAt: new Date().toISOString(),
  }

  const validated = brandProfileSchema.parse(merged)

  await db.brandKnowledge.upsert({
    where: { clientId_type: { clientId, type: PROFILE_TYPE } },
    create: {
      clientId,
      type: PROFILE_TYPE,
      content: validated as object,
    },
    update: {
      content: validated as object,
      updatedAt: new Date(),
    },
  })

  return validated
}
