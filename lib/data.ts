// ─── Client ──────────────────────────────────────────────────────────────────

export interface Client {
  id: string
  name: string
  industry: string
  activeCampaigns: number
  lastActivity: string
  status: "active" | "paused" | "onboarding"
  website: string
  contactEmail: string
  monthlyBudget: string
  joinedDate: string
}

export const clients: Client[] = [
  {
    id: "1",
    name: "NovaTech Solutions",
    industry: "SaaS",
    activeCampaigns: 3,
    lastActivity: "Today",
    status: "active",
    website: "https://novatechsolutions.com",
    contactEmail: "marketing@novatechsolutions.com",
    monthlyBudget: "$8,000",
    joinedDate: "Jan 2025",
  },
  {
    id: "2",
    name: "Bloom Wellness",
    industry: "E-commerce",
    activeCampaigns: 2,
    lastActivity: "Yesterday",
    status: "active",
    website: "https://bloomwellness.co",
    contactEmail: "hello@bloomwellness.co",
    monthlyBudget: "$5,000",
    joinedDate: "Mar 2025",
  },
  {
    id: "3",
    name: "UrbanEdge Retail",
    industry: "Retail",
    activeCampaigns: 0,
    lastActivity: "3 days ago",
    status: "paused",
    website: "https://urbanedgeretail.com",
    contactEmail: "ops@urbanedgeretail.com",
    monthlyBudget: "$12,000",
    joinedDate: "Jun 2025",
  },
  {
    id: "4",
    name: "Meridian Finance",
    industry: "Fintech",
    activeCampaigns: 2,
    lastActivity: "1 week ago",
    status: "active",
    website: "https://meridianfinance.com",
    contactEmail: "growth@meridianfinance.com",
    monthlyBudget: "$12,000",
    joinedDate: "Sep 2024",
  },
  {
    id: "5",
    name: "Stratos Agency",
    industry: "Marketing",
    activeCampaigns: 0,
    lastActivity: "Just now",
    status: "onboarding",
    website: "https://stratosagency.io",
    contactEmail: "team@stratosagency.io",
    monthlyBudget: "$6,000",
    joinedDate: "Feb 2026",
  },
]

export function getClient(id: string): Client | undefined {
  return clients.find((c) => c.id === id)
}

// ─── ClientCampaign ───────────────────────────────────────────────────────────

export type ClientCampaignStatus = "draft" | "scheduled" | "active" | "completed" | "paused"

export interface ClientCampaign {
  id: string
  clientId: string
  name: string
  status: ClientCampaignStatus
  platforms: string[]
  budget: string
  created: string
  aiAgents: string[]
  results?: {
    impressions: string
    clicks: string
    conversions: string
  }
}

const clientCampaigns: ClientCampaign[] = [
  {
    id: "1",
    clientId: "1",
    name: "Q1 Product Launch",
    status: "active",
    platforms: ["Meta", "Google"],
    budget: "$8,000",
    created: "Jan 15, 2026",
    aiAgents: ["Strategy Planner", "Ad Copywriter", "Visual Designer"],
    results: { impressions: "142K", clicks: "3,800", conversions: "210" },
  },
  {
    id: "4",
    clientId: "1",
    name: "Brand Awareness Push",
    status: "completed",
    platforms: ["LinkedIn", "Google"],
    budget: "$6,500",
    created: "Dec 5, 2025",
    aiAgents: ["Strategy Planner", "Brand Analyst"],
    results: { impressions: "98K", clicks: "1,200", conversions: "84" },
  },
  {
    id: "2",
    clientId: "2",
    name: "Spring Wellness Drive",
    status: "active",
    platforms: ["Meta", "Email"],
    budget: "$5,000",
    created: "Feb 1, 2026",
    aiAgents: ["Ad Copywriter", "Audience Analyst"],
    results: { impressions: "76K", clicks: "2,100", conversions: "145" },
  },
  {
    id: "5",
    clientId: "2",
    name: "Newsletter Re-engagement",
    status: "active",
    platforms: ["Email"],
    budget: "$2,000",
    created: "Feb 10, 2026",
    aiAgents: ["Ad Copywriter"],
    results: { impressions: "18K", clicks: "940", conversions: "62" },
  },
  {
    id: "campaign-mf-1",
    clientId: "4",
    name: "Q2 Lead Gen",
    status: "active",
    platforms: ["LinkedIn", "Google"],
    budget: "$10,000",
    created: "Feb 12, 2026",
    aiAgents: ["Strategy Planner", "Audience Analyst"],
  },
  {
    id: "campaign-mf-2",
    clientId: "4",
    name: "Product Explainer Series",
    status: "draft",
    platforms: ["Meta", "YouTube"],
    budget: "$7,000",
    created: "Feb 20, 2026",
    aiAgents: ["Visual Designer", "Ad Copywriter"],
  },
]

