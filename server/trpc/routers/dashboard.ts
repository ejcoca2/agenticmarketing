import { router, publicProcedure } from "../init"

// In production these become DB aggregation queries.
// iconKey is resolved to a Lucide component client-side to keep the data wire-safe.

const overviewStats = [
  {
    title: "Total Active Clients",
    value: "24",
    change: "+3",
    trend: "up" as const,
    description: "from last month",
    iconKey: "users" as const,
  },
  {
    title: "Campaigns Across Clients",
    value: "42",
    change: "+8",
    trend: "up" as const,
    description: "from last month",
    iconKey: "megaphone" as const,
  },
  {
    title: "Platform Revenue (MRR)",
    value: "$124K",
    change: "+18.5%",
    trend: "up" as const,
    description: "total client budgets",
    iconKey: "dollarSign" as const,
  },
  {
    title: "AI Agents Deployed",
    value: "156",
    change: "+24",
    trend: "up" as const,
    description: "agent runs this month",
    iconKey: "bot" as const,
  },
]

// type stored as a string key — components map type → icon locally
const activityFeed = [
  { id: 1, type: "generated", title: "AI generated 12 ad variations",       client: "NovaTech Solutions", clientId: "1", campaign: "Q1 Product Launch",        agent: "Visual Designer",  time: "2 min ago"  },
  { id: 2, type: "approved",  title: "Campaign approved and exported",       client: "Bloom Wellness",     clientId: "2", campaign: "Spring Wellness Drive",     agent: null,               time: "15 min ago" },
  { id: 3, type: "onboarding",title: "New client onboarding started",        client: "Apex Athletics",     clientId: "6", campaign: null,                        agent: null,               time: "45 min ago" },
  { id: 4, type: "created",   title: "New campaign brief created",           client: "UrbanEdge Retail",   clientId: "3", campaign: "Summer Sale 2026",          agent: "Strategy Planner", time: "1 hr ago"   },
  { id: 5, type: "published", title: "Assets published to Meta & Google",    client: "NovaTech Solutions", clientId: "1", campaign: "Brand Awareness Push",      agent: null,               time: "2 hr ago"   },
  { id: 6, type: "billing",   title: "February retainer payment received",   client: "Cascade Media Group",clientId: "7", campaign: null,                        agent: null,               time: "2.5 hr ago" },
  { id: 7, type: "optimized", title: "AI optimized copy for CTR",            client: "Bloom Wellness",     clientId: "2", campaign: "Newsletter Re-engagement",  agent: "Ad Copywriter",    time: "3 hr ago"   },
  { id: 8, type: "generated", title: "Generated visual concepts (8 variants)",client: "UrbanEdge Retail",  clientId: "3", campaign: "Holiday Preview",           agent: "Visual Designer",  time: "5 hr ago"   },
]

const recentClients = [
  { id: "1", name: "NovaTech Solutions", initials: "NS" },
  { id: "2", name: "Bloom Wellness",     initials: "BW" },
  { id: "7", name: "Cascade Media Group",initials: "CM" },
]

export const dashboardRouter = router({
  getOverviewStats: publicProcedure.query(() => overviewStats),
  getActivityFeed:  publicProcedure.query(() => activityFeed),
  getRecentClients: publicProcedure.query(() => recentClients),
})
