"use client"

import { useRouter } from "next/navigation"
import { Sparkles, Eye, MousePointerClick, Target } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import type { ClientCampaign } from "@/lib/data"
import { campaignStatusStyles } from "@/lib/styles"

const agentColors: Record<string, string> = {
  "Strategy Planner": "bg-primary/10 text-primary border-primary/20",
  "Ad Copywriter": "bg-emerald-500/10 text-emerald-600 border-emerald-500/20",
  "Visual Designer": "bg-amber-500/10 text-amber-600 border-amber-500/20",
  "Audience Analyst": "bg-sky-500/10 text-sky-600 border-sky-500/20",
  "Brand Analyst": "bg-rose-500/10 text-rose-600 border-rose-500/20",
}

interface ClientCampaignsProps {
  campaigns: ClientCampaign[]
}

export function ClientCampaigns({ campaigns }: ClientCampaignsProps) {
  const router = useRouter()

  if (campaigns.length === 0) {
    return (
      <div className="rounded-xl border border-border bg-card px-5 py-12 text-center">
        <Sparkles className="mx-auto h-8 w-8 text-muted-foreground/40" />
        <p className="mt-3 text-sm font-medium text-card-foreground">No campaigns yet</p>
        <p className="text-xs text-muted-foreground mt-1">Create the first campaign for this client.</p>
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-3">
      {campaigns.map((campaign) => (
        <button
          key={campaign.id}
          type="button"
          onClick={() => router.push(`/campaigns/${campaign.id}`)}
          className="w-full text-left rounded-xl border border-border bg-card px-5 py-4 transition-all hover:shadow-sm hover:border-primary/20 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
        >
          {/* Header row */}
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary/10">
              <Sparkles className="h-4 w-4 text-primary" />
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2">
                <span className="text-sm font-medium text-card-foreground">{campaign.name}</span>
                <Badge variant="outline" className={`text-xs capitalize ${campaignStatusStyles[campaign.status]}`}>
                  {campaign.status}
                </Badge>
              </div>
              <p className="text-xs text-muted-foreground mt-0.5">
                {campaign.platforms.join(", ")} &middot; {campaign.budget} &middot; {campaign.created}
              </p>
            </div>
          </div>

          {/* AI Agents */}
          <div className="mt-3 flex flex-wrap gap-1.5">
            {campaign.aiAgents.map((agent) => (
              <Badge
                key={agent}
                variant="outline"
                className={`text-xs font-normal ${agentColors[agent] || "bg-muted text-muted-foreground border-border"}`}
              >
                {agent}
              </Badge>
            ))}
          </div>

          {/* Results (if available) */}
          {campaign.results && (
            <div className="mt-3 flex items-center gap-4 rounded-lg bg-muted/50 px-3 py-2">
              <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                <Eye className="h-3 w-3" />
                <span className="font-medium text-card-foreground">{campaign.results.impressions}</span>
                <span>impressions</span>
              </div>
              <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                <MousePointerClick className="h-3 w-3" />
                <span className="font-medium text-card-foreground">{campaign.results.clicks}</span>
                <span>clicks</span>
              </div>
              <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                <Target className="h-3 w-3" />
                <span className="font-medium text-card-foreground">{campaign.results.conversions}</span>
                <span>conversions</span>
              </div>
            </div>
          )}
        </button>
      ))}
    </div>
  )
}
