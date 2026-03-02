import Link from "next/link"
import { Plus } from "lucide-react"
import { Button } from "@/components/ui/button"
import { PageHeader } from "@/components/page-header"
import { CampaignsList } from "@/components/campaigns/campaigns-list"

export default function CampaignsPage() {
  return (
    <div className="flex flex-col gap-6 p-6 lg:p-8">
      <PageHeader
        title="Campaigns"
        description="Create and manage AI-powered marketing campaigns"
      >
        <Link href="/campaigns/new">
          <Button size="sm" className="gap-1.5">
            <Plus className="h-4 w-4" />
            New Campaign
          </Button>
        </Link>
      </PageHeader>
      <CampaignsList />
    </div>
  )
}
