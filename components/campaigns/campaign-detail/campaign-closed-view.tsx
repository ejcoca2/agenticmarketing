import { Download, RefreshCw, CalendarDays } from "lucide-react"
import { Button } from "@/components/ui/button"
import { CampaignHeader } from "./campaign-header"
import { CampaignBriefCard } from "./campaign-brief-card"
import { CampaignMetricsGrid } from "./campaign-metrics-grid"
import type { Campaign } from "@/lib/data"

interface CampaignClosedViewProps {
  campaign: Campaign
}

export function CampaignClosedView({ campaign }: CampaignClosedViewProps) {
  const actions = (
    <>
      <Button variant="outline" size="sm" className="gap-1.5 text-xs">
        <RefreshCw className="h-3.5 w-3.5" />
        Duplicate Campaign
      </Button>
      <Button variant="outline" size="sm" className="gap-1.5 text-xs">
        <Download className="h-3.5 w-3.5" />
        Export Report
      </Button>
    </>
  )

  return (
    <div className="flex flex-col min-h-screen">
      <CampaignHeader campaign={campaign} actions={actions} />

      <div className="flex flex-col gap-6 p-6 lg:p-8">

        {/* Date range summary */}
        {campaign.schedule && (
          <div className="flex items-center gap-3 rounded-xl border border-border bg-card px-5 py-4">
            <CalendarDays className="h-4 w-4 text-muted-foreground shrink-0" />
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
              <span className="text-sm text-muted-foreground">
                Ran from{" "}
                <span className="font-medium text-foreground">{fmt(campaign.schedule.startDate)}</span>
                {" "}to{" "}
                <span className="font-medium text-foreground">{fmt(campaign.schedule.endDate)}</span>
              </span>
              <span className="text-xs text-muted-foreground">
                ({getDurationLabel(campaign.schedule.startDate, campaign.schedule.endDate)})
              </span>
            </div>
          </div>
        )}

        {/* Final metrics */}
        {campaign.metrics ? (
          <div className="flex flex-col gap-2">
            <h2 className="text-sm font-semibold text-foreground">Final Performance</h2>
            <CampaignMetricsGrid metrics={campaign.metrics} />
          </div>
        ) : (
          <div className="rounded-xl border border-dashed border-border bg-card px-5 py-8 text-center">
            <p className="text-sm text-muted-foreground">No performance data was recorded for this campaign.</p>
          </div>
        )}

        {/* Campaign brief — read-only */}
        <div className="flex flex-col gap-2">
          <h2 className="text-sm font-semibold text-foreground">Campaign Brief</h2>
          <CampaignBriefCard campaign={campaign} />
        </div>

        {/* AI agents used */}
        {campaign.aiAgents.length > 0 && (
          <div className="rounded-xl border border-border bg-card px-5 py-4">
            <p className="text-xs font-medium text-muted-foreground mb-3">AI Agents Used</p>
            <div className="flex flex-wrap gap-2">
              {campaign.aiAgents.map((agent) => (
                <span
                  key={agent}
                  className="inline-flex items-center gap-1.5 rounded-full border border-border bg-muted px-3 py-1 text-xs font-medium text-muted-foreground"
                >
                  {agent}
                </span>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

function fmt(dateStr: string): string {
  return new Date(dateStr).toLocaleDateString("en-US", {
    month: "long",
    day: "numeric",
    year: "numeric",
  })
}

function getDurationLabel(start: string, end: string): string {
  const days = Math.round((new Date(end).getTime() - new Date(start).getTime()) / 86_400_000)
  if (days < 7)  return `${days} day${days !== 1 ? "s" : ""}`
  if (days < 30) return `${Math.round(days / 7)} week${Math.round(days / 7) !== 1 ? "s" : ""}`
  return `${Math.round(days / 30)} month${Math.round(days / 30) !== 1 ? "s" : ""}`
}
