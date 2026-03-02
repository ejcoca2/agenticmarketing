import { PrismaClient } from "@/lib/generated/prisma"
import { PrismaPg } from "@prisma/adapter-pg"

const connectionString = process.env.DATABASE_URL

function createPrismaClient(): PrismaClient | null {
  if (!connectionString) return null

  try {
    const adapter = new PrismaPg({ connectionString })
    return new PrismaClient({ adapter })
  } catch {
    return null
  }
}

const globalForPrisma = globalThis as unknown as { prisma: PrismaClient | null | undefined }

export const prisma = globalForPrisma.prisma ?? createPrismaClient()
if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = prisma

/** True when DATABASE_URL is set and Prisma client is available */
export const dbAvailable = prisma !== null

/**
 * Throws if database is not available. Returns prisma client for mutations that require persistence.
 * @param operation - Optional context for error message, e.g. "persist campaigns"
 */
export function requireDb(operation?: string): NonNullable<typeof prisma> {
  if (!dbAvailable || !prisma) {
    const msg = operation
      ? `Database not configured. Set DATABASE_URL to ${operation}.`
      : "Database not configured."
    throw new Error(msg)
  }
  return prisma
}
