import { notFound } from "next/navigation"
import { serverTrpc } from "@/lib/trpc/server"
import { CampaignDraftView } from "@/components/campaigns/campaign-detail/campaign-draft-view"
import { CampaignActiveView } from "@/components/campaigns/campaign-detail/campaign-active-view"
import { CampaignClosedView } from "@/components/campaigns/campaign-detail/campaign-closed-view"

interface CampaignDetailPageProps {
  params: Promise<{ id: string }>
}

export default async function CampaignDetailPage({ params }: CampaignDetailPageProps) {
  const { id } = await params
  const campaign = await serverTrpc.campaigns.getById({ id })

  if (!campaign) notFound()

  if (campaign.status === "draft" || campaign.status === "scheduled" || campaign.status === "paused") {
    return <CampaignDraftView campaign={campaign} />
  }

  if (campaign.status === "active") {
    return <CampaignActiveView campaign={campaign} />
  }

  return <CampaignClosedView campaign={campaign} />
}
