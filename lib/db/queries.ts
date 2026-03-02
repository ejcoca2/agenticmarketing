/**
 * Data layer: uses Prisma when DATABASE_URL is set, else falls back to lib/data.
 * tRPC routers import from here.
 */

import { prisma, dbAvailable } from "@/lib/db"
import * as mock from "@/lib/data"
import type { Client, ClientCampaign, ClientStaffMember, ActivityLogEntry, Campaign } from "@/lib/data"

// ─── Clients ─────────────────────────────────────────────────────────────────

export async function getClients(): Promise<Client[]> {
  if (!dbAvailable || !prisma) return mock.clients

  const rows = await prisma.client.findMany({
    orderBy: { name: "asc" },
  })

  return rows.map((r) => ({
    id: r.id,
    name: r.name,
    industry: r.industry,
    activeCampaigns: r.activeCampaigns,
    lastActivity: r.lastActivity ?? "",
    status: r.status as Client["status"],
    website: r.website ?? "",
    contactEmail: r.contactEmail ?? "",
    monthlyBudget: r.monthlyBudget ?? "",
    joinedDate: r.joinedDate ?? "",
  }))
}

export async function getClient(id: string): Promise<Client | null> {
  if (!dbAvailable || !prisma) return mock.getClient(id) ?? null

  const row = await prisma.client.findUnique({ where: { id } })
  if (!row) return null

  return {
    id: row.id,
    name: row.name,
    industry: row.industry,
    activeCampaigns: row.activeCampaigns,
    lastActivity: row.lastActivity ?? "",
    status: row.status as Client["status"],
    website: row.website ?? "",
    contactEmail: row.contactEmail ?? "",
    monthlyBudget: row.monthlyBudget ?? "",
    joinedDate: row.joinedDate ?? "",
  }
}

// ─── Client campaigns, staff, activity ───────────────────────────────────────

export async function getClientCampaigns(clientId: string): Promise<ClientCampaign[]> {
  if (!dbAvailable || !prisma) return mock.getClientCampaigns(clientId)

  const rows = await prisma.campaign.findMany({
    where: { clientId },
    orderBy: { createdAt: "desc" },
  })

  return rows.map((r) => ({
    id: r.id,
    clientId: r.clientId,
    name: r.name,
    status: r.status as ClientCampaign["status"],
    platforms: r.platforms,
    budget: r.budget,
    created: r.createdAt.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" }),
    aiAgents: r.aiAgents,
    results: r.metrics as ClientCampaign["results"] | undefined,
  }))
}

export async function getClientStaff(clientId: string): Promise<ClientStaffMember[]> {
  if (!dbAvailable || !prisma) return mock.getClientStaff(clientId)

  const rows = await prisma.clientStaff.findMany({
    where: { clientId },
  })

  return rows.map((r) => ({
    id: r.id,
    clientId: r.clientId,
    name: r.name,
    role: r.role,
    email: r.email,
    avatar: r.avatar ?? r.name.split(" ").map((n) => n[0]).join("").slice(0, 2),
  }))
}

export async function getClientActivity(clientId: string): Promise<ActivityLogEntry[]> {
  if (!dbAvailable || !prisma) return mock.getClientActivity(clientId)

  const rows = await prisma.activityLog.findMany({
    where: { clientId },
    orderBy: { createdAt: "desc" },
    take: 20,
  })

  return rows.map((r) => ({
    id: r.id,
    clientId: r.clientId,
    type: r.type as ActivityLogEntry["type"],
    action: r.action,
    description: r.description ?? "",
    timestamp: r.timestamp,
    user: r.user,
  }))
}

// ─── Campaigns (global list + detail) ────────────────────────────────────────

function mapCampaign(r: {
  id: string
  clientId: string
  name: string
  client: { name: string }
  status: string
  platforms: string[]
  budget: string
  createdAt: Date
  aiAgents: string[]
  intake: unknown
  schedule: unknown
  metrics: unknown
  strategy: unknown
  copy: unknown
  creatives: unknown
  review: unknown
  aiGenerated: boolean
}): Campaign {
  return {
    id: r.id,
    name: r.name,
    client: r.client.name,
    clientId: r.clientId,
    status: r.status as Campaign["status"],
    platforms: r.platforms,
    budget: r.budget,
    created: r.createdAt.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" }),
    aiAgents: r.aiAgents,
    aiGenerated: r.aiGenerated,
    intake: r.intake as Campaign["intake"],
    schedule: r.schedule as Campaign["schedule"],
    metrics: r.metrics as Campaign["metrics"],
    strategy: r.strategy as Campaign["strategy"],
    copy: r.copy as Campaign["copy"],
    creatives: r.creatives as Campaign["creatives"],
    review: r.review as Campaign["review"],
  }
}

export async function getCampaigns(): Promise<Campaign[]> {
  if (!dbAvailable || !prisma) return mock.campaigns

  const rows = await prisma.campaign.findMany({
    include: { client: true },
    orderBy: { createdAt: "desc" },
  })

  return rows.map((r) => mapCampaign(r))
}

export async function getCampaign(id: string): Promise<Campaign | null> {
  if (!dbAvailable || !prisma) return mock.getCampaign(id) ?? null

  const row = await prisma.campaign.findUnique({
    where: { id },
    include: { client: true },
  })

  if (!row) return null

  return mapCampaign(row)
}

// ─── Assets ─────────────────────────────────────────────────────────────────

export interface AssetCampaign {
  campaignId: string
  campaignName: string
}

export interface Asset {
  id: string
  name: string
  type: "image" | "video" | "document"
  scope: "common" | "client"
  client?: string
  clientId?: string
  created: string
  size: string
  thumbnailUrl?: string | null
  createdBy: string
  campaignsUsedOn: AssetCampaign[]
}

export async function getAssets(): Promise<Asset[]> {
  if (!dbAvailable || !prisma) return mock.assets

  const rows = await prisma.asset.findMany({
    include: {
      client: true,
      campaigns: { select: { id: true, name: true } },
    },
    orderBy: { createdAt: "desc" },
  })

  return rows.map((r) => ({
    id: r.id,
    name: r.name,
    type: r.type as Asset["type"],
    scope: r.scope as Asset["scope"],
    client: r.client?.name,
    clientId: r.clientId ?? undefined,
    created: r.createdAt.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" }),
    size: r.size,
    thumbnailUrl: r.thumbnailUrl,
    createdBy: r.createdBy,
    campaignsUsedOn: r.campaigns.map((c) => ({ campaignId: c.id, campaignName: c.name })),
  }))
}