export function getClientCampaigns(clientId: string): ClientCampaign[] {
  return clientCampaigns.filter((c) => c.clientId === clientId)
}

// ─── ClientStaffMember ────────────────────────────────────────────────────────

export interface ClientStaffMember {
  id: string
  clientId: string
  name: string
  role: string
  email: string
  avatar: string
}

const clientStaff: ClientStaffMember[] = [
  { id: "s1", clientId: "1", name: "Jordan Lee",    role: "Marketing Director", email: "jordan@novatechsolutions.com",    avatar: "JL" },
  { id: "s2", clientId: "1", name: "Priya Sharma",  role: "Brand Manager",      email: "priya@novatechsolutions.com",    avatar: "PS" },
  { id: "s3", clientId: "2", name: "Marcus Webb",   role: "Head of Growth",     email: "marcus@bloomwellness.co",         avatar: "MW" },
  { id: "s4", clientId: "4", name: "Simone Okafor", role: "CMO",                email: "simone@meridianfinance.com",      avatar: "SO" },
  { id: "s5", clientId: "4", name: "Tyler Huang",   role: "Performance Lead",   email: "tyler@meridianfinance.com",       avatar: "TH" },
]

export function getClientStaff(clientId: string): ClientStaffMember[] {
  return clientStaff.filter((s) => s.clientId === clientId)
}

// ─── ActivityLogEntry ─────────────────────────────────────────────────────────

export type ActivityType = "campaign" | "asset" | "meeting" | "billing" | "ai"

export interface ActivityLogEntry {
  id: string
  clientId: string
  type: ActivityType
  action: string
  description: string
  timestamp: string
  user: string
}

const activityLog: ActivityLogEntry[] = [
  { id: "a1", clientId: "1", type: "ai",       action: "AI generated 12 ad variants",  description: "Q1 Product Launch — Visual Designer Agent",    timestamp: "Today, 9:42 AM",     user: "AI Agent"    },
  { id: "a2", clientId: "1", type: "campaign",  action: "Campaign approved",             description: "Brand Awareness Push moved to completed",       timestamp: "Yesterday, 3:15 PM", user: "Jordan Lee"  },
  { id: "a3", clientId: "1", type: "billing",   action: "Invoice paid",                  description: "January retainer — $8,000",                     timestamp: "Feb 1, 2026",        user: "System"      },
  { id: "a4", clientId: "2", type: "ai",       action: "Copy optimized for CTR",        description: "Newsletter Re-engagement — Ad Copywriter Agent",  timestamp: "Today, 11:05 AM",    user: "AI Agent"    },
  { id: "a5", clientId: "2", type: "campaign",  action: "New campaign created",          description: "Spring Wellness Drive brief submitted",           timestamp: "Feb 1, 2026",        user: "Marcus Webb" },
  { id: "a6", clientId: "4", type: "meeting",   action: "Kickoff call completed",        description: "Q2 strategy alignment with Simone & Tyler",       timestamp: "Feb 12, 2026",       user: "Agency Team" },
  { id: "a7", clientId: "4", type: "asset",     action: "Brand assets uploaded",         description: "Updated logo pack and brand guidelines",          timestamp: "Feb 13, 2026",       user: "Tyler Huang" },
]

export function getClientActivity(clientId: string): ActivityLogEntry[] {
  return activityLog.filter((a) => a.clientId === clientId)
}

// ─── Campaign (global list + detail) ─────────────────────────────────────────

export type CampaignStatus = "draft" | "scheduled" | "active" | "completed" | "paused"

export interface CampaignIntake {
  objective: string
  audience: string
  tone: string
  offer: string
}

export interface CampaignSchedule {
  startDate: string
  endDate: string
}

export interface CampaignChannelMetric {
  channel: string
  spend: string
  impressions: string
  clicks: string
  conversions: string
  ctr: string
}

