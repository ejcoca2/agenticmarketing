"use client"

import Link from "next/link"
import { ArrowLeft, Sparkles } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import type { Campaign } from "@/lib/data"

const statusConfig: Record<string, { label: string; className: string }> = {
  active:    { label: "Active",    className: "bg-emerald-500/10 text-emerald-600 border-emerald-500/20" },
  draft:     { label: "Draft",     className: "bg-amber-500/10 text-amber-600 border-amber-500/20" },
  scheduled: { label: "Scheduled", className: "bg-sky-500/10 text-sky-600 border-sky-500/20" },
  completed: { label: "Completed", className: "bg-muted text-muted-foreground border-border" },
  paused:    { label: "Paused",    className: "bg-primary/10 text-primary border-primary/20" },
}

interface CampaignHeaderProps {
  campaign: Campaign
  actions?: React.ReactNode
}

export function CampaignHeader({ campaign, actions }: CampaignHeaderProps) {
  const status = statusConfig[campaign.status] ?? statusConfig.draft

  return (
    <div className="flex flex-col gap-4 border-b border-border bg-card px-6 py-5 lg:px-8">
      <div className="flex items-center gap-3">
        <Link href="/campaigns">
          <Button variant="ghost" size="sm" className="gap-1.5 text-muted-foreground h-8 px-2">
            <ArrowLeft className="h-4 w-4" />
            Campaigns
          </Button>
        </Link>
        <div className="h-4 w-px bg-border" />
        <Link href={`/clients/${campaign.clientId}`} className="text-sm text-muted-foreground hover:text-foreground transition-colors">
          {campaign.client}
        </Link>
      </div>

      <div className="flex items-start justify-between gap-4">
        <div className="flex flex-col gap-2">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10">
              <Sparkles className="h-5 w-5 text-primary" />
            </div>
            <div>
              <h1 className="text-xl font-semibold tracking-tight text-foreground">{campaign.name}</h1>
              <div className="flex items-center gap-2 mt-0.5">
                <Badge variant="outline" className={`text-xs ${status.className}`}>
                  {status.label}
                </Badge>
                <span className="text-xs text-muted-foreground">{campaign.platforms.join(" · ")}</span>
                <span className="text-xs text-muted-foreground">·</span>
                <span className="text-xs text-muted-foreground">{campaign.budget} budget</span>
                <span className="text-xs text-muted-foreground">·</span>
                <span className="text-xs text-muted-foreground">Created {campaign.created}</span>
              </div>
            </div>
          </div>
        </div>
        {actions && <div className="flex items-center gap-2 shrink-0">{actions}</div>}
      </div>
    </div>
  )
}
