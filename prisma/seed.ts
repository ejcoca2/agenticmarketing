import "dotenv/config"
import { PrismaClient } from "@/lib/generated/prisma"
import { PrismaPg } from "@prisma/adapter-pg"

const connectionString = process.env.DATABASE_URL
if (!connectionString) {
  console.error("DATABASE_URL is required to run the seed. Add it to .env")
  process.exit(1)
}

const adapter = new PrismaPg({ connectionString })
const prisma = new PrismaClient({ adapter })

async function main() {
  await prisma.brandKnowledge.deleteMany()
  await prisma.step.deleteMany()
  await prisma.run.deleteMany()
  await prisma.agentRun.deleteMany()
  await prisma.activityLog.deleteMany()
  await prisma.clientStaff.deleteMany()
  await prisma.asset.deleteMany()
  await prisma.campaign.deleteMany()
  await prisma.client.deleteMany()
  await prisma.organization.deleteMany()

  const org = await prisma.organization.create({
    data: { name: "Modern Marketing" },
  })

  const clients = await Promise.all([
    prisma.client.create({
      data: {
        id: "1",
        orgId: org.id,
        name: "NovaTech Solutions",
        industry: "SaaS",
        status: "active",
        website: "https://novatechsolutions.com",
        contactEmail: "marketing@novatechsolutions.com",
        monthlyBudget: "$8,000",
        joinedDate: "Jan 2025",
        activeCampaigns: 3,
        lastActivity: "Today",
      },
    }),
    prisma.client.create({
      data: {
        id: "2",
        orgId: org.id,
        name: "Bloom Wellness",
        industry: "E-commerce",
        status: "active",
        website: "https://bloomwellness.co",
        contactEmail: "hello@bloomwellness.co",
        monthlyBudget: "$5,000",
        joinedDate: "Mar 2025",
        activeCampaigns: 2,
        lastActivity: "Yesterday",
      },
    }),
    prisma.client.create({
      data: {
        id: "3",
        orgId: org.id,
        name: "UrbanEdge Retail",
        industry: "Retail",
        status: "paused",
        website: "https://urbanedgeretail.com",
        contactEmail: "ops@urbanedgeretail.com",
        monthlyBudget: "$12,000",
        joinedDate: "Jun 2025",
        activeCampaigns: 0,
        lastActivity: "3 days ago",
      },
    }),
    prisma.client.create({
      data: {
        id: "4",
        orgId: org.id,
        name: "Meridian Finance",
        industry: "Fintech",
        status: "active",
        website: "https://meridianfinance.com",
        contactEmail: "growth@meridianfinance.com",
        monthlyBudget: "$12,000",
        joinedDate: "Sep 2024",
        activeCampaigns: 2,
        lastActivity: "1 week ago",
      },
    }),
    prisma.client.create({
      data: {
        id: "5",
        orgId: org.id,
        name: "Stratos Agency",
        industry: "Marketing",
        status: "onboarding",
        website: "https://stratosagency.io",
        contactEmail: "team@stratosagency.io",
        monthlyBudget: "$6,000",
        joinedDate: "Feb 2026",
        activeCampaigns: 0,
        lastActivity: "Just now",
      },
    }),
  ])

  await prisma.clientStaff.createMany({
    data: [
      { id: "s1", clientId: "1", name: "Jordan Lee", role: "Marketing Director", email: "jordan@novatechsolutions.com", avatar: "JL" },
      { id: "s2", clientId: "1", name: "Priya Sharma", role: "Brand Manager", email: "priya@novatechsolutions.com", avatar: "PS" },
      { id: "s3", clientId: "2", name: "Marcus Webb", role: "Head of Growth", email: "marcus@bloomwellness.co", avatar: "MW" },
      { id: "s4", clientId: "4", name: "Simone Okafor", role: "CMO", email: "simone@meridianfinance.com", avatar: "SO" },
      { id: "s5", clientId: "4", name: "Tyler Huang", role: "Performance Lead", email: "tyler@meridianfinance.com", avatar: "TH" },
    ],
  })

  await prisma.activityLog.createMany({
    data: [
      { id: "a1", clientId: "1", type: "ai", action: "AI generated 12 ad variants", description: "Q1 Product Launch — Visual Designer Agent", timestamp: "Today, 9:42 AM", user: "AI Agent" },
      { id: "a2", clientId: "1", type: "campaign", action: "Campaign approved", description: "Brand Awareness Push moved to completed", timestamp: "Yesterday, 3:15 PM", user: "Jordan Lee" },
      { id: "a3", clientId: "1", type: "billing", action: "Invoice paid", description: "January retainer — $8,000", timestamp: "Feb 1, 2026", user: "System" },
      { id: "a4", clientId: "2", type: "ai", action: "Copy optimized for CTR", description: "Newsletter Re-engagement — Ad Copywriter Agent", timestamp: "Today, 11:05 AM", user: "AI Agent" },
      { id: "a5", clientId: "2", type: "campaign", action: "New campaign created", description: "Spring Wellness Drive brief submitted", timestamp: "Feb 1, 2026", user: "Marcus Webb" },
      { id: "a6", clientId: "4", type: "meeting", action: "Kickoff call completed", description: "Q2 strategy alignment with Simone & Tyler", timestamp: "Feb 12, 2026", user: "Agency Team" },
      { id: "a7", clientId: "4", type: "asset", action: "Brand assets uploaded", description: "Updated logo pack and brand guidelines", timestamp: "Feb 13, 2026", user: "Tyler Huang" },
    ],
  })

  const campaignData = [
    { id: "1", clientId: "1", name: "Q1 Product Launch", status: "active", platforms: ["Meta", "Google"], budget: "$8,000", aiAgents: ["Strategy Planner", "Ad Copywriter", "Visual Designer"], aiGenerated: true, intake: { objective: "product-launch", audience: "Tech-savvy professionals aged 28–45...", tone: "professional", offer: "Launch pricing: 40% off annual plans..." }, schedule: { startDate: "2026-01-20", endDate: "2026-03-31" }, metrics: { impressions: "142,400", clicks: "3,800", ctr: "2.67%", conversions: "210", cpa: "$38.10", spend: "$6,250", roas: "4.2x", channels: [{ channel: "Meta", spend: "$3,750", impressions: "89,200", clicks: "2,100", conversions: "128", ctr: "2.35%" }, { channel: "Google", spend: "$2,500", impressions: "53,200", clicks: "1,700", conversions: "82", ctr: "3.20%" }] } },
    { id: "2", clientId: "2", name: "Spring Wellness Drive", status: "active", platforms: ["Meta", "Email"], budget: "$5,000", aiAgents: ["Ad Copywriter", "Audience Analyst"], aiGenerated: true, intake: { objective: "conversions", audience: "Health-conscious millennials...", tone: "empathetic", offer: "30% off first order..." }, schedule: { startDate: "2026-02-05", endDate: "2026-04-30" }, metrics: { impressions: "76,100", clicks: "2,100", ctr: "2.76%", conversions: "145", cpa: "$20.69", spend: "$3,000", roas: "5.8x", channels: [] } },
    { id: "3", clientId: "3", name: "Summer Sale 2026", status: "draft", platforms: ["Meta", "Google", "TikTok"], budget: "$12,000", aiAgents: ["Strategy Planner", "Ad Copywriter", "Visual Designer"], aiGenerated: false, intake: { objective: "conversions", audience: "Fashion-forward shoppers...", tone: "bold", offer: "Up to 50% off summer collection..." } },
    { id: "4", clientId: "1", name: "Brand Awareness Push", status: "completed", platforms: ["LinkedIn", "Google"], budget: "$6,500", aiAgents: ["Strategy Planner", "Brand Analyst"], aiGenerated: true, intake: { objective: "brand_awareness", audience: "B2B decision-makers...", tone: "professional", offer: "Free 14-day trial..." }, schedule: { startDate: "2025-12-10", endDate: "2026-01-10" }, metrics: { impressions: "98,000", clicks: "1,200", ctr: "1.22%", conversions: "84", cpa: "$45.24", spend: "$3,800", roas: "2.9x", channels: [] } },
    { id: "5", clientId: "2", name: "Newsletter Re-engagement", status: "active", platforms: ["Email"], budget: "$2,000", aiAgents: ["Ad Copywriter"], aiGenerated: true, intake: { objective: "retention", audience: "Lapsed customers...", tone: "empathetic", offer: "We miss you — 20% off..." }, schedule: { startDate: "2026-02-12", endDate: "2026-03-12" }, metrics: { impressions: "18,400", clicks: "940", ctr: "5.11%", conversions: "62", cpa: "$16.13", spend: "$1,000", roas: "7.1x", channels: [] } },
    { id: "6", clientId: "3", name: "Holiday Preview", status: "draft", platforms: ["Meta", "TikTok"], budget: "$15,000", aiAgents: ["Visual Designer", "Ad Copywriter"], aiGenerated: false, intake: { objective: "brand_awareness", audience: "Gen Z and younger millennials...", tone: "playful", offer: "Early access to holiday collection..." } },
    { id: "campaign-mf-1", clientId: "4", name: "Q2 Lead Gen", status: "active", platforms: ["LinkedIn", "Google"], budget: "$10,000", aiAgents: ["Strategy Planner", "Audience Analyst"], aiGenerated: false },
    { id: "campaign-mf-2", clientId: "4", name: "Product Explainer Series", status: "draft", platforms: ["Meta", "YouTube"], budget: "$7,000", aiAgents: ["Visual Designer", "Ad Copywriter"], aiGenerated: false },
  ]

  // Seed brand profiles for Brand Knowledge Base
  const brandProfiles = [
    {
      clientId: "1",
      name: "NovaTech Solutions",
      tagline: "Innovation that scales",
      industry: "SaaS",
      tone: ["professional", "confident", "innovative"],
      voiceAttributes: ["authoritative", "clear", "direct"],
      doNotUse: ["legacy", "outdated", "cheap"],
      mustUse: ["AI-powered", "enterprise-grade", "scalable"],
      positioning: {
        corePromise: "Modern software that grows with your business",
        proofPoints: ["99.9% uptime", "10x faster deployment", "Fortune 500 trusted"],
      },
      complianceRules: [
        { rule: "Never promise specific ROI percentages", severity: "error" },
        { rule: "Always include CTA in ad copy", severity: "warning" },
      ],
      version: 1,
      updatedAt: new Date().toISOString(),
    },
    {
      clientId: "2",
      name: "Bloom Wellness",
      tagline: "Your wellness journey starts here",
      industry: "E-commerce",
      tone: ["empathetic", "warm", "supportive"],
      voiceAttributes: ["caring", "inclusive", "gentle"],
      doNotUse: ["diet", "weight loss", "miracle"],
      mustUse: ["wellness", "self-care", "mindful"],
      positioning: {
        corePromise: "Holistic products for everyday wellness",
        proofPoints: ["Organic certified", "Cruelty-free", "Sustainably sourced"],
      },
      version: 1,
      updatedAt: new Date().toISOString(),
    },
  ]
  for (const profile of brandProfiles) {
    const { clientId, ...content } = profile
    await prisma.brandKnowledge.upsert({
      where: { clientId_type: { clientId, type: "profile" } },
      create: { clientId, type: "profile", content },
      update: { content, updatedAt: new Date() },
    })
  }

  for (const c of campaignData) {
    await prisma.campaign.create({
      data: {
        id: c.id,
        clientId: c.clientId,
        name: c.name,
        status: c.status,
        platforms: c.platforms,
        budget: c.budget,
        aiAgents: c.aiAgents,
        aiGenerated: c.aiGenerated,
        intake: c.intake ?? undefined,
        schedule: c.schedule ?? undefined,
        metrics: c.metrics ?? undefined,
      },
    })
  }

  const assetData = [
    { id: "c1", name: "Brand Guidelines Template", type: "document", scope: "common", clientId: null, createdBy: "Jordan Lee", size: "A4", thumbnailUrl: null },
    { id: "c2", name: "Social Media Sizing Kit", type: "image", scope: "common", clientId: null, createdBy: "Jordan Lee", size: "Multi", thumbnailUrl: "https://picsum.photos/seed/c2/400/300" },
    { id: "c3", name: "Email Header Templates", type: "image", scope: "common", clientId: null, createdBy: "Priya Sharma", size: "600x200", thumbnailUrl: "https://picsum.photos/seed/c3/400/300" },
    { id: "c4", name: "CTA Button Variations", type: "image", scope: "common", clientId: null, createdBy: "Priya Sharma", size: "300x60", thumbnailUrl: "https://picsum.photos/seed/c4/400/300" },
    { id: "c5", name: "Pitch Deck Master", type: "document", scope: "common", clientId: null, createdBy: "Jordan Lee", size: "16:9", thumbnailUrl: null },
    { id: "c6", name: "Stock Photo Collection", type: "image", scope: "common", clientId: null, createdBy: "Priya Sharma", size: "Various", thumbnailUrl: "https://picsum.photos/seed/c6/400/300" },
    { id: "a1", name: "Hero Banner - Summer Sale", type: "image", scope: "client", clientId: "3", createdBy: "Marcus Webb", size: "1080x1080", thumbnailUrl: "https://picsum.photos/seed/a1/400/300" },
    { id: "a2", name: "Product Carousel Set", type: "image", scope: "client", clientId: "2", createdBy: "Marcus Webb", size: "1080x1080", thumbnailUrl: "https://picsum.photos/seed/a2/400/300" },
    { id: "a3", name: "Brand Video - 30s Spot", type: "video", scope: "client", clientId: "1", createdBy: "Jordan Lee", size: "1920x1080", thumbnailUrl: "https://picsum.photos/seed/a3/400/300" },
    { id: "a4", name: "Email Template - Spring", type: "document", scope: "client", clientId: "2", createdBy: "Marcus Webb", size: "600x800", thumbnailUrl: null },
    { id: "a5", name: "LinkedIn Ad Set", type: "image", scope: "client", clientId: "1", createdBy: "Jordan Lee", size: "1200x627", thumbnailUrl: "https://picsum.photos/seed/a5/400/300" },
    { id: "a6", name: "Story Templates (5 variants)", type: "image", scope: "client", clientId: "3", createdBy: "Marcus Webb", size: "1080x1920", thumbnailUrl: "https://picsum.photos/seed/a6/400/300" },
    { id: "a7", name: "Testimonial Graphics", type: "image", scope: "client", clientId: "2", createdBy: "Marcus Webb", size: "1080x1080", thumbnailUrl: "https://picsum.photos/seed/a7/400/300" },
    { id: "a8", name: "Podcast Cover Art Set", type: "image", scope: "client", clientId: "4", createdBy: "Jordan Lee", size: "3000x3000", thumbnailUrl: "https://picsum.photos/seed/a8/400/300" },
    { id: "a9", name: "Streaming Rebrand Kit", type: "image", scope: "client", clientId: "4", createdBy: "Priya Sharma", size: "Various", thumbnailUrl: "https://picsum.photos/seed/a9/400/300" },
    { id: "a10", name: "Product Spec Sheet", type: "document", scope: "client", clientId: "1", createdBy: "Jordan Lee", size: "A4", thumbnailUrl: null },
  ]

  const assetCampaignLinks: { assetId: string; campaignId: string }[] = [
    { assetId: "c2", campaignId: "1" },
    { assetId: "c3", campaignId: "2" },
    { assetId: "c3", campaignId: "5" },
    { assetId: "c6", campaignId: "1" },
    { assetId: "a1", campaignId: "3" },
    { assetId: "a2", campaignId: "2" },
    { assetId: "a3", campaignId: "1" },
    { assetId: "a4", campaignId: "5" },
    { assetId: "a5", campaignId: "1" },
    { assetId: "a5", campaignId: "4" },
    { assetId: "a6", campaignId: "6" },
    { assetId: "a10", campaignId: "1" },
  ]

  for (const a of assetData) {
    await prisma.asset.create({
      data: {
        id: a.id,
        name: a.name,
        type: a.type,
        scope: a.scope,
        orgId: org.id,
        clientId: a.clientId,
        createdBy: a.createdBy,
        size: a.size,
        thumbnailUrl: a.thumbnailUrl,
      },
    })
  }

  for (const link of assetCampaignLinks) {
    await prisma.asset.update({
      where: { id: link.assetId },
      data: { campaigns: { connect: { id: link.campaignId } } },
    })
  }

  console.log("Seed complete. Created:", clients.length, "clients,", campaignData.length, "campaigns,", assetData.length, "assets")
}

main()
  .catch((e) => {
    console.error(e)
    process.exit(1)
  })
  .finally(() => prisma.$disconnect())