export interface CampaignMetrics {
  impressions: string
  clicks: string
  ctr: string
  conversions: string
  cpa: string
  spend: string
  roas: string
  channels: CampaignChannelMetric[]
}

export interface Campaign {
  id: string
  name: string
  client: string
  clientId: string
  status: CampaignStatus
  platforms: string[]
  budget: string
  created: string
  aiAgents: string[]
  intake?: CampaignIntake | Record<string, unknown>
  schedule?: CampaignSchedule
  metrics?: CampaignMetrics
  aiGenerated: boolean
  strategy?: Record<string, unknown>
  copy?: Record<string, unknown>
  creatives?: Record<string, unknown>
  review?: Record<string, unknown>
}

export const campaigns: Campaign[] = [
  {
    id: "1",
    name: "Q1 Product Launch",
    client: "NovaTech Solutions",
    clientId: "1",
    status: "active",
    platforms: ["Meta", "Google"],
    budget: "$8,000",
    created: "Jan 15, 2026",
    aiAgents: ["Strategy Planner", "Ad Copywriter", "Visual Designer"],
    aiGenerated: true,
    intake: {
      objective: "product-launch",
      audience: "Tech-savvy professionals aged 28–45 who manage teams or run small businesses. Pain points: too many tools, poor integrations, wasted time on manual workflows.",
      tone: "professional",
      offer: "Launch pricing: 40% off annual plans for the first 500 signups. Includes free onboarding call and dedicated support for 90 days.",
    },
    schedule: {
      startDate: "2026-01-20",
      endDate: "2026-03-31",
    },
    metrics: {
      impressions: "142,400",
      clicks: "3,800",
      ctr: "2.67%",
      conversions: "210",
      cpa: "$38.10",
      spend: "$6,250",
      roas: "4.2x",
      channels: [
        { channel: "Meta", spend: "$3,750", impressions: "89,200", clicks: "2,100", conversions: "128", ctr: "2.35%" },
        { channel: "Google", spend: "$2,500", impressions: "53,200", clicks: "1,700", conversions: "82", ctr: "3.20%" },
      ],
    },
  },
  {
    id: "2",
    name: "Spring Wellness Drive",
    client: "Bloom Wellness",
    clientId: "2",
    status: "active",
    platforms: ["Meta", "Email"],
    budget: "$5,000",
    created: "Feb 1, 2026",
    aiAgents: ["Ad Copywriter", "Audience Analyst"],
    aiGenerated: true,
    intake: {
      objective: "conversions",
      audience: "Health-conscious millennials aged 25–38. Interested in clean nutrition, yoga, and mindful living. Previously browsed the site but haven't purchased.",
      tone: "empathetic",
      offer: "30% off first order with code SPRING30. Free shipping on orders over $50. 30-day satisfaction guarantee.",
    },
    schedule: {
      startDate: "2026-02-05",
      endDate: "2026-04-30",
    },
    metrics: {
      impressions: "76,100",
      clicks: "2,100",
      ctr: "2.76%",
      conversions: "145",
      cpa: "$20.69",
      spend: "$3,000",
      roas: "5.8x",
      channels: [
        { channel: "Meta", spend: "$2,200", impressions: "62,000", clicks: "1,650", conversions: "110", ctr: "2.66%" },
        { channel: "Email", spend: "$800",  impressions: "14,100", clicks: "450",   conversions: "35",  ctr: "3.19%" },
      ],
    },
  },
  {
    id: "3",
    name: "Summer Sale 2026",
    client: "UrbanEdge Retail",
    clientId: "3",
    status: "draft",
    platforms: ["Meta", "Google", "TikTok"],
    budget: "$12,000",
    created: "Feb 18, 2026",
    aiAgents: ["Strategy Planner", "Ad Copywriter", "Visual Designer"],
    aiGenerated: false,
    intake: {
      objective: "conversions",
      audience: "Fashion-forward shoppers aged 18–35, urban areas. Follow streetwear and sneaker culture. Motivated by exclusivity and limited drops.",
      tone: "bold",
      offer: "Up to 50% off summer collection. Flash sales every Friday. Exclusive early access for email subscribers.",
    },
  },
  {
    id: "4",
    name: "Brand Awareness Push",
    client: "NovaTech Solutions",
    clientId: "1",
    status: "completed",
    platforms: ["LinkedIn", "Google"],
    budget: "$6,500",
    created: "Dec 5, 2025",
    aiAgents: ["Strategy Planner", "Brand Analyst"],
    aiGenerated: true,
    intake: {
      objective: "brand_awareness",
      audience: "B2B decision-makers: CTOs, Product Managers, and Operations leads at companies with 50–500 employees. Active on LinkedIn and trade publications.",
      tone: "professional",
      offer: "Free 14-day trial. No credit card required. Setup in under 10 minutes.",
    },
    schedule: {
      startDate: "2025-12-10",
      endDate: "2026-01-10",
    },
    metrics: {
      impressions: "98,000",
      clicks: "1,200",
      ctr: "1.22%",
      conversions: "84",
      cpa: "$45.24",
      spend: "$3,800",
      roas: "2.9x",
      channels: [
        { channel: "LinkedIn", spend: "$2,500", impressions: "42,000", clicks: "600",   conversions: "48", ctr: "1.43%" },
        { channel: "Google",   spend: "$1,300", impressions: "56,000", clicks: "600",   conversions: "36", ctr: "1.07%" },
      ],
    },
  },
  {
    id: "5",
    name: "Newsletter Re-engagement",
    client: "Bloom Wellness",
    clientId: "2",
    status: "active",
    platforms: ["Email"],
    budget: "$2,000",
    created: "Feb 10, 2026",
    aiAgents: ["Ad Copywriter"],
    aiGenerated: true,
    intake: {
      objective: "retention",
      audience: "Lapsed customers who haven't purchased in 90+ days. Previously bought supplements or wellness bundles. High lifetime value segment.",
      tone: "empathetic",
      offer: "We miss you — here's 20% off your next order. No minimum spend. Valid for 7 days.",
    },
    schedule: {
      startDate: "2026-02-12",
      endDate: "2026-03-12",
    },
    metrics: {
      impressions: "18,400",
      clicks: "940",
      ctr: "5.11%",
      conversions: "62",
      cpa: "$16.13",
      spend: "$1,000",
      roas: "7.1x",
      channels: [
        { channel: "Email", spend: "$1,000", impressions: "18,400", clicks: "940", conversions: "62", ctr: "5.11%" },
      ],
    },
  },
  {
    id: "6",
    name: "Holiday Preview",
    client: "UrbanEdge Retail",
    clientId: "3",
    status: "draft",
    platforms: ["Meta", "TikTok"],
    budget: "$15,000",
    created: "Feb 20, 2026",
    aiAgents: ["Visual Designer", "Ad Copywriter"],
    aiGenerated: false,
    intake: {
      objective: "brand_awareness",
      audience: "Gen Z and younger millennials (18–30) who engage with fashion content on TikTok and Instagram. Trend-driven, value authenticity over polish.",
      tone: "playful",
      offer: "Early access to holiday collection for followers. Limited drops, no restocks. Free gift with orders over $100.",
    },
  },
]

export function getCampaign(id: string): Campaign | undefined {
  return campaigns.find((c) => c.id === id)
}

// ─── Assets (mock for when DB unavailable) ───────────────────────────────────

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
  campaignsUsedOn: { campaignId: string; campaignName: string }[]
}

export const assets: Asset[] = [
  { id: "c1", name: "Brand Guidelines Template", type: "document", scope: "common", created: "Jan 5, 2026", size: "A4", thumbnailUrl: null, createdBy: "Jordan Lee", campaignsUsedOn: [] },
  { id: "c2", name: "Social Media Sizing Kit", type: "image", scope: "common", created: "Jan 10, 2026", size: "Multi", thumbnailUrl: "https://picsum.photos/seed/c2/400/300", createdBy: "Jordan Lee", campaignsUsedOn: [{ campaignId: "1", campaignName: "Q1 Product Launch" }] },
  { id: "c3", name: "Email Header Templates", type: "image", scope: "common", created: "Jan 18, 2026", size: "600x200", thumbnailUrl: "https://picsum.photos/seed/c3/400/300", createdBy: "Priya Sharma", campaignsUsedOn: [{ campaignId: "2", campaignName: "Spring Wellness Drive" }, { campaignId: "5", campaignName: "Newsletter Re-engagement" }] },
  { id: "c4", name: "CTA Button Variations", type: "image", scope: "common", created: "Feb 1, 2026", size: "300x60", thumbnailUrl: "https://picsum.photos/seed/c4/400/300", createdBy: "Priya Sharma", campaignsUsedOn: [] },
  { id: "c5", name: "Pitch Deck Master", type: "document", scope: "common", created: "Feb 8, 2026", size: "16:9", thumbnailUrl: null, createdBy: "Jordan Lee", campaignsUsedOn: [] },
  { id: "c6", name: "Stock Photo Collection", type: "image", scope: "common", created: "Feb 12, 2026", size: "Various", thumbnailUrl: "https://picsum.photos/seed/c6/400/300", createdBy: "Priya Sharma", campaignsUsedOn: [{ campaignId: "1", campaignName: "Q1 Product Launch" }] },
  { id: "a1", name: "Hero Banner - Summer Sale", type: "image", scope: "client", client: "UrbanEdge Retail", clientId: "3", created: "Feb 20, 2026", size: "1080x1080", thumbnailUrl: "https://picsum.photos/seed/a1/400/300", createdBy: "Marcus Webb", campaignsUsedOn: [{ campaignId: "3", campaignName: "Summer Sale 2026" }] },
  { id: "a2", name: "Product Carousel Set", type: "image", scope: "client", client: "Bloom Wellness", clientId: "2", created: "Feb 18, 2026", size: "1080x1080", thumbnailUrl: "https://picsum.photos/seed/a2/400/300", createdBy: "Marcus Webb", campaignsUsedOn: [{ campaignId: "2", campaignName: "Spring Wellness Drive" }] },
  { id: "a3", name: "Brand Video - 30s Spot", type: "video", scope: "client", client: "NovaTech Solutions", clientId: "1", created: "Feb 15, 2026", size: "1920x1080", thumbnailUrl: "https://picsum.photos/seed/a3/400/300", createdBy: "Jordan Lee", campaignsUsedOn: [{ campaignId: "1", campaignName: "Q1 Product Launch" }] },
  { id: "a4", name: "Email Template - Spring", type: "document", scope: "client", client: "Bloom Wellness", clientId: "2", created: "Feb 12, 2026", size: "600x800", thumbnailUrl: null, createdBy: "Marcus Webb", campaignsUsedOn: [{ campaignId: "5", campaignName: "Newsletter Re-engagement" }] },
  { id: "a5", name: "LinkedIn Ad Set", type: "image", scope: "client", client: "NovaTech Solutions", clientId: "1", created: "Feb 10, 2026", size: "1200x627", thumbnailUrl: "https://picsum.photos/seed/a5/400/300", createdBy: "Jordan Lee", campaignsUsedOn: [{ campaignId: "1", campaignName: "Q1 Product Launch" }, { campaignId: "4", campaignName: "Brand Awareness Push" }] },
  { id: "a6", name: "Story Templates (5 variants)", type: "image", scope: "client", client: "UrbanEdge Retail", clientId: "3", created: "Feb 8, 2026", size: "1080x1920", thumbnailUrl: "https://picsum.photos/seed/a6/400/300", createdBy: "Marcus Webb", campaignsUsedOn: [{ campaignId: "6", campaignName: "Holiday Preview" }] },
  { id: "a7", name: "Testimonial Graphics", type: "image", scope: "client", client: "Bloom Wellness", clientId: "2", created: "Feb 5, 2026", size: "1080x1080", thumbnailUrl: "https://picsum.photos/seed/a7/400/300", createdBy: "Marcus Webb", campaignsUsedOn: [] },
  { id: "a8", name: "Podcast Cover Art Set", type: "image", scope: "client", client: "Meridian Finance", clientId: "4", created: "Feb 14, 2026", size: "3000x3000", thumbnailUrl: "https://picsum.photos/seed/a8/400/300", createdBy: "Jordan Lee", campaignsUsedOn: [] },
  { id: "a9", name: "Streaming Rebrand Kit", type: "image", scope: "client", client: "Meridian Finance", clientId: "4", created: "Feb 3, 2026", size: "Various", thumbnailUrl: "https://picsum.photos/seed/a9/400/300", createdBy: "Priya Sharma", campaignsUsedOn: [] },
  { id: "a10", name: "Product Spec Sheet", type: "document", scope: "client", client: "NovaTech Solutions", clientId: "1", created: "Feb 3, 2026", size: "A4", thumbnailUrl: null, createdBy: "Jordan Lee", campaignsUsedOn: [{ campaignId: "1", campaignName: "Q1 Product Launch" }] },
]

export function getAssetsByClientId(clientId: string): Asset[] {
  return assets.filter((a) => a.clientId === clientId)
}
